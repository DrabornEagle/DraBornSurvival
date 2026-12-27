package com.draborneagle.drabornsurvival;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** İndirilen APK'yı sistemin kurulum penceresine verir; onay kullanıcıdadır, imza uyuşmazsa Android reddeder. */
public final class Kurulum extends BroadcastReceiver {
    static void baslat(Context c, File apk) throws IOException {
        PackageInstaller p = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams s = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        s.setAppPackageName(c.getPackageName());
        s.setSize(apk.length());
        int id = p.createSession(s);
        try (PackageInstaller.Session o = p.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = o.openWrite("oyun.apk", 0, apk.length())) {
                byte[] b = new byte[65536]; int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                o.fsync(out);
            }
            int bayrak = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            o.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Kurulum.class).setPackage(c.getPackageName()), bayrak).getIntentSender());
        }
    }

    @Override @SuppressWarnings("deprecation")
    public void onReceive(Context c, Intent i) {
        int d = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (d == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent onay = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (onay != null) c.startActivity(onay.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } else if (d != PackageInstaller.STATUS_SUCCESS) Oyun.bildir("{\"k\":\"hata\",\"m\":\"Kurulum tamamlanmadı\"}");
    }
}
