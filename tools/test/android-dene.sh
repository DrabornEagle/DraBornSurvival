#!/usr/bin/env bash
# Taklitçide: kur, aç, güncellemeyi bekle, misafir gir, dünyaya gir; ekran görüntülerini deneme/ içine koy
set -u; mkdir -p deneme; P=com.draborneagle.drabornsurvival
adb install -r android/app/build/outputs/apk/release/app-release.apk || exit 1
adb logcat -c; adb shell am start -W -n $P/.Oyun
cek() { adb exec-out screencap -p > "deneme/$1.png"; }
bekle() { for _ in $(seq 1 "$2"); do adb logcat -d | grep -q "$1" && return 0; sleep 2; done; echo "BEKLENEN GELMEDİ: $1"; return 1; }
s=0
bekle 'DraBornSurvival .* hazır' 90 || s=1
cek 1-baslatici
adb logcat -d | grep -oE 'DraBornSurvival [0-9.]+ [a-z0-9]+ (açıldı|hazır)' | tee deneme/surumler.txt
grep -q 'eskisurum açıldı' deneme/surumler.txt || { echo 'ESKİ SÜRÜM AÇILMADI'; s=1; }
tail -1 deneme/surumler.txt | grep -q 'eskisurum' && { echo 'GÜNCELLEME İNMEDİ'; s=1; }
adb shell dumpsys gfxinfo $P | head -40 > deneme/gfx.txt
adb shell run-as $P ls files 2>/dev/null
adb logcat -d | grep -iE 'chromium|AndroidRuntime|FATAL' | tail -200 > deneme/kayit.txt
grep -E 'FATAL|Uncaught' deneme/kayit.txt && s=1
adb shell pidof $P > /dev/null || { echo 'UYGULAMA KAPANDI'; s=1; }
exit $s
