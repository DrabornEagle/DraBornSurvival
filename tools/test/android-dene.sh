#!/usr/bin/env bash
# Taklitçide 1) imzalı yayın derlemesi internetsiz açılır, bağlantı gelince güncelini kendi kurar mı 2) deneme derlemesiyle açılışta güncellenip dünyaya girilir mi
set -u; mkdir -p deneme; rm -f deneme/sonuc.txt deneme/dondu.txt; P=com.draborneagle.drabornsurvival; s=0
# makinenin belleği: sanal telefon çökerse bellekten mi olduğu buradan görülür
(while sleep 2; do echo "$(date +%T) boş $(free -m | awk '/Mem/{print $7}') MB, qemu $(ps -eo rss,comm | awk '/qemu/{t+=$1}END{print int(t/1024)}') MB"; done > deneme/bellek.txt) & BLK=$!
# sanal telefonun kendi uygulaması (ör. ana ekranı) donarsa penceresi oyunun üstünü örter: o uygulama kapatılır. Donan oyunsa deneme kalır.
(while sleep 4; do for p in $(timeout 10 adb shell dumpsys window windows 2>/dev/null | grep -oE 'Application Not Responding: [A-Za-z0-9_.]+' | awk '{print $NF}' | sort -u); do
  if [ "$p" = "$P" ]; then echo "OYUN DONDU $(date +%T)" | tee -a deneme/dondu.txt; else echo "sanal telefonun uygulaması dondu, kapatıldı: $p"; timeout 10 adb shell am force-stop "$p"; fi; done; done) & DON=$!; trap 'kill $BLK $DON 2>/dev/null' EXIT
a() { timeout 25 adb "$@"; }
canli() { [ "$(timeout 10 adb get-state 2>/dev/null)" = device ] || { echo 'TAKLİTÇİ ÇÖKTÜ (uygulama değil, sanal telefon)'; echo coktu > deneme/sonuc.txt; exit 3; }; }
cek() { a exec-out screencap -p > "deneme/$1.png"; }
# uygulamanın süreci neden bitti: çökme, donma ya da sistemin kapatması (sebebiyle)
neden() { echo "-- süreç kaydı ($1)"; a logcat -b events -d | grep -E 'am_(kill|proc_died|crash|anr|low_memory)|wm_(finish|destroy)_activity' | grep -E "$P|low_memory" | cut -c1-260 | tee "deneme/surec$1.txt"; a logcat -d | grep -E "(Killing|Process|Force stopping).*$P" | cut -c1-260 | tee -a "deneme/surec$1.txt"; }
# başka uygulamaların "yanıt vermiyor" penceresi oyunun üstünü örtüp geri tuşunu kapmasın
a shell settings put global hide_error_dialogs 1; a shell settings put secure immersive_mode_confirmations confirmed; a shell wm size 540x1200; a shell wm density 200
echo "WebView: $(a shell dumpsys package com.google.android.webview | grep -m1 versionName) | GL: $(a shell dumpsys SurfaceFlinger | grep -m1 GLES)"
timeout 120 adb install -r android/app/build/outputs/apk/apk/release/app-apk-release.apk || exit 1
# önce internetsiz aç: oyun eski sürümle açılmalı, bağlantı gelince güncellemeyi kendisi kurmalı
ag() { a shell cmd connectivity airplane-mode "$([ "$1" = disable ] && echo enable || echo disable)" > /dev/null 2>&1; a shell svc wifi "$1"; a shell svc data "$1"; }
netvar() { a shell ping -c 1 -W 2 8.8.8.8 > /dev/null 2>&1 || a shell dumpsys connectivity | grep -qE 'Active default network: [0-9]+'; }
# sanal telefon ağı kendisi geri açabiliyor: gerçekten kesilene kadar bekle. Kesikken yeni sürüm indiyse ağ geri gelmiş demektir;
# o tur internetsiz açılışı ölçmedi, baştan kurup yeniden ölç. Hiçbir turda internetsiz "hazır" görülmezse deneme aşağıda kalır.
for tur in 1 2 3 4; do gecersiz=0
  for i in $(seq 1 20); do ag disable; sleep 3; netvar || { sleep 2; netvar || { echo '✓ ağ kesildi'; break; }; }; done; a logcat -c; a logcat -b events -c; a shell am start -W -n $P/.Oyun
  for i in $(seq 1 45); do canli; a logcat -d -s chromium > deneme/kayit0.txt; grep -qE 'eskisurum hazır' deneme/kayit0.txt && { echo '✓ internetsiz açıldı'; break 2; }
    grep -E 'DraBornSurvival .* (açıldı|hazır)' deneme/kayit0.txt | grep -qv eskisurum && { gecersiz=1; break; }; sleep 2; done
  [ $gecersiz = 1 ] || break; echo "ağ kendiliğinden geri geldi, tur $tur sayılmadı"; a uninstall $P > /dev/null; timeout 120 adb install -r android/app/build/outputs/apk/apk/release/app-apk-release.apk || exit 1
done
ag enable; echo 'internet açıldı'
for i in $(seq 1 60); do canli; a logcat -d -s chromium > deneme/kayit1.txt; grep -E 'DraBornSurvival .* hazır|Uncaught' deneme/kayit1.txt | grep -qv eskisurum && break; [ $((i % 10)) = 0 ] && cek "0-bekleme$i"; sleep 2; done
cek 1-baslatici; a logcat -d > deneme/tum1.txt; grep -iE 'chromium|AndroidRuntime|libc  |DEBUG|DraBornSurvival:' deneme/tum1.txt | tail -200 > deneme/kayit1.txt
grep -oE 'DraBornSurvival [0-9.]+ [a-z0-9]+ (açıldı|hazır)' deneme/tum1.txt | tee deneme/surumler.txt; rm deneme/tum1.txt
grep -q 'eskisurum hazır' deneme/surumler.txt || { echo 'İNTERNETSİZ AÇILMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'hazır' || { echo 'HAZIR OLMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'eskisurum' && { echo 'GÜNCELLEME İNMEDİ'; s=1; }
grep -E 'FATAL|Uncaught' deneme/kayit1.txt && s=1
neden 1; a uninstall $P > /dev/null; a logcat -c; a logcat -b events -c; canli
(cd deneme-apk && exec python3 -m http.server 8790 > /dev/null 2>&1) & SRV=$!; trap 'kill $BLK $DON $SRV 2>/dev/null' EXIT; export DBS_YAPI=$(node -p "JSON.parse(require('fs').readFileSync('deneme-apk/SON/dist/version.json')).build"); echo "oynanacak yapı: $DBS_YAPI"
# sanal telefonun Google hizmetleri deneme sırasında yeniden başlarsa Android, WebView'ın yazı tipi bağı yüzünden oyunu da kapatır (am_kill "in dying proc com.google.android.gms").
# Yalnız bu kayıt varsa bölüm sıfırdan yinelenir; bölümün geçmesi yine şarttır, başka her hata denemeyi düşürür.
for tur in 1 2 3; do
  timeout 120 adb install -r deneme-apk/oyna.apk && a shell am start -W -n $P/.Oyun && timeout -k 5 420 node tools/test/android-oyna.mjs && break
  canli; if [ $tur -lt 3 ] && a logcat -b events -d | grep am_kill | grep "$P" | grep -q 'in dying proc com.google.android.gms'; then
    echo "Google hizmetleri yeniden başladı, sistem oyunu kapattı: bölüm yineleniyor (tur $tur)"; neden "gms$tur"; a uninstall $P > /dev/null; a logcat -c; a logcat -b events -c; continue; fi
  s=1; break
done
# Full HD paketi iner, geçilir, geri dönülür
[ $s = 0 ] && { timeout -k 5 330 node tools/test/android-fhd.mjs || { s=1; canli; }; }
# uygulama kendi kendini yeni APK'ya yükseltebiliyor mu; kayıtlar korunuyor mu. Kurma izni önceden verilmez: ilk kez güncelleyen oyuncu gibi ekrandan verilir
a uninstall $P > /dev/null
timeout 120 adb install -r deneme-apk/eski.apk && a shell am start -W -n $P/.Oyun && timeout -k 5 330 node tools/test/android-yukselt.mjs || { s=1; canli; }
# Google Play derlemesi: içerik başlatıcıdan, uygulama yalnız mağazadan güncellenir
cp deneme-apk/icerik.json deneme-apk/HEAD/dist/version.json; a uninstall $P > /dev/null
timeout 120 adb install -r deneme-apk/play.apk && a shell am start -W -n $P/.Oyun && timeout -k 5 240 node tools/test/android-play.mjs || { s=1; canli; }
a uninstall $P > /dev/null; timeout 120 adb install -r deneme-apk/oyna.apk > /dev/null || s=1
kill $SRV
# art arda soğuk açılış: oyun hiçbirinde kendiliğinden kapanmamalı
for t in 1 2 3 4 5; do canli; a shell am force-stop $P; a logcat -c; a shell am start -W -n $P/.Oyun > /dev/null; [ $t = 1 ] && for k in 1 2 3; do cek "9-acilis$k"; sleep 1; done; for i in $(seq 1 30); do a logcat -d -s chromium | grep -q 'hazır' && break; sleep 1; done; sleep 4
  if [ -n "$(a shell pidof $P)" ] && a shell dumpsys activity activities | grep -E 'topResumedActivity|ResumedActivity' | grep -q $P; then echo "✓ soğuk açılış $t"; else echo "✗ soğuk açılış $t: oyun kapandı"; neden "acilis$t"; s=1; fi; done
canli; a logcat -d | grep -iE 'chromium|AndroidRuntime' | tail -300 > deneme/kayit2.txt; grep -E 'FATAL|Uncaught' deneme/kayit2.txt && s=1
neden 2
[ -s deneme/dondu.txt ] && s=1
[ $s = 0 ] && echo tamam > deneme/sonuc.txt || echo bozuk > deneme/sonuc.txt
exit $s
