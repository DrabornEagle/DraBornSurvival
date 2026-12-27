package com.draborneagle.drabornsurvival;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;

/**
 * Uygulamanın (kabuğun) kendi güncellemesi, Google Play kanalı: uygulama kendini asla değiştirmez,
 * zorunlu bir kabuk güncellemesi varsa yalnızca mağaza sayfasını açar. Gerisini Google Play yapar.
 */
final class Kabuk {
    private final Oyun o;

    Kabuk(Oyun o) { this.o = o; }

    boolean hazir(String surum) { return surum.matches("[0-9.]{3,16}"); }

    void baslat() {
        String id = "details?id=" + o.getPackageName();
        try { o.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://" + id)).setPackage("com.android.vending")); }
        catch (ActivityNotFoundException yok) {
            try { o.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/" + id))); }
            catch (ActivityNotFoundException hic) { Oyun.bildir("{\"k\":\"hata\",\"m\":\"Google Play açılamadı\"}"); return; }
        }
        Oyun.bildir("{\"k\":\"magaza\"}");
    }

    void donus() { }
}
