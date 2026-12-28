# Google Play'e yükleme rehberi

Bu klasörde mağaza sayfası için gereken her şey var. Sırayla git; her bölüm Play Console'daki bir ekrana karşılık gelir.

| Dosya | Nereye |
|---|---|
| `metin/tr.md`, `metin/en.md` | Uygulama adı, kısa ve tam açıklama, yenilikler |
| `ikon-512.png` | Uygulama simgesi |
| `one-cikan-1024x500.png` | Öne çıkan görsel |
| `ekran-1.jpg` … `ekran-8.jpg` | Telefon ekran görüntüleri (1920×1080, hepsi oyunun içinden) |
| `DraBornSurvival-v0.7.3-play-kod1.aab` | Uygulama paketi. Depoda durmaz, sana ayrıca gönderilir. |

## 1. Başlamadan önce

- **Hesabın kişisel ve 13 Kasım 2023'ten sonra açıldıysa** uygulamayı herkese açmadan önce kapalı test yapman gerekir: en az 12 kişi teste katılıp 14 gün kesintisiz kalmalı. Ayrılan olursa sayı düşmesin diye 15-18 kişi çağır. [Google'ın açıklaması](https://support.google.com/googleplay/android-developer/answer/14151465?hl=tr)
- Kendi telefonunda GitHub'dan kurduğun sürüm varsa Play sürümü onun üstüne kurulmaz; önce eskisini kaldırman gerekir. **Misafir kahramanlar yalnız telefonda durur ve kaldırınca silinir.** Kaldırmadan önce oyunda hesap aç; hesaptaki kahramanlar ve dünyalar geri gelir.

## 2. Uygulamayı oluştur

*Tüm uygulamalar → Uygulama oluştur*

| Alan | Değer |
|---|---|
| Uygulama adı | DraBornSurvival: Voksel Diyar |
| Varsayılan dil | Türkçe (tr-TR) |
| Uygulama mı oyun mu | Oyun |
| Ücretli mi | Ücretsiz |

Ücretsiz yayımlanan uygulama sonradan ücretli yapılamaz.

## 3. Uygulama içeriği

*Politika → Uygulama içeriği*

**Gizlilik politikası:** `https://www.draborneagle.com/DraBornSurvival/gizlilik.html`

**Reklamlar:** Hayır, reklam yok.

**Reklam kimliği:** Hayır, kullanılmıyor.

**Uygulama erişimi:** *Bazı işlevler kısıtlı* seçeneğini işaretle. Oyunda bir inceleme hesabı aç (e-posta gerekmez) ve bilgilerini yaz. Açıklama metni:

> Launch the game and tap "Oyna" (Play). Tap "Misafir" to play offline without an account, or "Giriş yap" and use the credentials below for online play, friends and chat. The game's interface is in Turkish.

**Hedef kitle:** 13-15, 16-17, 18 ve üzeri. 13 yaş altını seçme; seçersen Aileler politikası devreye girer ve oyuncular arası sohbet ek koşullar ister. *Mağaza sayfası istemeden çocukların ilgisini çekebilir mi?* sorusuna **Evet** demek dürüst olanı: blok dünyası çocukların da ilgisini çekebilir. Google bu durumda sayfaya “çocuklar için tasarlanmadı” notu koyabilir.

**Haber, sağlık, finans, resmî kurum:** Hiçbiri.

### Veri güvenliği formu

| Soru | Yanıt |
|---|---|
| Kullanıcı verisi topluyor ya da paylaşıyor mu | Evet |
| Veriler aktarılırken şifreleniyor mu | Evet |
| Hesap oluşturma yöntemi | Kullanıcı adı ve parola |
| Hesap silme adresi | `https://www.draborneagle.com/DraBornSurvival/hesap-silme.html` |
| Hesabı silmeden veri silinebilir mi | Evet; aynı adres. Tek kahraman ya da dünya oyunun içinden silinir. |

Toplanan veri türleri. Hepsi için *Toplanıyor: evet, Paylaşılıyor: hayır, Geçici işleniyor: hayır, Kullanıcı seçebilir: evet* (misafir oynayan hiçbirini göndermez).

| Veri türü | Oyundaki karşılığı | Amaç |
|---|---|---|
| Kişisel bilgiler → Kullanıcı kimlikleri | Oyuncu adı | Uygulama işlevi, Hesap yönetimi |
| Mesajlar → Diğer uygulama içi mesajlar | Dünya sohbeti; yalnız şikâyet edilen satırlar en çok 90 gün saklanır | Uygulama işlevi, Dolandırıcılığı önleme ve güvenlik |
| Uygulama etkinliği → Kullanıcının ürettiği diğer içerik | Kahramanlar, dünyalar, kurulan yapılar | Uygulama işlevi |
| Uygulama etkinliği → Diğer işlemler | Son görülme zamanı, dost listesi, görev ve seviye ilerlemesi | Uygulama işlevi |

Konum, kişiler, fotoğraf, ses, finans, sağlık, cihaz kimliği, kilitlenme kaydı: **toplanmıyor.** Başka oyuncuların seni görmesi ve Cloudflare'in sunucuyu barındırması Google'ın tanımında “paylaşma” sayılmaz.

### İçerik derecelendirmesi (IARC)

Kategori: **Oyun**. E-posta kutusuna kendi iletişim adresini yaz.

| Soru konusu | Yanıt |
|---|---|
| Şiddet | Evet: fantastik yaratıklara karşı, gerçekçi değil. Kan ve parçalanma yok. Geyik gibi hayvanlar yiyecek için avlanabilir; vurulan yaratık dağılıp kaybolur. |
| Korku | Evet, hafif: dev canavarlar ve dişli ay |
| Cinsellik, çıplaklık | Hayır |
| Kaba dil | Hayır |
| Uyuşturucu, alkol, tütün | Hayır (iksirler kurgusal) |
| Kumar ya da kumar benzetimi | Hayır |
| Oyuncular birbiriyle iletişim kurabiliyor mu | Evet: yazılı sohbet; şikâyet ve engelleme var |
| Oyuncu içeriği başkalarına görünüyor mu | Evet: kurulan yapılar, dünya adları |
| Konum paylaşımı | Hayır |
| Dijital satın alma, ganimet kutusu satışı | Hayır |

## 4. Mağaza sayfası

*Kullanıcı kazanma → Mağaza varlığı → Mağaza girişi*

1. Metinleri `metin/tr.md` dosyasından al. İngilizce için *Çeviri ekle → en-US* deyip `metin/en.md` dosyasını kullan.
2. Simgeyi, öne çıkan görseli ve sekiz ekran görüntüsünü yükle.
3. **Yapay zekâ beyanı:** Yüklerken görsel başına bir onay kutusu çıkar. Oyunun görselleri yapay zekâ destekli geliştirildiği için kutuyu işaretli bırakman en güvenlisi. [Açıklama](https://support.google.com/googleplay/android-developer/answer/17262077?hl=en)
4. Kategori: **Oyun → Rol yapma**.
5. İletişim: kendi destek e-postan (zorunludur ve herkese görünür; bu iş için ayrı bir adres açabilirsin), web sitesi `https://www.draborneagle.com/DraBornSurvival/`.

## 5. Paketi yükle

1. *Test et ve yayınla → Test → Dahili test → Yeni sürüm oluştur.*
2. Play Uygulama İmzalama'yı kabul et ve Google'ın anahtar üretmesine izin ver.
3. `.aab` dosyasını yükle, sürüm notunu yapıştır, kaydet.
4. Dahili testle kendi telefonunda dene. Sonra aynı sürümü *Kapalı test*e taşı ve testçileri ekle.
5. 14 gün dolunca *Kontrol paneli*nden üretim erişimi iste.

Elindeki anahtar dosyası bu pakette yükleme anahtarıdır. Kaybetme, kimseye verme, depoya koyma.

## 6. Yayından sonra

**Oyun içeriği güncellemesi:** Play'e hiçbir şey yüklemezsin. `surum.json` içinde yalnız `version` ve `notes` değişir; başlatıcı yeni dosyaları açılışta indirir. Bilinmeyen kaynak izni istenmez.

**Zorunlu uygulama güncellemesi:** Android tarafı değiştiyse `play` ve `kabuk.play.kod` (APK ile eşit kalsın diye `code` ve `kabuk.apk.kod`) değerlerini bir artır, yeni AAB'yi yükle. Google onaylayıp yayımladıktan **sonra** depoya gönder; başlatıcı eski sürümdekileri Google Play sayfasına yönlendirir. Önce gönderirsen oyuncular henüz var olmayan bir güncellemeye yönlendirilir.

**İçerik kuralı:** Başlatıcıdan inen güncelleme oyunu tanınmaz hâle getirmemeli; mağaza açıklaması, yaş derecesi ve veri formu her zaman gerçeği anlatmalı. Reklam, satın alma ya da yeni bir veri toplama eklenirse önce bu formları değiştir.

**Şikâyetler:** `https://drabornsurvival.draborneagle.workers.dev/yonetim` adresini aç, sana gönderilen yönetim anahtarını yaz. Oyuncu şikâyetlerini orada görür; sohbeti kapatabilir, adı değiştirebilir ya da hesabı kapatabilirsin. Google, sohbeti olan oyunlarda şikâyetlere bakılmasını bekler; haftada birkaç kez göz at.

**GitHub'daki APK:** Android geliştirici doğrulaması 2027'de bütün ülkelere yayılıyor. Play Console'da *Android geliştirici doğrulaması* bölümünde `com.draborneagle.drabornsurvival` paketine GitHub sürümünün imza anahtarını da kaydet ki APK'yı doğrudan indirenler kurmaya devam edebilsin. [Açıklama](https://developer.android.com/developer-verification/guides)

```
SHA-256: CD:8D:26:DA:41:4D:97:48:15:70:A8:0D:91:8B:82:A6:AA:21:55:89:C9:39:52:F6:72:88:CB:0B:D7:9A:52:89
```
