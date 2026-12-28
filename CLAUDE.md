# DraBornSurvival: kalıcı kurallar

Özgün, voksel hayatta kalma MMORPG'si. İstemci Three.js + TypeScript, sunucu Cloudflare Worker, Android kabuğu WebView. İşe başlamadan önce [DURUM.md](DURUM.md) dosyasını oku.

## Temel kurallar

- **Çalışan özellikleri bozma.** İstenmeyen yeri değiştirme. Launcher ve ana menü düzenine, varsayılan HD grafik ayarlarına açıkça istenmedikçe dokunma.
- **Emin olmadığını uydurma, sor.** Denenmemiş şeyi denenmiş gibi yazma.
- **Testleri atlama, kapatma ya da silme.** Kalan test varsa yayınlama.
- **İş bitince DURUM.md'yi güncelle,** aynı işle birlikte commit'le ve push'la.
- Geliştiriciye Türkçe yaz. Oyun arayüzü ve commit mesajları da Türkçedir.
- Oyun özgün kalmalı: başka oyunların adı, modeli, dokusu ya da müziği kullanılmaz.

## Yeni oturumda başlarken

1. DURUM.md'yi oku, `git fetch` yap, `claude/DraBornSurvival` dalında çalış.
2. `npm ci`, sonra `npm run check` ve `npm test`.
3. `node tools/canli.mjs` yayındaki sürümü denetler.

Önceki oturumun geçici dosyaları yeni oturuma gelmez. **Keystore, parolalar, yönetim anahtarı ve inceleme hesabı yalnız geliştiricidedir** (`DraBornSurvival-v0.7.3-hepsi.zip`; inceleme hesabı sohbette verildi). APK için gerekmez, GitHub secret'ları yeter. Yeni AAB gerekirse zip'i geliştiriciden iste.

| Araç | İş |
|---|---|
| `node tools/build.mjs` | Oyunu `dist/` içine derler; deneme sonrası `git checkout dist && git clean -fd dist` |
| `node tools/play.mjs <senaryo.js> [en] [boy]` | Oyun içi deneme ve ekran görüntüsü (`FHD=1` Full HD) |
| `node tools/ui.mjs <senaryo.js> [en] [boy]` | Arayüz denemesi, `dist/` ister |
| `node tools/canli.mjs` | Canlı dosyalar, yasal sayfalar, sunucu ve sitede oyuna giriş |

Ekran görüntüleri `/tmp/dbs` içine yazılır. Sanal telefon gerçek telefonun FPS'ini göstermez.

## Adlandırma

| Ne | Düzen |
|---|---|
| Paket adı | `com.draborneagle.drabornsurvival` (değişmez) |
| Sürüm | `surum.json` tek kaynaktır: `version`, `code` (APK) ve `play` (Google Play) **her zaman eşit**, `icerik` (10'un altına inmez), `kabuk`, `notes`, `gecmis` |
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
- **APK ve AAB sürüm kodları eşit ilerler:** `code` ve `play` birlikte artar (sıradaki 2). Yayımlanmış kod düşürülmez, yeniden kullanılmaz.
- `icerik` uygulama kodu değildir. Play'deki ilk paketin içinde 10 yazar; küçültülürse testçilerde inen güncelleme her açılışta silinir.
- **Keystore, parolalar, `anahtar.properties`, yönetim anahtarı ve inceleme hesabı depoya asla girmez.** Depo herkese açıktır.

## Yayın

`dist/` doğrudan oyunculara gider: launcher varsayılan daldaki `dist/version.json` dosyasını izler. `dist/` elle değiştirilmez, commit'lenmez; `derle.yml` üretir. `client/`, `server/`, `tools/` ya da `surum.json` değişikliği `[skip ci]` olmadan gönderilirse yayın başlar. `surum.json`, `android/` ve `tools/test/` ayrıca `android.yml` akışını da başlatır.

1. `npm run check` ve `npm test`; değişikliği `[skip ci]` ile gönder.
2. `android.yml` akışını `yalniz_dene=true` ile çalıştır. Android 12, 14 ve 15'in üçü de geçmeli.
3. Aynı akışı `yalniz_dene=false` ile çalıştır: imzalı APK yayınlanır.
4. README'deki APK bağlantısını güncelle (`[skip ci]`), sonra `derle.yml` akışını çalıştır.
5. `DrabornEagle_Web` deposunda `drabornsurvival-web-sync.yml` akışını çalıştır.
6. `node tools/canli.mjs` ile canlı sürümü doğrula, DURUM.md'yi güncelle.

- Sunucu değiştiyse önce sunucu yayınlanır: Cloudflare Worker `drabornsurvival`. `SECRET` ve `YONETIM` değerleri korunur, `SECRET` asla yenilenmez (bütün oturumlar düşer); tablolar yalnız eklenerek değişir. Hesaptaki öteki worker'lara dokunma.
- Zorunlu Play güncellemesinde `kabuk.play`, yeni sürüm mağazada yayımlandıktan **sonra** gönderilir.
- Google Play adımları: [play/README.md](play/README.md).
- Yeni veri toplama, reklam ya da satın alma eklenirse önce gizlilik politikası ve Play formları güncellenir.
