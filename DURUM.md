# DraBornSurvival: durum

Son güncelleme: 28 Aralık 2026

## Yayındaki sürüm

| | |
|---|---|
| Sürüm | 0.7.3, yapı `e746173c` |
| Web | https://www.draborneagle.com/DraBornSurvival/ |
| APK | [DraBornSurvival-v0.7.3.apk](https://github.com/DrabornEagle/DraBornSurvival/raw/HEAD/apk/DraBornSurvival-v0.7.3.apk), sürüm kodu 10 |
| Google Play | AAB hazır, sürüm kodu 1. Mağazada henüz yayında değil. |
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

**Denenmeyenler:** Gerçek telefonda FPS ölçülmedi (hedef cihaz Redmi Note 15). Müzikler kulakla dinlenmedi.

## Sırada

- [ ] Play Console formlarını bitir. Oturum açma bilgileri ve veri güvenliği üzerinde çalışılıyor; cevaplar [play/README.md](play/README.md) içinde.
- [ ] AAB'yi dahili teste yükle ve gerçek telefonda dene.
- [ ] Hesap kişisel ve 13 Kasım 2023'ten sonra açıldıysa: en az 12 kişiyle 14 gün kesintisiz kapalı test.
- [ ] Üretim erişimi iste ve yayınla.
- [ ] Redmi Note 15'te FPS'i ve müzikleri kontrol et.
- [ ] Android geliştirici doğrulaması için paket adını ve GitHub sürümünün imza anahtarını kaydet.

## Yeni sürüm çıkarırken

- **Yalnız oyun içeriği değiştiyse:** `surum.json` içinde `version` ve `notes` değişir. Launcher günceller, Play'e yükleme gerekmez.
- **Android tarafı değiştiyse:** APK için `code` ve `kabuk.apk`, Play için `play` ve `kabuk.play` artar. Play sürümü mağazada yayımlandıktan sonra gönderilir.
- `dist/` elle değiştirilmez; GitHub Actions derler. Bu dala giden derleme doğrudan oyunculara ulaşır, yarım iş `[skip ci]` ile gönderilir.

Keystore, parolalar, yönetim anahtarı ve inceleme hesabı bu depoda durmaz.
