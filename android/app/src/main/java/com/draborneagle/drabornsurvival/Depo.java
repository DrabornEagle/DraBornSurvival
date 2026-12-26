package com.draborneagle.drabornsurvival;

import android.content.Context;
import android.content.res.AssetManager;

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

/**
 * Oyun dosyaları içerik özetine göre saklanır. APK içindeki dosya aynıysa oradan okunur,
 * değişen dosyalar GitHub'dan iner, SHA-256 ile doğrulanır ve hepsi tamamlanınca tek adımda etkinleşir.
 */
final class Depo {
    private String kaynak = BuildConfig.KOK + "dist/";
    static final String APK = BuildConfig.KOK + "apk/DraBornSurvival-v%1$s.apk";
    private static final int ENFAZLA = 64 << 20;

    interface Ilerleme { void ol(long done, long total); }

    static final class Kaynak {
        final InputStream in; final long boy;
        Kaynak(InputStream in, long boy) { this.in = in; this.boy = boy; }
    }

    private final AssetManager varlik;
    private final File depo, aktifDosya;
    private final JSONObject paket;
    private volatile JSONObject aktif;

    Depo(Context c) throws Exception {
        varlik = c.getAssets();
        depo = new File(c.getFilesDir(), "depo");
        aktifDosya = new File(c.getFilesDir(), "aktif.json");
        if (!depo.isDirectory() && !depo.mkdirs()) throw new IOException("depo açılamadı");
        try (InputStream in = varlik.open("oyun/version.json")) { paket = new JSONObject(metin(in)); }
        aktif = paket;
        if (aktifDosya.exists()) try (InputStream in = new FileInputStream(aktifDosya)) {
            JSONObject a = new JSONObject(metin(in));
            // Daha yeni bir APK kurulduysa eski indirme değil APK'nın kendi dosyaları geçerlidir
            if (a.getInt("code") >= paket.getInt("code") && a.optInt("apk") == BuildConfig.VERSION_CODE && tam(a)) aktif = a;
        } catch (Exception bozuk) { aktif = paket; }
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
        if (!gecerli(h)) return null;
        long boy = a.optJSONObject("files").optJSONObject(yol).optLong("s");
        if (h.equals(ozet(paket, yol))) return new Kaynak(varlik.open("oyun/" + yol), boy);
        return new Kaynak(new FileInputStream(new File(depo, h)), boy);
    }

    String yapi() { return aktif.optString("build"); }

    /** Uzak sürümü okur. Dönen: null = güncel, aksi hâlde uzak sürüm bilgisi */
    JSONObject bak() throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        indir(kaynak + "version.json", b, 4 << 20, null);
        JSONObject u = new JSONObject(b.toString("UTF-8"));
        u.getInt("code"); u.getJSONObject("files"); u.getString("build");
        return u.getString("build").equals(yapi()) ? null : u;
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
        JSONObject f = u.getJSONObject("files");
        List<String> eksik = new ArrayList<>(); Set<String> gorulen = new HashSet<>(); long top = 0;
        for (Iterator<String> i = f.keys(); i.hasNext(); ) {
            String y = i.next(), h = ozet(u, y); long s = f.getJSONObject(y).getLong("s");
            if (!gecerli(h) || y.contains("..") || y.startsWith("/") || s < 0 || s > ENFAZLA) throw new IOException("geçersiz kayıt: " + y);
            if (h.equals(ozet(paket, y)) || new File(depo, h).length() == s && s > 0) continue;
            eksik.add(y); if (gorulen.add(h)) top += s;
        }
        final long[] bitti = {0}; final long toplam = Math.max(1, top); il.ol(0, toplam);
        for (String y : eksik) {
            String h = ozet(u, y); File hedef = new File(depo, h), gec = new File(depo, h + ".gec");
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
        File gec = new File(aktifDosya.getPath() + ".gec");
        try (FileOutputStream o = new FileOutputStream(gec)) { o.write(u.toString().getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); }
        if (!gec.renameTo(aktifDosya)) throw new IOException("sürüm etkinleştirilemedi");
        aktif = u;
        Set<String> kalan = new HashSet<>();
        for (Iterator<String> i = f.keys(); i.hasNext(); ) kalan.add(ozet(u, i.next()));
        File[] hepsi = depo.listFiles();
        if (hepsi != null) for (File d : hepsi) if (!kalan.contains(d.getName())) d.delete();
    }

    interface Adim { void ol(int n); }

    static void indir(String url, java.io.OutputStream o, long sinir, Adim adim) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(20000); c.setUseCaches(false); c.setRequestProperty("Cache-Control", "no-cache"); if (url.equals(BuildConfig.SONKAYIT)) c.setRequestProperty("Accept", "application/vnd.github.sha");
        try {
            if (c.getResponseCode() != 200) throw new IOException("indirme yanıtı " + c.getResponseCode());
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
        try { return c.getResponseCode() == 200; } finally { c.disconnect(); }
    }

    static String onalti(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }

    private static String metin(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        return o.toString("UTF-8");
    }
}
