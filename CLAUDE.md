# DraBornSurvival: kalıcı kurallar

Özgün, voksel hayatta kalma MMORPG'si. İstemci Three.js + TypeScript, sunucu Cloudflare Worker, Android kabuğu WebView. İşe başlamadan önce [DURUM.md](DURUM.md) dosyasını oku.

## Temel kurallar

- **Çalışan özellikleri bozma.** İstenmeyen yeri değiştirme. Launcher ve ana menü düzenine, varsayılan HD grafik ayarlarına açıkça istenmedikçe dokunma.
- **Emin olmadığını uydurma, sor.** Denenmemiş şeyi denenmiş gibi yazma.
- **Testleri atlama, kapatma ya da silme.** Kalan test varsa yayınlama.
- **İş bitince DURUM.md'yi güncelle,** aynı işle birlikte commit'le ve push'la.
- Geliştiriciye Türkçe yaz. Oyun arayüzü ve commit mesajları da Türkçedir.
- Oyun özgün kalmalı: başka oyunların adı, modeli, dokusu ya da müziği kullanılmaz.

## Adlandırma

| Ne | Düzen |
|---|---|
| Paket adı | `com.draborneagle.drabornsurvival` (değişmez) |
| Sürüm | `surum.json` tek kaynaktır: `version`, `code` (APK), `play` (Google Play), `kabuk`, `notes`, `gecmis` |
| APK | `apk/DraBornSurvival-v<sürüm>.apk` |
| Play paketi | `DraBornSurvival-v<sürüm>-play-kod<play>.aab` (depoya konmaz) |
| GitHub sürümü | etiket `v<sürüm>`, başlık `DraBornSurvival v<sürüm>` |
| Android kanalları | `apk` ve `play` |
| Kod | Dosya ve değişken adları çoğunlukla kısa Türkçe, Türkçe karaktersiz: `tren.ts`, `roket.ts`, `guncelle()` |
| Dal | `claude/DraBornSurvival` (varsayılan dal) |

## İmzalı APK ve AAB

- Bütün sürümler aynı anahtarla imzalanır; takma ad `drabornsurvival`. **Yeni anahtar üretme,** yoksa yüklü oyunlar güncellenemez. Parmak izi:
  `CD:8D:26:DA:41:4D:97:48:15:70:A8:0D:91:8B:82:A6:AA:21:55:89:C9:39:52:F6:72:88:CB:0B:D7:9A:52:89`
- **APK'yı GitHub Actions imzalar** (`android.yml`; secret adları `DBS_KEYSTORE_BASE64`, `DBS_KEYSTORE_PASSWORD`). Denemeler geçince APK'yı `apk/` klasörüne ve Releases'a koyar.
- **AAB yerelde imzalanır:** `npm run build`, sonra `gradle -p android bundlePlayRelease`. İmza bilgisi `android/anahtar.properties` dosyasından okunur (`dosya`, `parola`, `takma`).
- Yüklenen sürüm kodu yeniden kullanılmaz; APK için `code`, Play için `play` artar.
- **Keystore, parolalar, `anahtar.properties`, yönetim anahtarı ve inceleme hesabı depoya asla girmez.** Depo herkese açıktır.

## Yayın

`dist/` doğrudan oyunculara gider: launcher varsayılan daldaki `dist/version.json` dosyasını izler. `dist/` elle değiştirilmez, commit'lenmez; `derle.yml` üretir. `client/`, `server/`, `tools/` ya da `surum.json` değişikliği `[skip ci]` olmadan gönderilirse yayın başlar. `surum.json`, `android/` ve `tools/test/` ayrıca `android.yml` akışını da başlatır.

1. `npm run check` ve `npm test`; değişikliği `[skip ci]` ile gönder.
2. `android.yml` akışını `yalniz_dene=true` ile çalıştır. Android 12, 14 ve 15'in üçü de geçmeli.
3. Aynı akışı `yalniz_dene=false` ile çalıştır: imzalı APK yayınlanır.
4. README'deki APK bağlantısını güncelle (`[skip ci]`), sonra `derle.yml` akışını çalıştır.
5. `DrabornEagle_Web` deposunda `drabornsurvival-web-sync.yml` akışını çalıştır.
6. Canlı siteyi ve sürümü doğrula, DURUM.md'yi güncelle.

- Sunucu değiştiyse önce sunucu yayınlanır.
- Zorunlu Play güncellemesinde `kabuk.play`, yeni sürüm mağazada yayımlandıktan **sonra** gönderilir.
- Google Play adımları: [play/README.md](play/README.md).
- Yeni veri toplama, reklam ya da satın alma eklenirse önce gizlilik politikası ve Play formları güncellenir.
