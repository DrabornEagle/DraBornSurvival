package com.draborneagle.drabornsurvival;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class Oyun extends Activity {
    // Google'ın bu iş için ayırdığı, gerçek bir siteye gitmeyen adres
    private static final String EV = "appassets.androidplatform.net";
    private static final Map<String, String> TUR = new HashMap<>();
    static {
        TUR.put("html", "text/html"); TUR.put("js", "text/javascript"); TUR.put("css", "text/css"); TUR.put("json", "application/json");
        TUR.put("webp", "image/webp"); TUR.put("png", "image/png"); TUR.put("svg", "image/svg+xml"); TUR.put("mp3", "audio/mpeg");
        TUR.put("woff2", "font/woff2"); TUR.put("webmanifest", "application/manifest+json");
    }
    private static volatile Oyun acik;

    private final ExecutorService is = Executors.newSingleThreadExecutor();
    private FrameLayout kok;
    private WebView web;
    private volatile boolean sayfa;
    private Depo depo;
    private final Kabuk kabuk = new Kabuk(this);

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        acik = this;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        kok = new FrameLayout(this);
        kok.setBackgroundColor(Color.rgb(12, 21, 26));
        // Klavye açılınca yazı alanı üstte kalsın
        kok.setOnApplyWindowInsetsListener((v, i) -> {
            int alt = Build.VERSION.SDK_INT >= 30 ? i.getInsets(WindowInsets.Type.ime()).bottom : 0;
            v.setPadding(0, 0, 0, alt);
            return i;
        });
        setContentView(kok);
        try { depo = new Depo(this); } catch (Exception e) { throw new IllegalStateException("Oyun dosyaları açılamadı", e); }
        kur();
        // Sistem açılışı, sayfa kendi açılış ekranını çizmeye hazır olana dek durur: arada boş ekran görünmez
        final long enGec = android.os.SystemClock.uptimeMillis() + 2600;
        kok.getViewTreeObserver().addOnPreDrawListener(new android.view.ViewTreeObserver.OnPreDrawListener() {
            @Override public boolean onPreDraw() {
                if (!sayfa && android.os.SystemClock.uptimeMillis() < enGec) return false;
                kok.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 31) getSplashScreen().setOnExitAnimationListener(v -> v.animate().alpha(0f).setDuration(240).withEndAction(v::remove).start());
        tamEkran();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::geri);
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void kur() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(12, 21, 26));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Yerel(), "Yerel");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return EV.equals(r.getUrl().getHost()) ? yanit(r) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (EV.equals(u.getHost())) return false;
                if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception yok) { /* tarayıcı yok */ }
                return true;
            }
            @Override public void onPageFinished(WebView v, String u) { sayfa = true; }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Bellek yetmediğinde Android görüntüyü kapatabilir: oyunu baştan aç, kayıt sunucuda ve cihazda durur
                if (v == web) { kok.removeView(v); v.destroy(); kur(); }
                return true;
            }
        });
        kok.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl("https://" + EV + "/index.html");
    }

    private WebResourceResponse yanit(WebResourceRequest r) {
        String yol = r.getUrl().getPath();
        yol = yol == null || yol.length() < 2 ? "index.html" : yol.substring(1);
        Map<String, String> bas = new HashMap<>();
        bas.put("Cache-Control", "no-cache"); bas.put("X-Content-Type-Options", "nosniff");
        try {
            Depo.Kaynak k = depo.ac(yol);
            if (k == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", bas, new ByteArrayInputStream(new byte[0]));
            String uz = yol.substring(yol.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT), tur = TUR.get(uz);
            if (tur == null) tur = "application/octet-stream";
            String kod = tur.startsWith("text/") || tur.contains("json") ? "utf-8" : null;
            bas.put("Accept-Ranges", "bytes");
            String ar = null;
            for (Map.Entry<String, String> e : r.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(e.getKey())) ar = e.getValue();
            if (ar != null && ar.matches("bytes=\\d+-\\d*")) {
                String[] p = ar.substring(6).split("-");
                long a = Long.parseLong(p[0]), z = p.length > 1 ? Math.min(Long.parseLong(p[1]), k.boy - 1) : k.boy - 1;
                if (a > z) { k.in.close(); bas.put("Content-Range", "bytes */" + k.boy); return new WebResourceResponse(tur, kod, 416, "Aralik disi", bas, new ByteArrayInputStream(new byte[0])); }
                // WebView parça isteğinde akışı baştan 'a' kadar kendisi atlar; bu yüzden akış dosyanın başından, z'ye dek verilir
                bas.put("Content-Range", "bytes " + a + "-" + z + "/" + k.boy); bas.put("Content-Length", String.valueOf(z - a + 1));
                return new WebResourceResponse(tur, kod, 206, "Partial Content", bas, new Sinirli(k.in, z + 1));
            }
            bas.put("Content-Length", String.valueOf(k.boy));
            return new WebResourceResponse(tur, kod, 200, "OK", bas, k.in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 500, "Hata", bas, new ByteArrayInputStream(new byte[0]));
        }
    }

    /** Sayfaya olay gönderir (ana iş parçacığından) */
    static void bildir(String json) { cagir("yerelOlay", json); }
    private static void paketBildir(String json) { cagir("yerelPaket", json); }
    private static void cagir(String ad, String json) {
        Oyun o = acik;
        if (o != null) o.runOnUiThread(() -> { if (o.web != null) o.web.evaluateJavascript("window." + ad + "&&window." + ad + "(" + json + ")", null); });
    }

    static Depo.Ilerleme ilerleme(String k) {
        final long[] son = {0};
        return (d, t) -> { long n = System.currentTimeMillis(); if (n - son[0] > 90 || d >= t) { son[0] = n; bildir("{\"k\":\"" + k + "\",\"done\":" + d + ",\"total\":" + t + "}"); } };
    }

    void isle(Runnable r) { is.execute(r); }

    /** Bu içerik daha yeni bir kabuk mu istiyor? version.json → kabuk → kanal → {kod, surum}. Boş = hayır, içerik başlatıcıdan yenilenir. */
    private String kabukIste(JSONObject u) throws IOException {
        JSONObject k = u.optJSONObject("kabuk"), b = k == null ? null : k.optJSONObject(BuildConfig.KANAL);
        if (b == null || b.optInt("kod") <= BuildConfig.VERSION_CODE) return "";
        String s = b.optString("surum", u.optString("version"));
        return kabuk.hazir(s) ? s : "";
    }

    interface Is { void yap(JSONObject u) throws Exception; }

    /** Önbellek karışmış, listeyle dosyalar ayrı ana aitse son gönderimin kendi adresinden bir kez daha dener */
    private void saglam(JSONObject u, Is i) throws Exception {
        try { i.yap(u); }
        catch (Exception e) { if (!depo.sabitle()) throw e; try { i.yap(depo.uzak()); } finally { depo.serbest(); } }
    }

    /** Oyunun çağırabildiği yerel işlevler */
    private final class Yerel {
        @JavascriptInterface public String surum() { return BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ")"; }

        /** Açılış ekranının betiği çalıştı: sistem açılışı kalkabilir */
        @JavascriptInterface public void acildi() { sayfa = true; }

        @JavascriptInterface public void denetle() {
            is.execute(() -> {
                try {
                    JSONObject u = depo.uzak(); String ks = kabukIste(u);
                    if (!ks.isEmpty()) bildir(new JSONObject().put("k", "apk").put("ver", ks).put("kanal", BuildConfig.KANAL).toString());
                    else if (!depo.guncel(u)) {
                        String once = depo.yapi(); boolean eksik = depo.paketEksik();
                        saglam(u, y -> { if (!depo.guncel(y)) depo.guncelle(y, ilerleme("dl")); });
                        if (eksik || !once.equals(depo.yapi())) { bildir("{\"k\":\"yeni\"}"); return; }
                    }
                    bildir("{\"k\":\"tamam\"}");
                } catch (Exception e) { Log.i("DraBornSurvival", "güncelleme denetlenemedi: " + e); bildir("{\"k\":\"tamam\",\"cevrimdisi\":1}"); }
            });
        }

        /** Zorunlu kabuk güncellemesi: APK kanalında indirip kurar, Play kanalında mağazayı açar */
        @JavascriptInterface public void apkIndir() { runOnUiThread(kabuk::baslat); }

        @JavascriptInterface public String kanal() { return BuildConfig.KANAL; }

        @JavascriptInterface public boolean paketVar(String ad) { return depo.paketVar(ad); }

        /** İsteğe bağlı paketi indirir; ilerleme ve sonuç window.yerelPaket ile döner */
        @JavascriptInterface public void paketIndir(String ad) {
            is.execute(() -> {
                try {
                    if (!depo.paketVar(ad)) {
                        JSONObject u = depo.uzak();
                        if (!kabukIste(u).isEmpty()) { paketBildir("{\"k\":\"pkhata\",\"m\":\"Önce uygulamayı güncelle\"}"); return; }
                        final long[] son = {0};
                        saglam(u, y -> depo.paketKur(ad, y, (d, t) -> { long n = System.currentTimeMillis(); if (n - son[0] > 90 || d >= t) { son[0] = n; paketBildir("{\"k\":\"pk\",\"done\":" + d + ",\"total\":" + t + "}"); } }));
                    }
                    paketBildir("{\"k\":\"pktamam\"}");
                } catch (Exception e) { paketBildir("{\"k\":\"pkhata\",\"m\":\"Paket inmedi. Bağlantını denetle.\"}"); }
            });
        }

        @JavascriptInterface public void paketSil(String ad) { is.execute(() -> { try { depo.paketSil(ad); } catch (IOException e) { /* dosyalar sonraki güncellemede silinir */ } }); }

        @JavascriptInterface public void kopyala(String s) {
            runOnUiThread(() -> { ClipboardManager m = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE); if (m != null) m.setPrimaryClip(ClipData.newPlainText("DraBornSurvival", s)); });
        }
    }

    private static final class Sinirli extends InputStream {
        private final InputStream in; private long kalan;
        Sinirli(InputStream in, long kalan) { this.in = in; this.kalan = kalan; }
        @Override public int read() throws IOException { if (kalan <= 0) return -1; int b = in.read(); if (b >= 0) kalan--; return b; }
        @Override public int read(byte[] b, int o, int n) throws IOException { if (kalan <= 0) return -1; int r = in.read(b, o, (int) Math.min(n, kalan)); if (r > 0) kalan -= r; return r; }
        @Override public long skip(long n) throws IOException { long r = in.skip(Math.min(n, kalan)); kalan -= r; return r; }
        @Override public int available() throws IOException { return (int) Math.min(in.available(), kalan); }
        @Override public void close() throws IOException { in.close(); }
    }

    @SuppressWarnings("deprecation")
    private void tamEkran() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) tamEkran(); }

    @Override @SuppressWarnings("deprecation") @SuppressLint("GestureBackNavigation")
    public void onBackPressed() { geri(); }

    /** Geri: oyunda pencere kapatır, ana ekranda uygulamayı arka plana alır */
    private void geri() {
        if (web == null) return;
        web.evaluateJavascript("!!(window.yerelGeri&&window.yerelGeri())", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }

    @Override protected void onResume() {
        super.onResume(); web.onResume(); tamEkran(); kabuk.donus();
    }

    @Override protected void onDestroy() {
        if (acik == this) acik = null;
        is.shutdownNow();
        kok.removeView(web); web.destroy(); web = null;
        super.onDestroy();
    }
}
