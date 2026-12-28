# DraBornSurvival: durum

Son güncelleme: 28 Aralık 2026

## Yayındaki sürüm

| | |
|---|---|
| Sürüm | 0.7.3, yapı `e746173c` |
| Web | https://www.draborneagle.com/DraBornSurvival/ |
| APK | [DraBornSurvival-v0.7.3.apk](https://github.com/DrabornEagle/DraBornSurvival/raw/HEAD/apk/DraBornSurvival-v0.7.3.apk), sürüm kodu 1 |
| Google Play | **Kapalı testte yayında** (28 Aralık 2026), sürüm kodu 1. Üretime geçmek için 14 günlük test gerekiyor. |
| Paket adı | `com.draborneagle.drabornsurvival` |
| Android | En düşük 8.0 (API 26), hedef API 36 |
| Dal | `claude/DraBornSurvival` |

## 0.7.3'te tamamlananlar

- Zeval: son durakta uyanan, 7 fazda büyüyen dev
- Altı istasyonlu, binilebilen tren hattı ve her şafakta kalkan roket
- 5 güvenli köy, 23 görev, 4 yeni ay canavarı
- İsteğe bağlı Full HD Texture paketi; HD ve Full HD için ayrı ayarlar
- Eğlence modunda ölümsüzlük; yeteneklerde bekleme süresi yok
- Açılış ekranı, yeni sayfa zemini, yenilenen müzikler
- Dev yenilince kilitlenen kontroller ve iç içe giren küçük canavarlar düzeltildi
- Ağ kesilirken takılan bağlantının güncelleme denetimini durdurması düzeltildi
- Google Play: ayrı Play derlemesi, hesap silme sayfası, şikâyet ve engelleme, yönetim sayfası, mağaza metinleri ve görseller

## Denenenler

- 22 otomatik test geçti.
- Android 12, 14 ve 15 sanal telefonlarında internetsiz açılış, güncelleme, Full HD geçişi, APK kurulumu ve Google Play'e yönlendirme geçti.
- Canlı dosyaların özetleri doğrulandı; canlı sitede dünyaya kadar girildi, hata çıkmadı.

**Geliştirici bildirimi (28 Aralık 2026):** Oyunda hata ya da sorun yok. Redmi Note 15 için FPS değeri kaydedilmedi.

## Alınan kararlar

- **Grafik:** 0.7.1 optimizasyonu beğenilmedi. Varsayılan HD görüntü 0.4.0 / 0.7.2 ayarlarıdır; 0.7.0 görüntüsü isteğe bağlı Full HD Texture paketidir. Zayıf telefonlar (Redmi Note 15) HD'yi kullanır.
- **İki dağıtım kanalı:** `apk` (GitHub) ve `play` (Google Play). Sürüm kodları eşit ilerler: ikisi de 1, sıradaki 2. (APK 28 Aralık 2026'da 10'dan 1'e indirildi.)
- **Güncelleme:** Oyun içeriğini iki kanalda da launcher indirir. Yalnız uygulamanın kendisi değişince Play sürümü mağazaya, APK sürümü yeni APK'ya yönlendirilir.
- **Launcher ve ana menü düzeni** değiştirilmez.
- **Sis** kaldırıldı.
- **Müzik:** Çan ve metal vurma sesi olmayacak.
- **Hedef kitle:** 13 yaş ve üzeri; 13 altı seçilmez.

## Yarım kalan işler

- [ ] Kapalı test: en az 12 kişi teste katılıp 14 gün kesintisiz kalmalı. 15-18 kişi önerilir. Süre, 12. kişi katılınca işler; o tarih henüz bilinmiyor.
- [ ] 14 gün dolunca Play Console'dan üretim erişimi iste (testçi geri bildirimleri sorulur, not al)
- [ ] Android geliştirici doğrulaması: paket adını ve GitHub sürümünün imza anahtarını kaydet

## Bilinen hatalar ve sınırlar

- Bilinen açık bir hata yok; depoda açık issue da yok.
- Kod 10 ya da daha eski GitHub APK'sı yüklü telefona yeni APK kurulmaz; bir kez kaldırılıp kurulmalı.
- Play sürümü, telefondaki GitHub APK'sının üstüne kurulmaz. Önce eskisi kaldırılır; misafir kahramanlar kaldırınca silinir.
- 0.7.3'ten önce kurulmuş dünyalarda köylerin geldiği yerlerde arazi değişmiş görünebilir.

## Sıradaki adım

Testçi sayısını 12'nin üstünde tutup 14 günü tamamlamak. Bu sırada yeni istek gelirse 0.7.4 olarak devam edilir. Yalnız oyun içeriği değişirse launcher günceller, yeni AAB gerekmez.

## Yeni sürüm çıkarırken

- **Yalnız oyun içeriği değiştiyse:** `surum.json` içinde `version` ve `notes` değişir. Launcher günceller, Play'e yükleme gerekmez.
- **Android tarafı değiştiyse:** `code` ve `play` birlikte artar; `kabuk.apk` ve `kabuk.play` de aynı sayıya gelir. Play sürümü mağazada yayımlandıktan sonra gönderilir.
- `dist/` elle değiştirilmez; GitHub Actions derler. Bu dala giden derleme doğrudan oyunculara ulaşır, yarım iş `[skip ci]` ile gönderilir.
- Kalıcı kurallar: [CLAUDE.md](CLAUDE.md).

Keystore, parolalar, yönetim anahtarı ve inceleme hesabı bu depoda durmaz.
