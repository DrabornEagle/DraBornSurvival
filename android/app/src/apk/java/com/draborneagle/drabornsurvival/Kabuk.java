package com.draborneagle.drabornsurvival;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Locale;

/** Uygulamanın (kabuğun) kendi güncellemesi, APK kanalı: yeni APK GitHub'dan iner, kurulumu Android'in kendi penceresi yapar. */
final class Kabuk {
    private static final String APK = BuildConfig.KOK + "apk/DraBornSurvival-v%1$s.apk";
    private final Oyun o;
    private volatile String yeni;
    private boolean izinBekliyor;

    Kabuk(Oyun o) { this.o = o; }

    private static String adres(String surum) { return String.format(Locale.ROOT, APK, surum); }

    /** Sürüm numarası APK'dan önce artmışsa oyuncuya boş indirme sunma */
    boolean hazir(String surum) throws IOException {
        if (!surum.matches("[0-9.]{3,16}") || !Depo.varMi(adres(surum))) return false;
        yeni = surum;
        return true;
    }

    /** Kurma izni yoksa önce ayar ekranını aç: sistemin kendi uyarısı Android 14'te izin verilince kurulum penceresini de kapatıyor */
    void baslat() {
        if (!o.getPackageManager().canRequestPackageInstalls()) {
            try {
                o.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + o.getPackageName())));
                izinBekliyor = true; Oyun.bildir("{\"k\":\"izin\"}"); return;
            } catch (RuntimeException e) { /* bu telefonda ayar ekranı yok: izni sistem kendisi sorsun */ }
        }
        kur();
    }

    private void kur() {
        o.isle(() -> {
            String v = yeni;
            if (v == null) return;
            File f = new File(o.getCacheDir(), "guncelleme.apk");
            try {
                final long[] t = {0}; Depo.Ilerleme il = Oyun.ilerleme("dl");
                try (FileOutputStream c = new FileOutputStream(f)) { Depo.indir(adres(v), c, 200L << 20, n -> { t[0] += n; il.ol(t[0], Math.max(t[0] + 1, 40L << 20)); }); }
                Kurulum.baslat(o, f);
                Oyun.bildir("{\"k\":\"kur\"}");
            } catch (Exception e) { Oyun.bildir("{\"k\":\"hata\",\"m\":\"İndirilemedi, bağlantını denetle\"}"); } finally { f.delete(); }
        });
    }

    /** Ayar ekranından dönüldü */
    void donus() {
        if (!izinBekliyor) return;
        izinBekliyor = false;
        if (o.getPackageManager().canRequestPackageInstalls()) kur(); else Oyun.bildir("{\"k\":\"hata\",\"m\":\"Kurma izni verilmedi, yeni sürüm kurulmadı\"}");
    }
}
