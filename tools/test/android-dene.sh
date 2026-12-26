#!/usr/bin/env bash
# Taklitçide 1) imzalı yayın derlemesi eski sürümden güncelini kendi indirir mi 2) deneme derlemesiyle dünyaya girilir mi
set -u; mkdir -p deneme; rm -f deneme/sonuc.txt; P=com.draborneagle.drabornsurvival; s=0
a() { timeout 25 adb "$@"; }
canli() { [ "$(timeout 10 adb get-state 2>/dev/null)" = device ] || { echo 'TAKLİTÇİ ÇÖKTÜ (uygulama değil, sanal telefon)'; echo coktu > deneme/sonuc.txt; exit 3; }; }
cek() { a exec-out screencap -p > "deneme/$1.png"; }
a shell settings put secure immersive_mode_confirmations confirmed; a shell wm size 540x1200; a shell wm density 200
echo "WebView: $(a shell dumpsys package com.google.android.webview | grep -m1 versionName) | GL: $(a shell dumpsys SurfaceFlinger | grep -m1 GLES)"
timeout 120 adb install -r android/app/build/outputs/apk/release/app-release.apk || exit 1
a logcat -c; a shell am start -W -n $P/.Oyun
for i in $(seq 1 60); do canli; a logcat -d -s chromium > deneme/kayit1.txt; grep -qE 'DraBornSurvival .* hazır|Uncaught' deneme/kayit1.txt && break; [ $((i % 10)) = 0 ] && cek "0-bekleme$i"; sleep 2; done
cek 1-baslatici; a logcat -d > deneme/tum1.txt; grep -iE 'chromium|AndroidRuntime|libc  |DEBUG' deneme/tum1.txt | tail -200 > deneme/kayit1.txt
grep -oE 'DraBornSurvival [0-9.]+ [a-z0-9]+ (açıldı|hazır)' deneme/tum1.txt | tee deneme/surumler.txt; rm deneme/tum1.txt
grep -q 'eskisurum açıldı' deneme/surumler.txt || { echo 'ESKİ SÜRÜM AÇILMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'hazır' || { echo 'HAZIR OLMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'eskisurum' && { echo 'GÜNCELLEME İNMEDİ'; s=1; }
grep -E 'FATAL|Uncaught' deneme/kayit1.txt && s=1
a uninstall $P > /dev/null; a logcat -c; canli
timeout 120 adb install -r android/app/build/outputs/apk/debug/app-debug.apk && a shell am start -W -n $P/.Oyun && timeout -k 5 420 node tools/test/android-oyna.mjs || { s=1; canli; }
canli; a logcat -d | grep -iE 'chromium|AndroidRuntime' | tail -300 > deneme/kayit2.txt; grep -E 'FATAL|Uncaught' deneme/kayit2.txt && s=1
[ $s = 0 ] && echo tamam > deneme/sonuc.txt || echo bozuk > deneme/sonuc.txt
exit $s
