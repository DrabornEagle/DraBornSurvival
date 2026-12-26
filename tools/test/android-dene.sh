#!/usr/bin/env bash
# Taklitçide 1) imzalı yayın derlemesi eski sürümden güncelini kendi indirir mi 2) deneme derlemesiyle dünyaya girilir mi
set -u; mkdir -p deneme; P=com.draborneagle.drabornsurvival; s=0
adb shell wm size 540x1200; adb shell wm density 200
echo "WebView: $(adb shell dumpsys package com.google.android.webview | grep -m1 versionName)"
adb install -r android/app/build/outputs/apk/release/app-release.apk || exit 1
adb logcat -c; adb shell am start -W -n $P/.Oyun
for _ in $(seq 1 90); do adb logcat -d -s chromium | grep -qE 'DraBornSurvival .* hazır|Uncaught' && break; sleep 2; done
adb exec-out screencap -p > deneme/1-baslatici.png
adb logcat -d | grep -oE 'DraBornSurvival [0-9.]+ [a-z0-9]+ (açıldı|hazır)' | tee deneme/surumler.txt
grep -q 'eskisurum açıldı' deneme/surumler.txt || { echo 'ESKİ SÜRÜM AÇILMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'hazır' || { echo 'HAZIR OLMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'eskisurum' && { echo 'GÜNCELLEME İNMEDİ'; s=1; }
adb logcat -d | grep -iE 'chromium|AndroidRuntime' | tail -200 > deneme/kayit1.txt; grep -E 'FATAL|Uncaught' deneme/kayit1.txt && s=1
adb uninstall $P > /dev/null; adb logcat -c
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && adb shell am start -W -n $P/.Oyun && timeout 600 node tools/test/android-oyna.mjs || s=1
adb logcat -d | grep -iE 'chromium|AndroidRuntime' | tail -300 > deneme/kayit2.txt; grep -E 'FATAL|Uncaught' deneme/kayit2.txt && s=1
exit $s
