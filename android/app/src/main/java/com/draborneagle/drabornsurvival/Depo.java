package com.draborneagle.drabornsurvival;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Oyun dosyaları içerik özetine göre saklanır. APK içindeki dosya aynıysa oradan okunur,
 * değişen dosyalar GitHub'dan iner, SHA-256 ile doğrulanır ve hepsi tamamlanınca tek adımda etkinleşir.
 * İsteğe bağlı paketler (Full HD Texture) APK'da yoktur: oyuncu isterse iner, sonra her güncellemede oyunla birlikte yenilenir.
 */
final class Depo {
    private String kaynak = BuildConfig.KOK + "dist/";
    private static final int ENFAZLA = 64 << 20;
    /** Bağlantı kurma işleri: takılan biri öbürlerini bekletmesin diye her biri kendi iş parçacığında */
    private static final ExecutorService AG = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "dbs-ag"); t.setDaemon(true); return t; });
    private static final int SURE = 18;
    private final ConnectivityManager baglanti;

    interface Ilerleme { void ol(long done, long total); }

    static final class Kaynak {
        final InputStream in; final long boy;
        Kaynak(InputStream in, long boy) { this.in = in; this.boy = boy; }
    }

    private final AssetManager varlik;
    private final File depo, aktifDosya, istekDosya;
    private final JSONObject paket;
    private volatile JSONObject aktif;
    /** oyuncunun istediği ek paketler */
    private volatile Set<String> istek = new HashSet<>();

    Depo(Context c) throws Exception {
        varlik = c.getAssets(); baglanti = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
        depo = new File(c.getFilesDir(), "depo");
        aktifDosya = new File(c.getFilesDir(), "aktif.json"); istekDosya = new File(c.getFilesDir(), "paketler.txt");
        if (!depo.isDirectory() && !depo.mkdirs()) throw new IOException("depo açılamadı");
        try (InputStream in = varlik.open("oyun/version.json")) { paket = new JSONObject(metin(in)); }
        aktif = paket;
        if (aktifDosya.exists()) try (InputStream in = new FileInputStream(aktifDosya)) {
            JSONObject a = new JSONObject(metin(in));
            // Daha yeni bir APK kurulduysa eski indirme değil APK'nın kendi dosyaları geçerlidir
            if (a.getInt("code") >= paket.getInt("code") && a.optInt("apk") == BuildConfig.VERSION_CODE && tam(a)) aktif = a;
        } catch (Exception bozuk) { aktif = paket; }
        if (istekDosya.exists()) try (InputStream in = new FileInputStream(istekDosya)) { for (String s : metin(in).split("\n")) if (s.matches("[a-z]{1,16}")) istek.add(s); } catch (IOException bozuk) { /* paketsiz devam */ }
    }

    private void istekYaz(Set<String> y) throws IOException { yaz(istekDosya, String.join("\n", y)); istek = y; }

    private static void yaz(File f, String s) throws IOException {
        File gec = new File(f.getPath() + ".gec");
        try (FileOutputStream o = new FileOutputStream(gec)) { o.write(s.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); }
        if (!gec.renameTo(f)) throw new IOException("yazılamadı: " + f.getName());
    }

    private static JSONObject paketDosya(JSONObject s, String ad) {
        JSONObject p = s.optJSONObject("paketler"), q = p == null ? null : p.optJSONObject(ad);
        return q == null ? null : q.optJSONObject("files");
    }

    /** Paket istenmiş ve etkin sürüme ait bütün dosyaları inmiş mi */
    boolean paketVar(String ad) { return istek.contains(ad) && paketTam(aktif, ad); }

    private boolean paketTam(JSONObject s, String ad) {
        JSONObject f = paketDosya(s, ad);
        if (f == null || f.length() == 0) return false;
        for (Iterator<String> i = f.keys(); i.hasNext(); ) { JSONObject d = f.optJSONObject(i.next()); if (d == null || !gecerli(d.optString("h")) || new File(depo, d.optString("h")).length() != d.optLong("s")) return false; }
        return true;
    }

    /** İstenen ama eksik kalan paket: yeni APK kurulunca paketin sürümü değişmiş olabilir */
    boolean paketEksik() { for (String p : istek) if (paketDosya(aktif, p) != null && !paketTam(aktif, p)) return true; return false; }

    /** Paketi indirir; oyun sürümü eskiyse ikisi birlikte yenilenir. */
    void paketKur(String ad, JSONObject u, Ilerleme il) throws Exception {
        if (paketDosya(u, ad) == null) throw new IOException("paket yok: " + ad);
        Set<String> once = istek, y = new HashSet<>(once); y.add(ad);
        istekYaz(y);
        try { guncelle(u, il); } catch (Exception e) { istekYaz(once); throw e; }
    }

    void paketSil(String ad) throws IOException {
        Set<String> y = new HashSet<>(istek); y.remove(ad); istekYaz(y);
        temizle();
    }

    private static String ozet(JSONObject s, String yol) {
        JSONObject f = s.optJSONObject("files"); JSONObject d = f == null ? null : f.optJSONObject(yol);
        return d == null ? "" : d.optString("h");
    }

    private static boolean gecerli(String h) { return h.matches("[0-9a-f]{64}"); }

    private boolean tam(JSONObject s) throws Exception {
        JSONObject f = s.getJSONObject("files");
        for (Iterator<String> i = f.keys(); i.hasNext(); ) {
            String y = i.next(), h = ozet(s, y);
            if (!h.equals(ozet(paket, y)) && !(gecerli(h) && new File(depo, h).length() == f.getJSONObject(y).getLong("s"))) return false;
        }
        return true;
    }

    /** İstenen yolun etkin sürümdeki içeriği; yoksa null */
    Kaynak ac(String yol) throws IOException {
        JSONObject a = aktif;
        if (yol.equals("version.json")) { byte[] b = a.toString().getBytes(StandardCharsets.UTF_8); return new Kaynak(new ByteArrayInputStream(b), b.length); }
        String h = ozet(a, yol);
        if (!gecerli(h)) {
            for (String p : istek) {
                JSONObject f = paketDosya(a, p), d = f == null ? null : f.optJSONObject(yol);
                if (d != null && paketVar(p)) return new Kaynak(new FileInputStream(new File(depo, d.optString("h"))), d.optLong("s"));
            }
            return null;
        }
        long boy = a.optJSONObject("files").optJSONObject(yol).optLong("s");
        if (h.equals(ozet(paket, yol))) return new Kaynak(varlik.open("oyun/" + yol), boy);
        return new Kaynak(new FileInputStream(new File(depo, h)), boy);
    }

    String yapi() { return aktif.optString("build"); }

    boolean guncel(JSONObject u) { return u.optString("build").equals(yapi()) && !paketEksik(); }

    /** Sunucudaki son sürümün bilgisi */
    JSONObject uzak() throws Exception {
        if (baglanti != null && baglanti.getActiveNetwork() == null) throw new IOException("ağ yok");
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        indir(kaynak + "version.json", b, 4 << 20, null);
        JSONObject u = new JSONObject(b.toString("UTF-8"));
        u.getInt("code"); u.getJSONObject("files"); u.getString("build");
        return u;
    }

    /**
     * GitHub dosyaları birkaç dakika önbellekte tutar: yeni listeyle eski dosya gelirse özet tutmaz.
     * O zaman en son gönderimin kendi adresine geçilir, orada bütün dosyalar aynı ana aittir.
     */
    boolean sabitle() {
        try {
            ByteArrayOutputStream b = new ByteArrayOutputStream(); indir(BuildConfig.SONKAYIT, b, 4096, null);
            String h = b.toString("UTF-8").trim();
            if (!h.matches("[0-9a-f]{40}")) return false;
            kaynak = BuildConfig.KOK.replace("/HEAD/", "/" + h + "/") + "dist/";
            return true;
        } catch (IOException e) { return false; }
    }
    void serbest() { kaynak = BuildConfig.KOK + "dist/"; }

    /** Değişen dosyaları indirir ve yeni sürümü etkinleştirir */
    void guncelle(JSONObject u, Ilerleme il) throws Exception {
        JSONObject f = new JSONObject();
        List<JSONObject> parca = new ArrayList<>(); parca.add(u.getJSONObject("files"));
        for (String p : istek) { JSONObject q = paketDosya(u, p); if (q != null) parca.add(q); }
        for (JSONObject q : parca) for (Iterator<String> i = q.keys(); i.hasNext(); ) { String y = i.next(); f.put(y, q.getJSONObject(y)); }
        List<String> eksik = new ArrayList<>(); Set<String> gorulen = new HashSet<>(); long top = 0;
        for (Iterator<String> i = f.keys(); i.hasNext(); ) {
            String y = i.next(), h = f.getJSONObject(y).optString("h"); long s = f.getJSONObject(y).getLong("s");
            if (!gecerli(h) || y.contains("..") || y.startsWith("/") || s < 0 || s > ENFAZLA) throw new IOException("geçersiz kayıt: " + y);
            if (h.equals(ozet(paket, y)) || new File(depo, h).length() == s && s > 0) continue;
            eksik.add(y); if (gorulen.add(h)) top += s;
        }
        final long[] bitti = {0}; final long toplam = Math.max(1, top); il.ol(0, toplam);
        for (String y : eksik) {
            String h = f.getJSONObject(y).getString("h"); File hedef = new File(depo, h), gec = new File(depo, h + ".gec");
            if (hedef.exists()) continue;
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            try (FileOutputStream o = new FileOutputStream(gec)) {
                indir(kaynak + y, new java.io.OutputStream() {
                    @Override public void write(int b) throws IOException { write(new byte[]{(byte) b}, 0, 1); }
                    @Override public void write(byte[] b, int k, int n) throws IOException { o.write(b, k, n); md.update(b, k, n); }
                }, ENFAZLA, n -> { bitti[0] += n; il.ol(Math.min(bitti[0], toplam), toplam); });
                o.getFD().sync();
            } catch (Exception e) { gec.delete(); throw e; }
            if (!onalti(md.digest()).equals(h) || !gec.renameTo(hedef)) { gec.delete(); throw new IOException("dosya doğrulanamadı: " + y); }
        }
        u.put("apk", BuildConfig.VERSION_CODE);
        yaz(aktifDosya, u.toString());
        aktif = u;
        temizle();
    }

    /** Etkin sürümün ve istenen paketlerin kullanmadığı dosyaları siler */
    private void temizle() {
        JSONObject a = aktif; Set<String> kalan = new HashSet<>(); List<JSONObject> parca = new ArrayList<>(); parca.add(a.optJSONObject("files"));
        for (String p : istek) parca.add(paketDosya(a, p));
        for (JSONObject q : parca) if (q != null) for (Iterator<String> i = q.keys(); i.hasNext(); ) { JSONObject d = q.optJSONObject(i.next()); if (d != null) kalan.add(d.optString("h")); }
        File[] hepsi = depo.listFiles();
        if (hepsi != null) for (File d : hepsi) if (!kalan.contains(d.getName())) d.delete();
    }

    interface Adim { void ol(int n); }

    /**
     * Ağ tam bu sırada kesilir ya da el değiştirirse ad çözümlemesi ve bağlantı, kendi süre sınırlarına uymadan dakikalarca dönmeyebilir.
     * Süre dolunca vazgeçilir; sonraki deneme yeni ağla baştan başlar.
     */
    private static int yanit(HttpURLConnection c) throws IOException {
        Future<Integer> f = AG.submit(c::getResponseCode);
        try { return f.get(SURE, TimeUnit.SECONDS); }
        catch (ExecutionException e) { Throwable n = e.getCause(); throw n instanceof IOException ? (IOException) n : new IOException(n); }
        catch (TimeoutException | InterruptedException e) { f.cancel(true); throw new IOException("bağlantı süresi doldu"); }
    }

    static void indir(String url, java.io.OutputStream o, long sinir, Adim adim) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(20000); c.setUseCaches(false); c.setRequestProperty("Cache-Control", "no-cache"); if (url.equals(BuildConfig.SONKAYIT)) c.setRequestProperty("Accept", "application/vnd.github.sha");
        try {
            int kod = yanit(c); if (kod != 200) throw new IOException("indirme yanıtı " + kod);
            long t = 0; byte[] b = new byte[65536]; int n;
            try (InputStream in = c.getInputStream()) {
                while ((n = in.read(b)) > 0) { t += n; if (t > sinir) throw new IOException("dosya çok büyük"); o.write(b, 0, n); if (adim != null) adim.ol(n); }
            }
        } finally { c.disconnect(); }
    }

    /** Yeni uygulama dosyası yayınlanmış mı: sürüm numarası APK'dan önce artmışsa kullanıcıya boş indirme sunma */
    static boolean varMi(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(20000); c.setRequestMethod("HEAD");
        try { return yanit(c) == 200; } finally { c.disconnect(); }
    }

    static String onalti(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }

    private static String metin(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        return o.toString("UTF-8");
    }
}
