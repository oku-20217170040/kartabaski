# Çalışma günlüğü

Bu projede çalışan her asistan ve geliştirici için ortak hafıza: **ne yapıldı, nasıl yapıldı, neden yapıldı.**

## 31 Aralık 2026: Yönetici video stüdyosuna 8 yeni trend şarkı MP3'ü eklendi (toplam 102 MP3)

**Neden:** Sahibi, `TREND_SARKILAR` listesine yeni eklenen 8 şarkının MP3 dosyalarının da ilgili yerlere yerleştirilmesini istedi.

**Ne:**
- 8 MP3 dosyası (`ez-derketim-sere-ciya`, `madimadi`, `kiskanc`, `firtinadayim`, `yorgun-yillarim`, `apt`, `luther`, `messy`; 51,1 MB) `data/ilahi-ses/<id>.mp3` altına ve Oracle sunucusuna (`~/kartabaski/data/ilahi-ses/`, toplam 102 MP3) yerleştirildi.
- `lib/video/trend-muzikler.ts` içinde her birine ölçülen `sure` değeri eklendi; böylece `TREND_TRACKS` 28 şarkıya çıktı ve bu 8 taslak da giriş (`nakarat`) saniyesinden kendi MP3'üyle açılır oldu.

**Nasıl:** `lib/video/trend-muzikler.ts`, `__tests__/lib/video-trend.test.ts`.

**Doğrulama:** `video-trend` Jest paketi ve ESLint geçti; sunucuda 102 MP3 dosyası doğrulandı.

**Açık:** Canlı panelde giriş yapılarak denenmedi.

**Yayın:** Sahibinin onayıyla `main` dalına push edildi (`8f8558d`) ve Oracle sunucusunda canlıya alındı (`~/kartabaski/data/ilahi-ses` altında 102 MP3, 731 MB). Konteyner sağlıklı; ana sayfa 200, `/admin/video` 307, `/api/admin/ilahi-ses/messy` oturumsuz 401 dönüyor; konteyner içinden 102 MP3 okunabiliyor. Geri dönüş imajı: `onceki-20261231-073547`.

## 31 Aralık 2026: Kayan arayüzden tek tuşla havuza ekleme, Paylaşım Paneli kaydırmalı onay/ret akışı, Otomatik Kur kupa baskısı ve viral motor yükseltmesi

**Neden:** Sahibi; kayan video akışından tek tuşla Paylaşım Paneli havuzuna video eklemek, Paylaşım Paneli Videolar sekmesinde kaydırmalı tek dokunuşla onay/ret akışı, Otomatik Kur içinde önce kupa üzerine baskı yazabilme ve daha yüksek izlenme/etkileşim getiren viral hook, ses efekti ve trend şablonlar istedi.

**Ne:**
- **Kayan Arayüz (`components/video/Akis.tsx`, `VideoStudyosu.tsx`, `video.css`):**
  - Alt çubuğa tek tuşla **Havuza ekle** düğmesi eklendi (videoyu tarayıcıda 1080p MP4 çizip Cloudinary'ye yükler ve doğrudan Paylaşım Paneli havuzuna `havuzKaydetAction` ile ekler; canlı yüzde ilerlemesi, iptal ve "Havuzda" işareti gösterir).
  - Alt çubuk 360px mobilde taşmayacak ve `Bunu kullan` kesilmeyecek biçimde 3 satırlı düzene alındı; masaüstünde de üst çubuktan **Akış** düğmesiyle ve klavye ok tuşlarıyla (`↑`/`↓`) açılabiliyor.
  - `lib/actions-paylasim.ts` (`havuzKaydetAction`) `slug`/`title` yedeğiyle ürün kimliğini otomatik çözer; `VideoMug` (`lib/actions-video.ts`) ürün `id` alanını taşır.
- **Paylaşım Paneli Kaydırmalı İnceleme (`components/admin/paylasim/Havuz.tsx`, `app/admin/paylasim/paylasim.css`):**
  - `Videolar` sekmesine **Akışla incele** düğmesi ve tam ekran dikey kaydırmalı Reels/TikTok tarzı inceleme akışı (`HavuzAkis`) eklendi (kart kapaklarına dokununca da o videodan açılır).
  - Tek tuşla **Reddet** (havuzdan siler), **Onayla** (ilk boş video saatine sıraya alır ve sonrakine geçer), **Geç** (sonraki video), `Tümü / Bekleyen` süzgeci, ses aç/kapat ve masaüstü klavye kısayolları (`↑`/`↓`, `Space`, `Esc`) eklendi.
- **Otomatik Kur Kupa Baskı Tasarımı (`components/video/kurgu/Merkez.tsx`, `app/tasarla/[slug]/page.tsx`, `DesignEditor.tsx`, `components/video/kurgu/Oto.tsx`, `Masa.tsx`, `kurgu.css`):**
  - `/admin/video` içindeki **Otomatik kur** düğmesi artık doğrudan klasik bardak tasarım ekranını (`/tasarla/<slug>?video=1&oto=1`) açar; kullanıcı burada istediği kupayı, şablonu, yazıyı, fotoğrafı ve iki yüz baskıyı hazırlayıp üstteki **Devam · Oto kur** düğmesine bastığında o bardak tasarımıyla doğrudan `Otomatik kur` ekranı açılır.
  - Ayrıca `Otomatik kur` paneli içinde de hızlı ön/arka yazı, 5 yazı tipi, 7 renk ve görsel basma seçeneği bulunur; mobilde `Her renge ayrı` taşması giderildi.
- **Viral Motor & Trend Kütüphanesi (`lib/video/hook.ts`, `lib/video/kurgu/oto-kurgu.ts`, `oto-yap.ts`, `lib/video/trend-muzikler.ts`):**
  - 11 yeni yüksek tutma oranlı 2026 viral kanca (merak boşluğu, itiraz/dürüstlük, etiketleme) eklendi (yılbaşı içeriği yok).
  - `Otomatik kur` tarzlarına **Viral akım** (`0.65–1.45 sn` hızlı vuruş kesimleri, döngü sonları) eklendi; sakin olmayan kurgularda açılış kancasına, orta kesime ve final ortaya çıkışına otomatik ses efekti (`vurus`, `vinn`, `pop`, `deklansor`, `pirilti`) yerleştirilir.
  - `TREND_SARKILAR` listesine 8 yeni yerli/global 2026 viral akım şarkısı eklendi (toplam 32 şarkı / 64 taslak; telifli ses dosyası barındırılmaz, söz alıntılanmaz; BPM, önerilen giriş saniyesi ve TikTok/Reels arama bağlantılarıyla).

**Nasıl:** `components/video/Akis.tsx`, `components/video/VideoStudyosu.tsx`, `components/video/video.css`, `components/admin/paylasim/Havuz.tsx`, `app/admin/paylasim/paylasim.css`, `components/video/kurgu/Merkez.tsx`, `app/tasarla/[slug]/page.tsx`, `app/tasarla/[slug]/DesignEditor.tsx`, `components/video/kurgu/Oto.tsx`, `components/video/kurgu/Masa.tsx`, `components/video/kurgu/oto-yap.ts`, `components/video/kurgu/kurgu.css`, `lib/actions-paylasim.ts`, `lib/actions-video.ts`, `app/admin/video/YeniVideo.tsx`, `lib/video/hook.ts`, `lib/video/kurgu/oto-kurgu.ts`, `lib/video/trend-muzikler.ts`.

**Doğrulama:** ESLint (0 hata), uygulama kodunda TypeScript `tsc --noEmit` (0 hata) ve Jest (112 suite / 1.528 test) geçti.

**Yayın:** Sahibinin onayıyla `main` dalına alınıp GitHub'a gönderildi (`c47123a`) ve Oracle sunucusunda Docker ile canlıya alındı (`kartabaski` sağlıklı; `/` 200, `/admin/video` ve `/admin/paylasim` oturumsuz 307, `PINTEREST_API_BASE` boş). Geri dönüş imajı: `kartabaski-kartabaski:onceki-20261231-0700`.

## 31 Aralık 2026: Pinterest Standard erişim onaylandı, üretim API'sine geçirildi ve otomasyon açıldı

**Neden:** 27 Aralık'ta Pinterest Geliştirici Desteğine gönderilen takip talebinin (`17285174`) ardından `KartaBaski Paylasim` (`1645713`) uygulaması için **Standard erişim** onaylandı; sahibi Pinterest'in sandbox'tan çıkarılıp üretimde etkinleştirilmesini istedi.

**Ne:**
- Oracle sunucusunda `~/kartabaski/.env` yedeklendi (`.env.bak-20261231`), `PINTEREST_API_BASE` (sandbox) satırı silindi ve `kartabaski` konteyneri `sudo docker compose up -d --force-recreate kartabaski` ile yeniden oluşturuldu.
- `/admin/pinterest` üzerinden **Pinterest'e yeniden bağlan** ile üretim OAuth belirteci alındı (`Bağlı (OAuth)`).
- Hızlı Paylaşım (`/admin/sosyal-medya/paylas`) üzerinden yalnız Pinterest seçilerek `Elite Kupa` için 1 üretim deneme Pini atıldı ve gerçek `pinterest.com` üzerinde herkese açık göründüğü doğrulandı.
- `/admin/sosyal-medya` üzerinde Pinterest otomasyonu açıldı (artık 6 platformun tamamı **Açık**); `/admin/paylasim` ayarlarında da Pinterest **Açık** yapıldı (panel önceden `Canlı` kipe alınmıştı, yayın kipine dokunulmadı).

**Nasıl:** SSH ile sunucu `.env` ve Docker konteyneri güncellendi; tarayıcıdan OAuth yenileme, deneme Pini ve panel ayarları yapıldı. Kod değiştirilmedi, commit/yayın yapılmadı.

**Doğrulama:**
- `sudo docker exec kartabaski printenv PINTEREST_API_BASE` boş döndü.
- Üretim deneme Pini canlıda doğrulandı: `https://www.pinterest.com/pin/231513237092946178/` (`Elite Kupa`, `Kişiye Özel Kupalar` panosu, `kartabaski.com/urun/elite-kupa` bağlantısı).
- `/admin/sosyal-medya` (6/6 Açık) ve `/admin/paylasim` ayarları (6/6 Açık) sayfa yenileme sonrası ekran görüntüsüyle doğrulandı.

**Açık kalanlar:**
- `/admin/pinterest` geçmişindeki 3–24 Aralık tarihli 23 model sandbox döneminde atıldığı için gerçek `pinterest.com` panolarında yok ama kuyruk `0` görünüyor (Paylaşım Paneli canlıda olduğu için yeni ürün karuselleri ve şablonlar artık gerçek Pinterest'e gidecek).

## 30 Aralık 2026 · Ana sayfa ve kış sayfasındaki kesme fotoğraflar 3B model görseli oldu

- **Neden:** sahibi hazır kırpılmış fotoğrafların silinmesini istedi ("ihtiyacımız yok").
- **Ne / nasıl:** `public/vitrin/b-*.webp` (10 görsel, aynı adlarla) ürünün kendi 3B modeline, aynı renkte basılarak yeniden üretildi. Baskı resimleri eski fotoğraflardan ayrıldı; üretim sayfası geçiciydi, depoda yok (eski dosyalar git geçmişinde). Kulp artık solda (tasarım ekranındaki ön yüz).
- **Doğrulama:** `/kis` ve mozaik (masaüstü ve telefon) yerelde bakıldı. Ana sayfanın tamamı yerelde açılmadı (veritabanı bilgisi yok).

## 30 Aralık 2026 · Hikâyede köşedeki örnek aynı kupanın 3B modeli; paylaşım görselleri farklı modellerde

- **Neden:** hikâyede köşedeki örnek, fotoğraftaki üründen başka bir kupanın eski fotoğrafıydı. Paylaşım görsellerinin hepsi tek modeldi (Lüks Kupa). Sahibi: bütün varyasyonlar önceden üretilip biriktirilmesin.
- **Ne / nasıl:** `hikayeOrnegi` ürünün modelini, fotoğrafın rengini ve çağrıya uyan şablonu verir; görsel `karta-baski/ornek-3b/<model>-<renk>-<şablon>`. Panel açılınca yalnız sıradaki hikâyelerde eksik olanlar tarayıcıda çizilip yüklenir (`components/mug3d/sablon-gorsel.ts`, `lib/paylasim/ornek.ts`). Hazır değilse ya da modeli tanınmayan üründe hikâye örneksiz çıkar. 87 `public/sosyal` görseli sayısı artmadan 18 modele dağıtıldı.
- **Doğrulama:** Jest 1750 geçti; test dışı tip denetimi ve lint temiz. Yerelde 87 görsel ve 6 örnek baskı gerçek motorla çizilip bakıldı. Cloudinary'ye yükleme ve birleşik hikâye görseli denenmedi (girişli panel ve canlı anahtar gerekir).
- **Açık:** 30 Aralık'ta sahibinin onayıyla yayına alınıyor. Yayından sonra panel en az üç günde bir açılmazsa yeni eklenen ürünün hikâyesi örneksiz gider. Eski `karta-baski/ornek-baski/` görselleri yayından sonra kullanılmaz; silinecek (sahibi istedi).

## 30 Aralık 2026 · Şablon görselleri 3B modelden, havuz videosu iki yüze baskı, panelde üst üste binme

- **Neden:** günlük şablon paylaşımındaki kupalar PNG fotoğraftı; havuz videosu tasarımı yalnız ön yüze basıyordu; Paylaşım Paneli'nde video kartları ve ürün seçimi üst üste biniyordu.
- **Ne / nasıl:** `tools/vitrin-uret/sayfa.tsx` sosyal görselleri `createStudio` ile üç boyutlu Lüks Kupa'da çiziyor; `public/sosyal` 87 görsel aynı listeyle yeniden üretildi. İstekte "Baskı: İki yüze (varsayılan) / Yalnız ön yüze"; seçim tarifte `tek` olarak saklanıyor. `paylasim.css`: kart sütunu daralabiliyor, telefonda iki sütun, ürün ızgarasında satırlar ezilmiyor.
- **Doğrulama:** Jest 1749 geçti, test dışı tip denetimi temiz. Yerelde sahte veriyle geçici sayfada 360px ve masaüstü yerleşimi, gerçek motorla iki ve tek yüz kareleri, 87 görselin toplu görünümü bakıldı. Girişli panelde denenmedi; canlı veritabanı okunmadı.
- **Açık:** canlıya alınmadı. Hikâye görselindeki "Örnek baskı" köşesi Cloudinary `karta-baski/ornek-baski/` kopyalarını kullanır: eski PNG görünüm, yeniden yüklenmedi. Havuzdaki eski videolar tek yüz; "Düzenle" ile açılıp güncellenirse iki yüz olur.

## 28 Aralık 2026 · Okuma sayacı canlıya alındı

- **Ne:** PR #211 birleşti, `Yayınla` başarılı (20.16-20.23 TSİ).
- **Doğrulama:** konteyner sağlıklı; ana sayfa, sepet, şablonlar, kategoriler, meta akışı 200; günlükte kota hatası yok. Birleştirmeden sonra Vercel dağıtımı açılmadı (GitHub dağıtım kaydı yok). İlk sayaç dökümü (açılıştan sonraki 10 dk, 395 okuma): ürün 115, blog 115, stok 58, paylaşım 56, sipariş talebi 8, diğerleri küçük.
- **Açık:** bu döküm yeni açılmış, önbelleği boş sunucununki; günlük hıza çevrilmez. Bir günlük `[okuma]` satırları toplanınca en büyük tüketici ele alınacak (10 dakikada ürün koleksiyonu beş kez okunmuş görünüyor).

## 28 Aralık 2026 · Silinen dosya temizliğinin sunucu kurulumu doğrulandı

- **Neden:** PR #207'nin sunucuda geçerli olması için `tools/yayin/anahtar-kur.sh` çalışmalıydı.
- **Ne:** kurulum komutu güncel `main` üzerinden çalıştırıldı (yayın anahtarı yenilendi). Yeni betik sunucuda bundan önce de kuruluymuş: 27 Aralık 20.35 UTC yayın günlüğünde silme satırı var.
- **Doğrulama (salt okunur):** sunucudaki betik depodakiyle aynı; geçmişte silinen 287 dosyadan sunucuda kalan yok; `.env`, `docker-compose.yml` ve `data/ilahi-ses` yerinde. Kurulum sırasında süren yayın başarıyla bitti, site 200.
- **Açık:** 27 Aralık 20.35 UTC yayını başarısız olmuştu; günlüğünde derleme sırasında Firestore kota hatası (`RESOURCE_EXHAUSTED`) var.

## 28 Aralık 2026 · Firestore günlük okuma kotası: sayaç ve gereksiz okumalar

- **Neden:** 27 Aralık akşamı günlük okuma kotası yine doldu (`RESOURCE_EXHAUSTED`); ilk hata 22.30'da (TSİ). Site son kopyadan açık kaldı, zamanlanmış tur adımları hata verdi.
- **Bulgu (kanıtlı):** Vercel artık siteyi sunmadığı halde her push'ta önizleme ve ana dal derlemesi yapıyordu; projede canlı veritabanı anahtarı tanımlı. 27 Aralık 11.00'den sonra depoda 20 dağıtım kaydı var, ayrıca sunucu yayınları aynı veritabanını okuyor. Paylaşım turu her seferinde sırayı iki kez okuyordu (yedekteki sayılarla bir okuma yaklaşık 75 belge). Meta ürün akışı her istekte ürünleri baştan okuyordu.
- **Bulgu (kanıtlanamayan):** kotanın ne kadarını neyin tükettiği ölçülemedi: veritabanının okuma ölçümüne sunucu anahtarının yetkisi yok. Yerel geliştirme sunucuları ve panel kullanımı da aynı veritabanını okuyor. Ziyaretçi sayfaları önbelleği kullanıyor; `force-dynamic` önbelleği kapatmıyor (Next 14.2.35 kodundan bakıldı). Gece yedeği de bütün veritabanını okur (27 Aralık'ta 765 belge) ve ayrı süreç olduğu için sayaçta görünmez.
- **Ne / nasıl:** `lib/okuma-sayaci.ts` sunucudaki okumaları koleksiyon bazında sayıp günlüğe `[okuma]` satırı yazar (500 okumada ya da 10 dakikada bir; `lib/firebase-admin.ts`). `vercel.json` Vercel'in git dağıtımlarını kapatır. `lib/paylasim/tur.ts` sıra değişmediyse yeniden okumaz. `app/meta-feed.xml` önbellekli listeyi kullanır.
- **Beklenen düşüş (tahmin, ölçülmedi):** yoğun yayın gününde Vercel derlemelerinden 6-12 bin (derleme başına 300-600 varsayımıyla), turdan günde yaklaşık 2 bin. Toplam 50 binlik kotanın tamamını açıklamıyor.
- **Doğrulama:** Jest (1749) geçti, değişen dosyalarda tip denetimi ve ESLint temiz. Sayaç gerçek kütüphaneyle ağa çıkmadan denendi. Canlı veritabanıyla derleme yapılmadı.
- **Açık:** canlıya alınmadı. Yeniden yayında sayacın son 10 dakikalık dökümü yazılmadan kaybolabilir. Vercel kapatması ana dala girince geçerli olur; eski daldan açılan push yine derlenir (tam kapatmak için Vercel'de depo bağlantısı kesilebilir). Yayından sonra `sudo docker logs kartabaski 2>&1 | grep "\[okuma\]"` ile gerçek döküm okunup kalan tüketici bulunmalı.


## 28 Aralık 2026 — Havuz istekleri ve geri dönüş canlıya alındı

**Neden:** PR #208 birleşti ama ilk yayın, Firestore günlük kotası dolu olduğu için derlemede (`/` ön hazırlığında `RESOURCE_EXHAUSTED`) durmuştu; eski sürüm çalışmaya devam etti.

**Ne / nasıl:** Kota sıfırlandıktan sonra `Yayınla` yeniden çalıştırıldı (19:30 TSİ).

**Doğrulama:** yayın başarılı, konteyner sağlıklı; ana sayfa, şablonlar, kategoriler, sepet 200; yeni konteyner günlüğünde kota hatası yok; canlıda şablon sayfasından geri dönüş aynı kaydırma konumuna (900) geldi. Bugünkü 09:00, 11:00, 14:00 ve 16:00 paylaşımları bütün hedeflerde gönderilmiş.

**Açık:** girişli panelde havuza yükleme, stüdyodan ekleme ve videoyu düzenleme denenmedi. Kota dolmasının nedeni ayrı oturumda araştırılıyor; kota doluyken yayın derlemesi de başarısız olur.

## 27 Aralık 2026 — Havuz istekleri, müzik seçimi, stüdyodan havuza ekleme, geri dönüşte aynı yer

**Neden:** Havuz yalnız hazır kurallarla dolabiliyordu; stüdyoda yapılan video havuza konamıyor, geri dönünce sayfa başa atıyordu.

**Ne:**
- "Havuzu doldur" isteği: adet, ürün, renk, konu, hava, süre, görünüm, isim, açılış cümlesi, müzik. Hepsi isteğe bağlı.
- Müzik: otomatik, tek parça, cihazdan dosya, sessiz; parça bazında otomatik seçimden çıkarma. Otomatik seçim telifli popüler şarkıları da alır (sahibinin isteği); eklerken uyarı çıkar. İlahiler yalnız elle seçilir.
- Stüdyo ve kurgu masası çıktısında "Paylaşım havuzuna ekle"; havuzdaki video "Düzenle" ile yeniden açılır (kurgu taslağı yalnız üretildiği cihazda).
- Sipariş tasarımından yapılan havuz videosu sipariş silinince silinir.
- Geri tuşu ve "geri" bağlantıları önceki konuma döner; liste süzgeci ve sayfa numarası hatırlanır; açık pencerede geri tuşu pencereyi kapatır.

**Nasıl:** `lib/paylasim/muzik.ts`, `lib/paylasim/havuz.ts` (istek), `components/admin/paylasim/Havuz*.tsx`, `components/video/HavuzaEkle.tsx`, `lib/geri.ts`, `components/ScrollHafizasi.tsx`.

**Doğrulama:** jest 118 takım / 1746 test; üretim derlemesi geçti; yerelde telefon ve masaüstü görünümü, iki deneme videosu (1080×1920, 20 sn), geri dönüş (şablonlar, ana sayfa 2. sayfa) ve pencerede geri tuşu denendi.

**Denetim:** bağımsız denetçi bulguları düzeltildi (kurgu videosunu güncelleme ve sipariş bağı, müşteri videosu dosyasının silinmesi, dini videoya satış metni, geri dönüşte kaydırma, pencerelerde geri tuşu, tükenen renk).

**Açık:** Girişli panelde denenmedi (yükleme, havuza ekleme, düzenleyip güncelleme). Canlıda Firestore günlük kotasının dolduğu görüldü (`RESOURCE_EXHAUSTED`); tüketen kaynak araştırılmadı.

## 27 Aralık 2026 · Yayında silinen dosyalar sunucudan da kalkıyor

- **Neden:** yayın paketi dosyaların üstüne açılıyordu; silinen `lib/paylasim/fiyat.ts` sunucuda kalıp ilk yayını derlemede düşürdü.
- **Ne:** `tools/sunucu/yayinla.sh` önceki yayının dosya listesini tutuyor, listede olup yeni pakette olmayanları siliyor. `.env*`, `data/`, `docker-compose.yml` ve elle konan dosyalar korunuyor. `tools/yayin/anahtar-kur.sh` ilk listeyi depo geçmişinden yazıyor.
- **Nasıl:** paket önce geçici dosyaya alınıp denetleniyor; liste sunucu klasörünün dışında (`~/kartabaski-yayin.liste`).
- **Doğrulama:** betik sunucuya dokunmadan, yerelde sahte `HOME`, sahte `sudo` ve `flock` ile denendi: silinen, adı değişen ve boşluklu / Türkçe adlı dosyalar kalktı; `.env`, `data/`, `docker-compose.yml` ve elle konan dosyalar kaldı; yarım pakette (blok sınırında kesilen dahil) hiçbir şey değişmedi. Bağımsız denetçi blok sınırı açığını buldu, düzeltildi. Sunucuda denenmedi.
- **Açık:** canlıya alınmadı. PR birleştikten sonra sunucu anahtarı olan bilgisayarda `bash tools/yayin/anahtar-kur.sh` yeniden çalıştırılmalı; yoksa sunucudaki eski betik çalışmaya devam eder. Geçmişte silinen 287 dosyanın çoğu büyük olasılıkla sunucuda duruyor (bakılmadı); ilk yayın onları kaldıracak.

## 27 Aralık 2026 · Paylaşılan videoların kalitesi

- **Neden:** sahibi stüdyo videolarının paylaşıldığında kalitesiz göründüğünü söyledi.
- **Ne:** platformlara gönderilen sürüm `q_auto:good` yerine `q_95` (`VIDEO_MAIN`, `lib/social-video-utils.ts`).
- **Nasıl bulundu:** 15 sn'lik bir videoda asıl dosya 1080×1920 7,4 Mbps, gönderilen sürüm 1,3 Mbps ölçüldü (`ffprobe`); `q_95` ile 3,1 Mbps.
- **Açık:** stüdyodan indirilen dosya zaten asıl kalitede; WhatsApp ve Instagram kendi sıkıştırmasını ayrıca uygular. Gözle karşılaştırma yapılmadı.

## 27 Aralık 2026 · Paylaşım Paneli video havuzu

- **Neden:** sahibinin isteği: kancalı, kapaklı videolar otomatik üretilsin, seçtikçe sıraya girip bütün kanallardan paylaşılsın.
- **Ne:** "Videolar" sekmesi: "Havuzu doldur" stoktaki ürünlerden 4 video üretir; "Sıraya ekle" ilk boş video saatine (19:30, Ayarlar'dan değişir) koyar. Kanallar: Instagram Reels, Facebook, Threads, Telegram, TikTok taslağı.
- **Nasıl:** `lib/paylasim/havuz.ts`, `components/admin/paylasim/{Havuz.tsx,video-uret.ts}`, koleksiyon `paylasim_havuz`, yayın Hızlı Paylaşım'ın video göndericisiyle. Tasarım günlük şablon listesinden (Dini ve mevsim dışı hariç), müzik yalnız telifsiz parçalar.
- **Doğrulama:** testler geçti; tarayıcıda iki video üretildi (1080×1920 MP4, 13 ve 16 sn) ve kareleri incelendi; sekme 375 px'de taşmıyor. Girişli panelde yükleme ve gerçek yayın denenmedi.
- **Denetim:** bağımsız denetçi buldu, düzeltildi: şaka şablonlarından ayet / hadis videosu çıkabiliyordu; tükenen renk yine yayınlanabiliyordu; gönderilemeyen video takılıyor, kısmen gönderilen durdurulamıyordu.
- **Açık:** silinen videolar Cloudinary'de kalır; video gönderen cron turu 290 sn'yi aşarsa günlükte zaman aşımı görünebilir.

## 27 Aralık 2026: "Bir kupa, bir hikâye" 1. bölümü Instagram'da yayınlandı

**Neden:** Sahibi 1. bölümü seçtiği kapak ve onayladığı açıklamayla paylaşmamızı istedi.

**Ne:** Bölüm 27 Aralık 2026 saat 20.34'te @kartabaskii hesabında Reels olarak yayınlandı: https://www.instagram.com/reel/DhdeUSatsfV/ Yorumlar için son gün 1 Ocak Cuma 20.00.

**Nasıl:** `tools/sunucu/reels-paylas.js` eklendi: videoyu kendi kapak görseliyle (`cover_url`) gönderir. Konteynerin içinde çalışır; `hazirla` hiçbir şey yayınlamaz, `yayinla` aynı açıklama yayındaysa durur. Site kodu değişmediği için canlıya yeni sürüm alınmadı. Açıklama `tools/seri/bolum-1/aciklama.txt`.

**Doğrulama:** Gönderi hesap listesinde en üstte; Instagram'ın döndürdüğü kapak görseline bakıldı.

**Açık:** Kazanan 1 Ocak 20.00'den sonra belirlenecek, 2. bölüm onunla başlayacak. Paneldeki video paylaşımı hâlâ yalnız videodan kare seçiyor. Kampanya izni konusu sahibinin mali müşavirine soracağı iştir.

## 27 Aralık 2026 · Paylaşım Paneli canlıda

- **Neden:** sahibinin isteği: canlıya alınsın.
- **Ne:** PR #202 birleştirildi, sunucuya kuruldu, panel `canli` moda alındı. Geciken 16 eski kayıt silindi. Eski ürün, hikâye ve kampanya otomasyonları sustu.
- **Nasıl:** "Yayınla" iş akışı. İlk deneme derlemede kaldı: betik dosyaları üstüne açıyor, depodan silinen `lib/paylasim/fiyat.ts` sunucuda kalmıştı. İki eski dosya sunucudan silinip yeniden yayınlandı.
- **Doğrulama:** konteyner sağlıklı, ana sayfa 200, elle tur HTTP 200, 3 günlük sıra kuruldu (28 Aralık 09:00 ilk hikâye).
- **Açık:** ilk gerçek gönderiler henüz görülmedi. Yayın betiği silinen dosyaları kaldırmıyor (bkz. `docs/YAYIN.md`).

## 27 Aralık 2026: "Bir kupa, bir hikâye" dizisinin sabit kapağı

**Neden:** Sahibi ilk bölümü paylaşmadan önce bütün bölümlerde kullanılacak, 1, 2, 3 diye sıralanan bir kapak istedi. Üç stil gösterildi; gece masasını seçti.

**Ne:** Filmin gece masası; bölüm numarası kupanın üstünde, üstte dizi adı, altta sarı soru başlığı. Yalnız numara ve başlık değişir. Eski sarı çerçeveli kapağın yerini aldı.

**Nasıl:** `tools/seri/film.py` içine `kapak` planı eklendi (`kupa(baski=…)`); `tools/seri/kapak.mjs` numarayı kupaya basar, Blender'da çizer, yazıyı koyar. `--yazi` yalnız yazıyı yeniler. Kural `kupa-dizisi` skill'inde.

**Doğrulama:** 1. bölümün kapağı tam kalite çizildi (1080 × 1920); tam boyda ve profil boyunda (3:4, 130 piksel) bakıldı, yazılar okunuyor. 2 ve 3 numaralı deneme kareleri de düşük kalitede çizildi.

**Açık:** İki haneli numara denenmedi. `publishReel` ayrı kapak görseli almıyor (yalnız videodan kare seçiyor).

## 27 Aralık 2026 · Paylaşım Paneli canlı öncesi denetim düzeltmeleri

- **Neden:** bağımsız denetim canlıya almadan önce çift yayın ve takılma riskleri buldu.
- **Ne:** yanıtsız kalan gönderim "belirsiz" sayılır, yeniden denenmez, Telegram'a bildirilir; kayıt hatası gönderiyi yinelemez; yarım kalan paylaşım sıradaki yeri tutmaz; "Devam ettir" ve tür açma geciken paylaşımları siler; saat 07:00-23:30; TikTok taslak sınırı hata sayılmaz.
- **Nasıl:** `lib/paylasim/hedef.ts`, `tur.ts`, `depo.ts`, `actions-paylasim.ts`, `zaman.ts`.
- **Doğrulama:** 1734 test geçti. Gerçek yayın henüz denenmedi.
- **Açık:** Instagram/Facebook'un hikâye görsel adresini kabul ettiği ilk canlı hikâyede görülecek. Hikâyedeki "Örnek baskı" kartı başka bir kupa modeli gösterebilir.

## 27 Aralık 2026 · Paylaşım Paneli sağlık alarmı

- **Neden:** canlıya alındıktan sonra yayın sessizce durursa kimse fark etmeyebilir.
- **Ne:** canlıdayken 26 saattir hiçbir gönderi çıkmadıysa Telegram'a uyarı (günde bir, 09:00'dan sonra). Tek tek hedef hataları zaten ayrıca bildiriliyor.
- **Nasıl:** `lib/paylasim/saglik.ts` (saf); son başarılı yayın zamanı görsel belgesinde tutulur, canlıya alınırken o ana kurulur.
- **Doğrulama:** `__tests__/lib/paylasim-saglik.test.ts`; tüm testler geçti. Gerçek Telegram mesajı denenmedi.

## 27 Aralık 2026: Paylaşım Paneli yeni ekranı ve hikâye şablonu (yayında değil)

**Neden:** Sahibi panelin telefonda ve masaüstünde kolay olmasını, karusellerde hep aynı fotoğrafların gelmemesini ve hikâyelerin düz fotoğraf değil, alıcıyı harekete geçiren oturmuş bir şablon olmasını istedi.

**Ne / nasıl (`ozellik/paylasim-tek-panel`):**
- Ekran: Takvim / Geçmiş / Ayarlar (`components/admin/paylasim/`). Karta dokununca düzenleme açılır (telefonda alttan): fotoğraf, kapak, gün ve saat, açıklama, atla, hemen paylaş. Elle seçilen saat (`elle`) günlük sayıma girmez. Önizlemede üstte "Canlıya al" durur.
- Karusel: kapak ve fotoğraf sırası her döngüde en uzun süredir kullanılmayandan başlar; aynı görüntünün iki kez yüklenmiş hali (içerik özeti) elenir. Düz beyaz eşiği 0,8'den 0,45'e indi (beyaz zeminli yakın çekim hikâyeye sızıyordu).
- Hikâye (`lib/paylasim/hikaye.ts`): "Kişiye özel kupa baskı" etiketi, çağrı cümlesi, fotoğraf kartı, cümleye uyan baskılı örnek, ad ve fiyat, site adresi. Cümle, örnek ve renk fotoğrafa göre döner. 7 örnek görsel Cloudinary'de `karta-baski/ornek-baski/` klasörüne yüklendi (kaynak `public/sosyal`).

**Doğrulama:** Ekran 375 ve 1280 genişlikte gerçek ürün verisiyle (yalnız okuyarak) açıldı, taşma yok; hikâye örnekleri Cloudinary'de üretilip bakıldı. Ekran ve ilk hikâye örnekleri Gemini (Neon) ile de denetlendi; bulguların çoğu uygulandı. Girişli panelde kaydetme düğmeleri ve gerçek yayın **test edilmedi**.

**Açık kalanlar:**
- Ürün fotoğraflarının çoğunda kupa boş; baskılı gerçek fotoğraf çekilirse hikâyeler güçlenir.
- Neon'un iki önerisi yapılmadı: paylaşım başına kanal kapatma, takvimde 3 günden ilerisi.
- Sırada: video havuzu, sağlık alarmı, canlıya alma.

## 27 Aralık 2026: Paylaşım motoru 1. aşama — stoğa dayalı sıra, güncel fiyat, TikTok hikâye taslağı (yayında değil)

**Neden:** Tek panelli sistemin ilk adımı: yalnız stoktaki ürünler, güncel fiyatla paylaşılsın.

**Ne / nasıl (`ozellik/paylasim-tek-panel` dalı):**
- `lib/paylasim/tur.ts` ürün, stok (baskı bekleyen düşülmüş) ve indirim basamağını okur; okunamazsa tur hata verir, tükenen paylaşılmaz. Fiyat onayı akışı ve `fiyat.ts` kaldırıldı.
- Günde 1 karusel: en uzun süredir paylaşılmayan ürün; tek renk ↔ farklı renkler. Günde 3 hikâye: yalnız düz beyaz olmadığı ölçülen fotoğraf. Saat değişse de günlük sayı aşılmaz.
- Tükenen rengin görseli bekleyen paylaşımdan çıkar. Eski planlayıcının bekleyen kayıtları ayıklanır; canlıya alırken saati geçmişler silinir.
- TikTok hikâyesi tek fotoğraflı taslak (`/api/tiktok/media/hikaye/<ürün>/…`, görsel sunucuda kurulur).
- Eski Facebook ve Threads özel gün kampanyaları yeni sistem canlıyken susar.

**Doğrulama:** İlgili testler (1725) ve derleme geçti. `npm run lint` bu iç içe çalışma kopyasında ayar çakışması yüzünden çalışmıyor; üst ayar kapatılarak yapılan taramada değişen dosyalarda bulgu yok (tek hata dokunulmayan bir testte). Canlı veriyle yalnız okuyan denemede 15 ürün stokta, saatler 11:00 / 09:00, 14:00, 20:00; üretilen hikâye görseli açılıp bakıldı. Bağımsız bir denetçi ajan 8 bulgu verdi, yüksek ve orta olanlar düzeltildi. Gerçek paylaşım ve TikTok'a taslak gönderimi **test edilmedi**; panel ekranı tarayıcıda açılmadı.

**Açık kalanlar:**
- TikTok'un 24 saatte 5 taslak sınırına 1 karusel + 3 hikâye + 1 video tam dayanır; elle deneme eklenirse hata alınır.
- Sayımı girilmemiş renk, sitedeki gibi stokta sayılır.
- Sırada: yeni ekran (takvim, saat düzenleme), video havuzu, sağlık alarmı, canlıya alma.

## 27 Aralık 2026: Yönetici video stüdyosuna 20 trend şarkı MP3'ü eklendi (toplam 94 MP3)

**Neden:** Sahibi, elindeki 20 trend şarkı MP3 dosyasının Trend Müzikler taslaklarına yerleştirilmesini, commit/push edilip canlıya alınmasını istedi.

**Ne:**
- 20 trend şarkı MP3'ü (125,2 MB; mükerrer `Mystical Magical (1)` atlandı) `data/ilahi-ses/<id>.mp3` altına ve Oracle sunucusuna (`~/kartabaski/data/ilahi-ses/`, toplam 94 MP3 · 680 MB) yerleştirildi.
- Mevcut 18 trend şarkısına ek olarak listedeki 2 yeni şarkı (`napiyosun-mesela` — BLOK3, `dvd` — Motive) kendi özgün taslaklarıyla `TREND_SARKILAR` listesine eklendi (toplam 26 trend şarkısı, 20'si doğrudan MP3 sesli).
- `TREND_TRACKS` yönetici video stüdyosunun `tracks` listesine bağlandı; yüklü 20 trend şarkısının taslakları (`trendPlan`) giriş saniyesinden (`nakarat`) başlayarak kendi MP3'üyle açılır ve indirilir (müşteri ekranına gitmez; `/api/admin/ilahi-ses/[id]` oturumsuz 401 döner).

**Nasıl:** `lib/video/trend-muzikler.ts` (`sure`, `TREND_TRACKS`, `napiyosun-mesela`, `dvd`, `trendPlan`), `components/video/VideoStudyosu.tsx`, `components/video/TrendMuzikler.tsx`, `__tests__/lib/video-trend.test.ts`.

**Doğrulama:** `video-trend`, `video-ilahi` ve `video-hikaye` Jest paketleri (42/42 test) ve ESLint (0 hata) geçti; sunucuda 94 MP3 dosyası doğrulandı.

**Açık:** Trend Müzikler listesinde MP3'ü olmayan 6 şarkı (`cok-guzel-guluyorsun`, `yin-yang`, `atese-dustum`, `bi-tek-ben-anlarim`, `man-i-need`, `gata-only`) sessiz taslak olarak kalır. Canlı panelde giriş yapılarak denenmedi.

**Yayın:** Sahibinin onayıyla `main` dalına push edildi (`ee10a44`) ve Oracle sunucusunda canlıya alındı (`~/kartabaski/data/ilahi-ses` altında 94 MP3, 680 MB). Konteyner sağlıklı; ana sayfa 200, `/admin/video` 307, `/api/admin/ilahi-ses/tralala` oturumsuz 401 dönüyor; konteyner içinden 94 MP3 okunabiliyor. Geri dönüş imajı: `onceki-20261227-161717`.

## 27 Aralık 2026: Tek panelli paylaşım sistemi için kararlar (plan, kod yazılmadı)

**Neden:** Sahibi stoğa dayalı, çok kanallı ve kolay yönetilen bir paylaşım sistemi istiyor.

**Kararlar:**
- Tek panel, tek takvim: Paylaşım Paneli; canlıya alınana kadar eski otomasyon çalışır.
- Günde 1 karusel (bir gün tek renk, bir gün karışık renk), 3 hikâye (düz beyaz olmayan fotoğraf, karuselden bağımsız). Stokta en az 1 olan renk girer.
- Hikâye: Instagram ve Facebook'a otomatik, TikTok'a tek fotoğraflı taslak (paylaşan kişi hikâye olarak paylaşır).
- Onay: otomatik; 3 gün önceden görülür, değiştirilebilir ya da atlanır.
- Açıklama: güncel tekli fiyat ve adet indirimi notu, fiyat üründen okunur.
- Video: panelde "Havuzu doldur" ile tarayıcıda toplu üretim (kanca, kapak, açıklama), seçilenler sıraya, varsayılan her gün 19:30, tüm platformlara.
- Saatler genel ve paylaşım bazında değiştirilebilir; arayüz sade, mobil ve masaüstünde tam kullanılır.
- İndirilen videoların kalite sorunu ayrı iş.

**Bulgu:** Stokta 15 ürün var; 12'sinin toplam 236 düz beyaz olmayan fotoğrafı var (Elite, Şeffaf Cam, Kalp Kulplu Sihirli'de yok). TikTok'un resmi arayüzünde hikâye gönderimi yok.

## 27 Aralık 2026: Yeniden açılan kanalların doğrulanması ve otomasyon planı (yalnız bakıldı)

**Neden:** Sahibi, kanallar açıldıktan sonra çok yönlü bir otomasyon planı istedi.

**Ne / nasıl:** Firestore durumu ve sunucudan bağlantı denemesi salt okunur yapıldı, paylaşım kodu incelendi. Ayar, kanal ve sunucu değiştirilmedi, paylaşım yapılmadı.

**Doğrulama:** Instagram, Facebook, Threads ve Telegram bağlantısı 200 döndü. 15:00 turunda Facebook ve Threads ikişer paylaşım yaptı; Instagram'da 14:56 gönderisi yayında, 18:15 ve 19:35 taslakları sırada. Sunucu diski %36.

**Açık kalanlar:**
- Paylaşım Paneli fiyatı ürün açıklamasındaki satırlardan alıyor; bakılan 3 üründe satır yok, kayıtlı kademeler eski. Canlıya almadan önce fiyat kaynağı ürün fiyatı + adet indirimi yapılmalı.
- Platform içi paylaşım hataları uyarı üretmiyor (`notifyCronFailures` yalnız adım hatasında çalışıyor).
- `docs/CALISMA_GUNLUGU.md` ve `docs/ADMIN_PANEL.md` git'te "birleşmemiş" (UU) durumda; çakışma işareti yok, commit öncesi çözülmeli.

## 27 Aralık 2026: Sosyal medya otomasyonları yeniden etkinleştirildi (Instagram, Facebook, Threads, Telegram, TikTok Sandbox)

**Neden:** 27 Aralık durum denetiminde altı platformun da kapalı olduğu görüldü; sahibi çalışan kanalların güvenli biçimde yeniden açılmasını, Meta/TikTok/Pinterest engel durumlarının kesinleştirilmesini ve Paylaşım Panelinin denetlenmesini istedi.

**Ne:**
- **Meta (Instagram, Facebook, Threads):** `developers.facebook.com` üzerinde KAR-TA BASKI hesabındaki kısıtlamanın kalktığı görüldü (`KartaBaski Paylasim`, uyarı yok). Sunucudan salt okunur GET testleri üçünde de 200 döndü (`graph.facebook.com` ve `graph.threads.net`). Kullanıcının onayıyla üç platformda da 1'er deneme paylaşımı (`Elite Kupa`, 367₺) yapıldı, üçü de başarıyla yayınlandı ve üçünün otomasyonu `/admin/sosyal-medya` üzerinden açıldı.
- **Telegram (`@kartabaski`):** Kullanıcının onayıyla otomasyon açıldı. Mevcut tüm modeller zaten paylaşıldığı için (`Sıradaki model: 0`, son paylaşım 24 Ara 10:00 `t.me/kartabaski/34`) elle denemede yeni gönderi çıkmadı (`0 gönderi paylaşıldı`); yeni ürün veya blog yazısı eklendiğinde otomatik paylaşım tetiklenecek.
- **TikTok (Sandbox):** Üretim uygulaması (`KartaBaski`) reddedilmiş (*"Applications intended strictly for personal, testing, or internal company use are not eligible for production approval"*). Sahibi, taslakların TikTok gelen kutusuna gitmeye devam etmesi ve elle yayınlanması için **sandbox ile devam etme** kararı verdi. `/admin/tiktok` üzerinde bağlantı testi (`Kar-Ta Baskı`) ve son 6 taslağın teslim durumu (`Teslim edildi`) doğrulandı; mevcut 23 model zaten gönderildiği için kuyruk `0`. Otomasyon `/admin/sosyal-medya` üzerinden açıldı ve TikTok `/admin/paylasim` ayarlarında açık bırakıldı.
- **Pinterest:** `KartaBaski Paylasim` (`1645713`) hâlâ **Trial** erişimde, 3 Aralık'ta gönderilen **Standard** başvurusu bekliyor (`kartabaski@gmail.com` tüm klasörlerde onay/ret e-postası yok; 1 Aralık onayı yalnız Trial içindi). Kullanıcının onayıyla Pinterest Geliştirici Desteğine (`help.pinterest.com`, API Access) 24 gündür bekleyen başvuru için takip talebi gönderildi (Talep No: `17285174`). Sunucuda `PINTEREST_API_BASE` sandbox olarak bırakıldı; otomasyon **kapalı** tutuldu.
- **Paylaşım Paneli (`/admin/paylasim`):** Ayarlarda Instagram, Facebook, Threads, Telegram ve TikTok seçili; Pinterest kapalı. Bekleyen 9 öğeden 6 karuselin tarihinin geçtiği (6–8 Ara) ve 6'sının da taslak fiyatının güncel Firestore ürün fiyatlarından eski olduğu tespit edildi; 23 ürün fiyat onayı beklediği için panel **Önizleme** kipinde bırakıldı (canlıya alınmadı).

**Nasıl:** Tarayıcıdan yönetim paneli ve geliştirici portalları denetlendi; sunucuda (`kartabaski` konteyneri) salt okunur Node betiğiyle Meta belirteçleri ve Firestore ürün fiyatları karşılaştırıldı. Kod ve sunucu `.env` dosyası değiştirilmedi, commit/yayın yapılmadı.

**Doğrulama:**
- Facebook deneme gönderisi yayınlandı: `https://www.facebook.com/1402386622968283_122119952007554931` (`27 Ara 14:39`).
- Threads deneme gönderisi yayınlandı: `https://www.threads.com/@kartabaskii/post/Dhc161QCtEQ` (`27 Ara 14:40`).
- Instagram deneme gönderisi (`Elite Kupa` karusel) panelde `"Instagram hesabında yayınlandı"` / `Yayınlandı` olarak doğrulandı (`27 Ara 14:56`).
- TikTok bağlantı testi (`Kar-Ta Baskı`, `ok: true`) ve son 6 taslağın teslim durumu doğrulandı.
- `/admin/sosyal-medya` ve `/admin/paylasim` ayarları sayfa yenileme sonrası ekran görüntüsüyle doğrulandı (Instagram, Facebook, Threads, Telegram, TikTok Açık; Pinterest Kapalı; Paylaşım Paneli Önizleme).

**Açık kalanlar:**
- Telegram ve TikTok'ta kuyruk boş olduğu için bugün yeni gönderi çıkmadı; ilk yeni ürün/blog paylaşımı `@kartabaski` kanalında ve TikTok gelen kutusunda görülerek doğrulanmalı.
- Pinterest Standard onayı gelince `.env`'den `PINTEREST_API_BASE` silinip konteyner yeniden oluşturulacak, panelden yeniden bağlanılıp onay sonrası açılacak.
- Paylaşım Paneli (`/admin/paylasim`) canlıya alınmadan önce 23 ürünün fiyatları güncellenip onaylanmalı ve 6 tarihi geçmiş karusel temizlenmeli (canlıya alınca eski ürün/hikâye otomasyonu susar).

## 27 Aralık 2026: Yönetici video stüdyosuna “Trend Müzikler” şablon seçeneği ve 24 trend şarkı kurgusu eklendi

**Neden:** Sahibi, sosyal medyada (Instagram Reels ve TikTok) en çok kullanılan güncel şarkıların bulunup yönetici panelinde “Trend Müzikler” şablon seçeneği olarak eklenmesini ve her şarkıya uygun üst düzey yaratıcı içerikler hazırlanmasını istedi.

**Ne:**
- Güncel Instagram Reels ve TikTok Türkiye/global trendlerinden 24 şarkılık veri seti oluşturuldu (15 yerli viral + 9 global viral; telifli ses dosyası barındırılmaz, şarkı sözü alıntılanmaz, yılbaşı içeriği yoktur).
- Her şarkı için BPM hızına oturan iki ayrı yaratıcı kurgu (`Viral akım` ve `Estetik lansman`), özgün kaydırma durdurucu açılış kancası (`hook`), 3 çarpıcı sahne cümlesi, özel renk/zemin/font/parçacık kombinasyonu, çekim/akım ipucu ve hazır paylaşım metni eklendi (toplam 48 hazır taslak).
- Yönetici video stüdyosunda (`/admin/video`):
  - **Taslaklar / Şablonlar** paneline kategori süzgeçli **Trend Müzikler** seçeneği eklendi.
  - **Müzik** paneline **Trend Müzikler** sekmesi eklendi (canlı 3D kupa önizlemeli iki stil seçimi, şarkı adı ve paylaşım metni kopyalama, TikTok arama bağlantısı, cihazdan ses ekleme).
  - Telefondaki kaydırılabilir **Akış** (`Akis`) ekranına **Trend Müzikler** grubu ve alt çubuktan `Viral akım` / `Estetik lansman` geçişi eklendi.
  - Video indirme / paylaşım ekranında (`Indir`) hangi şarkının hangi saniyeden ekleneceğini gösteren `TrendSarkiNotu` ve `YoneticiPaylas` için otomatik viral açıklama bağlandı.
- Yalnız yönetici oturumunda görünür; müşteri ekranında (`mod="musteri"`) gösterilmez.

**Nasıl:** `lib/video/trend-muzikler.ts`, `lib/video/model.ts` (`Plan.trend`), `lib/video/dini.ts` (`isDini` trend ayrımı), `lib/video/sablonlar.ts`, `lib/video/akis.ts`, `components/video/TrendMuzikler.tsx`, `components/video/paneller.tsx`, `components/video/VideoStudyosu.tsx`, `components/video/Akis.tsx`, `components/video/video.css`, `__tests__/lib/video-trend.test.ts`, `docs/ADMIN_PANEL.md`.

**Doğrulama:** Jest video test paketleri (12 suite / 1503 test, yeni `video-trend.test.ts` dahil) ve ESLint (0 hata) geçti; yerelde `/admin/video` içinde 24 trend şablonu ve 7 kategori süzgeci tarayıcıda doğrulandı.

**Açık:** Gerçek telefonda denenmedi.

**Yayın:** Sahibinin onayıyla `main` dalına alınıp push edildi (`c4fda95`) ve Oracle sunucusunda canlıya alındı. Konteyner sağlıklı; ana sayfa 200, `/admin/video` oturumsuz 307 dönüyor. Geri dönüş imajı: `kartabaski-kartabaski:onceki-20261227-124823`.

## 27 Aralık 2026: Kurgu masası (CapCut ve Canva benzeri video düzenleme)

**Neden:** Sahibi, stüdyonun düzenlenebilir ve kullanışlı bir video aracı olmasını istedi: CapCut'ın çizelgesi, Canva'nın kolaylığı, AutoCut gibi otomatik kurgu, seçilen kupanın bütün renklerine toplu video, kapak ve kolay müzik değiştirme.

**Ne (yalnız yönetici, `/admin/video`):**
- Başlangıç: "Otomatik kur", "Şablondan başla", "Boş video" ve yarım kalan taslaklar. Eski stüdyodan ve siparişten "Kurguda aç" / "Kurgula" ile de girilir.
- Çizelge: video, fotoğraf, 3B kupa sahnesi; bölme, kırpma, taşıma, hız, kadraj, çoğaltma, geri alma. Üstüne yazı, çıkartma, fotoğraf ve ikinci video katmanı.
- 26 geçiş, 22 efekt, filtreler ve renk ayarı (WebGL), hazır yazı stilleri, 18 ses efekti (tarayıcıda üretilir), ses kaydı, vuruş işaretleri ve "Müziğe uydur".
- Otomatik kurma: her basışta en az kullanılan hareket, zemin, geçiş, yazı ve müziği seçer; hafızası cihazdadır. Bütün renkler tek videoda ya da her renge ayrı video.
- Müzik kitaplığı: site müzikleri, yüklenenler ve sunucudaki `data/ilahi-ses` klasörü. **Klasöre konan her MP3 kod değişmeden listeye girer.** Telifli şarkıyı otomatik kurma kendiliğinden seçmez.
- Kapak: videodan kare ya da ayrı görsel, üstüne yazı; istenirse videonun ilk karesi olur, JPG iner.

**Nasıl:** saf kurallar `lib/video/kurgu/` (`proje.ts` çizelge, `oto-kurgu.ts`, `katalog.ts`, `muzik.ts`, `sesler.ts`, `cevir.ts` şablondan kurguya), ekran `components/video/kurgu/` (`Merkez.tsx`, `Masa.tsx`, `Cizelge.tsx`, `cizim.ts`, `gl.ts`, `uret.ts`, `kurgu.css`). Projeler ve eklenen dosyalar cihazın IndexedDB'sinde durur (`depo.ts`). Önizleme ile dosya aynı çizimi kullanır.

**Denemede bulunup düzeltilenler:** telefonda panel kapanınca çizelgenin başka ana kayması; otomatik videonun bazen müziksiz kalması; gece ışığında açık zemindeki kupanın gri görünmesi; fotoğraf üstünde okunmayan yazı.

**Doğrulama:** 1.714 Jest testi (45'i yeni), tip denetimi, ESLint (0 hata) ve üretim derlemesi geçti. Derlenmiş sürümde tarayıcıda 390 ve 1366 pikselde denendi (360 pikselde yalnız yerleşim): art arda 8 otomatik video 8 kez müzikli kuruldu; 15 saniyelik 1080×1920 video yaklaşık 7 saniyede üretildi (H.264 + AAC). Klasördeki 74 MP3'ün okunan süresi gerçek süreyle eşleşti.

**Açık:** Girişli panelde, gerçek telefonda ve klasördeki şarkılarla denenmedi; iki parmakla büyütme ve ses kaydı da denenmedi. İlk sürümde anahtar kare ve otomatik altyazı yok; taslaklar yalnız yapıldığı cihazda durur.

**Yayın:** Sahibinin onayıyla PR 200 `main` dalına alındı ve aynı gün Oracle sunucusunda canlıya çıktı. Konteyner sağlıklı; ana sayfa, ürün, kategori, şablon, sepet ve blog 200, `/admin/video` oturumsuz 307, `/api/admin/ilahi-ses/gulpembe` oturumsuz 401; konteynerde 74 MP3 görünüyor.

## 27 Aralık 2026: Paylaşım kanallarının durum denetimi (yalnız bakıldı)

**Neden:** Sahibi hangi kanalların çalıştığını görüp paylaşım planı yapmak istedi.

**Ne / nasıl:** Veritabanındaki otomasyon ayarları ve etkinlik günlüğü salt okunur okundu; sunucuda her kanalın bağlantısı yalnız okuma istekleriyle denendi. Hiçbir ayar değiştirilmedi.

**Bulgu:**
- Altı platformun otomasyon düğmesi de kapalı. Paylaşım Paneli önizleme kipinde, 18 öğe bekliyor.
- Instagram, Facebook, Threads: "API access blocked" (Meta kısıtlaması sürüyor). Son başarılı paylaşımlar 1 Aralık.
- Telegram: bağlantı çalışıyor, otomasyon kapalı.
- TikTok: sunucuda hâlâ sandbox anahtarı. Pinterest: hâlâ sandbox API satırı.
- Telegram, TikTok ve Pinterest için kayıtlı son başarılı paylaşım 24 Aralık 10:00.
- 26 Aralık sabahı tüm platform turları veritabanı okuma kotası yüzünden hata verdi.

**Açık:** Düğmeleri kimin ne zaman kapattığı belirlenemedi. TikTok inceleme ve Pinterest Standard sonuçları bilinmiyor. İlk 30 Pin'in yayınlandığı doğrulanmadı.

## 27 Aralık 2026: Yönetici video stüdyosuna 46 yeni hikâye şarkısı (toplam 74/76 MP3) eklendi

**Neden:** Sahibi, 262 hikâye şablonundaki şarkıların MP3 kayıtlarının da yönetici video stüdyosunda ilgili yerlere yerleştirilmesini istedi.

**Ne:**
- `lib/video/hikaye-sarkilari.json` içindeki 76 şarkının 74'ü (mevcut 28 ilahi + 46 yeni hikâye şarkısı) `data/ilahi-ses/<id>.mp3` altına yerleştirildi (yalnız 2 şarkı gönderilen listede yoktu: `selam-olsun-hamza-ya`, `kirklar-meclisi`).
- `/api/admin/ilahi-ses/[id]` uç noktası tüm `SARKILAR` kimliklerini tanıyacak şekilde genişletildi (yalnız yönetici oturumuyla erişilir, oturumsuz 401 döner; `?bas=&sure=` kesimi tüm hikâye şarkılarında da çalışır).
- Yönetici panelinde Hikâyeler sekmesinden bir hikâye seçildiğinde, ilgili şarkının MP3'ü varsa videoya otomatik eklenir (ilahiyse nakarat saniyesinden başlar); müşteri ekranında yine yalnız telifsiz fon müziği (`h.fon`) çalar.
- `.dockerignore` dosyasına `data/ilahi-ses` eklendi; sesler `docker-compose.yml` hacmiyle sunucudan bağlandığı için derleme bağlamına kopyalanmaz.

**Nasıl:** `app/api/admin/ilahi-ses/[id]/route.ts`, `lib/video/hikayeler.ts` (`HIKAYE_SURELER`, `HIKAYE_TRACKS`, `ALL_SARKI_TRACKS`, `sarkiTrackOf`), `components/video/VideoStudyosu.tsx`, `components/video/HikayePaneli.tsx`, `.dockerignore`, `__tests__/lib/video-hikaye.test.ts`.

**Doğrulama:** `video-ilahi` ve `video-hikaye` Jest paketleri (33/33 test) ve ESLint (0 hata) geçti; 74/74 MP3'ün varlığı yerelde ve sunucuda doğrulandı.

**Açık:** `selam-olsun-hamza-ya` ve `kirklar-meclisi` dosyaları henüz yok (o hikâyelerde telifsiz fon müziği çalar). Canlı panelde giriş yapılarak ve gerçek telefonda denenmedi.

**Yayın:** Sahibinin onayıyla `main` dalına alınıp push edildi (`e2ad222`) ve Oracle sunucusunda canlıya alındı (`~/kartabaski/data/ilahi-ses` altında 74 MP3, 555 MB). Konteyner sağlıklı; ana sayfa 200, `/admin/video` 307, `/api/admin/ilahi-ses/gulpembe` oturumsuz 401 dönüyor; konteyner içinden 74 MP3 okunabiliyor. Geri dönüş imajı: `onceki-20261227-091145`.

## 27 Aralık 2026: Video akışında ses görüntüyle birlikte başlıyor

**Neden:** Sahibi, yönetici stüdyosunda kaydırılan bazı videolarda sesin görüntüden çok sonra geldiğini söyledi. İlahi kaydının tamamı (3-17 MB) inip çözülmeden ses çıkmıyor, görüntü ise beklemeden başlıyordu.

**Ne / nasıl:**
- `/api/admin/ilahi-ses/[id]?bas=&sure=` yalnız videoda çalan bölümü verir; `lib/video/mp3-kes.ts` MP3'ü yeniden kodlamadan çerçeve sınırından keser, gerçek başlangıç `X-Ses-Bas` başlığındadır. Düzenlemeye geçince kaydın bütünü iner, o sırada bölüm çalar.
- Ekrandaki videonun sesi hazır olunca sıradaki iki ve önceki videonun sesi de hazırlanır (`useMusic`, `ahead`).
- Yeni kurguda görüntü ilk karede sesi bekler, ikisi aynı anda başlar (`usePlayer.restart`). Ses 6 saniyede gelmezse sessiz oynar, gelince baştan birlikte alınır.
- Tarayıcı sese dokunmadan izin vermiyorsa "Ses için dokunun" yazar; o dokunuş videoyu durdurmaz.

**Doğrulama:** Yerelde 375 pikselde: 16,8 MB'lık kayıt yerine 0,8 MB indi; hazır videoda kaydırmadan yaklaşık yarım saniye sonra ses videonun 0. saniyesinden başladı; 3 ve 9 saniyelik yapay gecikmede de 0. saniyeden birlikte başladı.

**Açık:** Girişli yönetici panelinde ve gerçek telefonda (özellikle iPhone) denenmedi.

## 27 Aralık 2026: 262 hikâye şablonu yayına alındı, dizi için ayrı skill

**Neden:** Sahibi şablonların canlıya alınmasını ve "Bir kupa, bir hikâye" dizisinin sesi ile görünüşünü sabitleyen ayrı bir skill istedi.

**Ne / nasıl:**
- PR 196 ana dala birleştirildi, Oracle sunucusuna `yayinla.sh` ile alındı; önceki imaj geri dönüş için etiketlendi.
- `kupa-dizisi` skill'i (sahibinin bilgisayarında): bölüm kalıbı, Fenrir sesi ve tarifi, görünüş, denetim. Kararlar: aynı kupa dolaşır, önce metin onaylanır, 45-50 saniye, duygu karışık. `kupa-hikayesi` skill'i yalnız şablonlara kaldı.

**Doğrulama:** Konteyner sağlıklı; ana sayfa, ürün, tasarım, sepet, şablonlar ve panel girişi 200 döndü. Canlıda 375 pikselde "Hikâyeler" sekmesi açıldı, bir hikâye oynatıldı, taşma yok; müşteri ekranında şarkı bağlantısı görünmüyor.

**Açık:** Girişli yönetici panelinde ve gerçek telefonda denenmedi; 262 hikâyenin hepsi tek tek izlenmedi. Dizi paylaşılmadı.

## 27 Aralık 2026: Hikâye şablonlarında el ve yazı düzeltildi, yayına hazırlandı

**Neden:** Sahibi 262 hikâye şablonunun canlıya alınmasını istedi. Şablonlardaki el eski tutuştaydı ve kupaya gömülüyordu; uzun kupalarda yazı kupanın üstüne biniyordu.

**Ne / nasıl:**
- `public/video-esya/el.glb`, serinin ilk bölümündeki yeni tutuşla yeniden üretildi (`tools/seri/film.py`, `el-glb`).
- Hikâyelerde kupanın ağzı yazının altında kalır: motor gerekirse kamerayı geri çeker (`components/video/motor.ts`, `ceiling`). Öteki şablonlar değişmedi.
- Ana daldaki kota düzeltmesiyle birleştirildi.

**Doğrulama:** Jest, site kodunda tip denetimi, ESLint. El 8 kupada, hikâyelerin bütün sahneleri 7 hikâyede tarayıcıda bakıldı.

**Açık:** 262 hikâyenin hepsi tek tek izlenmedi, gerçek telefonda denenmedi. Dizinin ilk bölümü paylaşılmadı.

## 26 Aralık 2026: İlk bölümün anlatımı heyecanlı sohbet diline çevrildi

**Neden:** Sahibi sesin daha düzgün, konuşma dilinde ve heyecanlı olmasını, tonlamanın güçlenmesini istedi. Metin değişebilir, sahneler yeniden çizilmeyecek dedi.

**Ne:**
- Metin arkadaşa anlatır gibi yazıldı ("Bakın, bu kupanın sahibi yok!", "Peki kendine? Hiç kalmıyor!", "Hadi, cuma akşamına kadar yorumlara yazın!").
- Ses Gemini TTS'nin hazır "Fenrir" sesi. Üç ses denendi, Neon konuşma dilinde buna 9, ötekilere 8 ve 6 verdi. Üç okumanın sahne sahne en iyisi birleştirildi.
- Düzey cümle cümle değil kayıt kayıt eşitleniyor: heyecanlı cümle yüksek, dokunaklı cümle alçak kalıyor. `metin.json` satırına `db` eklenebiliyor.
- Kapanıştaki site adresi büyütüldü.

**Nasıl:** Okumalar Google AI Studio'nun konuşma sayfasında ücretsiz üretildi; metin Google'a gider, gizli bilgi yazılmaz. Google üretilen içerik üzerinde hak istemez ([şartlar](https://ai.google.dev/gemini-api/terms)). İndirilen WAV dosyalarının başlığında bayt hızı iki kat yazılı olduğu için kesimler kayıyordu; dosyalar önce ffmpeg ile yeniden yazılır. Görüntü kareleri aynı kaldı (`kurgu.mjs --ses`).

**Doğrulama:** Video 1080 × 1920, 49,1 saniye, 28 MB, −17,4 LUFS; siyah kare ve bir saniyeden uzun sessizlik yok. On iki karede yazı ve sahne eşleşmesi gözle denetlendi. Neon ses karışımını dinledi: paylaşımı engelleyen kusur yok (konuşma dili 8, heyecan 7, tonlama 7, his 8). Ardından iki sert nefes kesildi ve bir cümle 3,5 dB yükseltildi; bu son hâl Neon'a yeniden dinletilmedi.

**Açık:** Paylaşılmadı, dal birleştirilmedi. Sesi sahibi dinleyecek.

## 26 Aralık 2026: İlk bölüme hisli erkek ses, elleri ölçen denetim

**Neden:** Sahibi sesi aşırı monoton buldu, erkek ses ve yorum için bir son gün istedi; tepsi sahnesinde elin eşyaya gömüldüğünü gösterdi. Neon son sürümde aynı kusuru kutu, bardak ve kupa tutuşlarında da buldu.

**Ne:**
- Ses: "Ahmet" yerine VoxCPM2 (Apache-2.0) ile tarif edilmiş yapay erkek anlatıcı; gerçek kişinin sesi değildir. Sabit ses örneği `tools/seri/anlatici.flac`. Son çağrıya "Cuma akşamına kadar yoruma yazın" eklendi.
- Eller: tepsi, tabak ve bardak tutuşu hesaplanıyor. Kupayı bırakan elin parmakları önce açılıyor, sonra el çekiliyor (`Kavrayan`). Bardaklarla havalanan çay tabakları kaldırıldı.
- Denetim: `DENET=1` ile Blender çizim yapmadan her karede elin eşyaya kaç birim girdiğini yazar. Önceki tutuş kupa duvarını bütün sahnelerde deliyordu, küçük karede görünmüyordu.

**Nasıl:** `tools/seri/ses-colab.py` Google Colab T4 makinesinde sahne sahne altışar okuma üretir, Whisper doğru okunanları ayırır, en hislisini Neon dinleyerek seçer; `metin.json` içindeki `al` aralıkları `ses.py` ile yerleştirilir. Tek başına okutulan çok kısa cümleler bozuk çıktığı için sahne bütün okutulur.

**Doğrulama:** El ölçümü kutu, öğrenci ve tepsi sahnelerinde temiz; tabak bırakılırken bir karede 0,013 birimlik temas kaldı. Ölçüm her kareye değil 2-5 karede bire bakar. Kareler arası sıçrama taramasında yeni işaret yok. Video 1080 × 1920, 49,2 saniye, 28 MB, siyah kare ve bir saniyeden uzun sessizlik yok, −17,6 LUFS. Neon son sürümü izledi: "paylaşımı engelleyen kusur yok", doğallık 7/10.

**Açık:** Paylaşılmadı, dal birleştirilmedi. İsteğe bağlı: "girdi" ve "boş" sözlerinin sonu, tabağın masaya ani oturması, son karedeki site adresinin küçüklüğü. Ödüllü yorum yarışması için mali müşavir ya da avukat görüşü alınmadı. Stüdyodaki el modeli (`public/video-esya/el.glb`) eski tutuşla üretilmiş, yenilenmedi.

## 26 Aralık 2026: İlk bölüm Neon'un eleştirisiyle düzeltildi

**Neden:** Sahibi, bölümü Neon'a izletip geri bildirimine göre en iyi sürümü istedi.

**Ne:** Her eleştiri önce karelerde denetlendi, haklı olanlar uygulandı:
- Açılış: ilk cümle ilk karede ekranda; kamera kupanın yazılı yüzüne daha erken varıyor.
- Altyazı zemini koyulaştı (pencere önünde sarı kelimeler zor okunuyordu).
- Çay tepsisi: karo aralarından sızan gök ışığı iki parlak çizgi yapıyordu, altlarına koyu zemin kondu.
- Son sahne: on beş saniye durağandı; "Anneye mi, öğrenciye mi, amcaya mı" sorularında tabağa, kitaplara ve çaya yakın plana geçiyor.
- Çağrı: "Kime ve neden? Yoruma yazın!" Süre 47'den 49 saniyeye çıktı.
- Uygulanmayan: elin kupaya gömüldüğü (karelerde görünmüyor) ve adresin Instagram yazılarıyla çakıştığı eleştirisi.

**Nasıl:** `film.py` (plan a, f, g), `kurgu.mjs`, `metin.json`, `planlar.txt`. Blender 25'er karelik parçalarla ve işlemcinin yarısıyla çalıştırıldı: uzun çalışmada kupa kararıyor, tam güçte bilgisayar ısınıyor.

**Doğrulama:** Kareler arası sıçrama taraması yapıldı, işaretlenen kareler tek tek bakıldı (kamera geçişleri ve hızlı eller). Bitmiş videodan iki saniyede bir kare incelendi; 1080 × 1920, 49,2 saniye, siyah kare ve uzun sessizlik yok, ses −16,8 LUFS.

**Açık:** Paylaşılmadı. Sesi kulakla sahibi dinleyecek; ikinci sürüm Neon'a yeniden izletilmedi.

## 26 Aralık 2026: 262 hikâye şablonu lansman filmi havasına çevrildi

**Neden:** Sahibi, hikâyeleri satır satır yazıyla anlatan şablonları beğenmedi; ürün lansmanı ve tanıtımı hissi istedi. Önce tek örnek yapıldı, onaylanınca hepsi aynı dile çevrildi.

**Ne:**
- Akış: karanlıktan çıkan kupa ve merak cümlesi, geniş plan, baskıya yazısız yakın çekim, ikinci cümle, kupayı alan el ve son, renk geçidi, "kime" sorusuna göre kapanış satırı, KAR-TA imzası. Beş cümleden videoda yalnız ikisi görünür (`tools/hikaye/lansman.txt`, elle seçildi).
- Fotoğraf ve masa zemini yerine koyu stüdyo ışığı; her duygunun dönüşümlü renkleri ve kamera hareketi var.
- Hüzün, hastalık, yas ve Filistin hikâyeleri (`agir`) aynı dille ama sakin: tanıtım satırı, renk geçidi ve imza yok.
- Şarkılar yeniden gözden geçirildi, 60'a yakın hikâyenin şarkısı değişti: 262 hikâye, 74 şarkı, yalnız bağlantı.
- Dar yazı tiplerinde "ç" kuyruğu alttaki harfe değiyordu; satır arası artık harfin ölçüsünden gelir (`components/video/yazi.ts`).

**Nasıl:** `hikayePlan` (`lib/video/hikayeler.ts`) planı kurar. Masalı kamera ve masa gölgesi yalnız fotoğraf zeminde çalışır (`motor.ts`).

**Doğrulama:** Jest'in tamamı (1662) geçti. Altı hikâye altı ayrı kupada dikey, biri kare boyutta tarayıcıda bakıldı; bir hikâye 1080 × 1920 sesli dışa aktarılıp kareleri incelendi. 74 YouTube bağlantısı tek tek yoklandı.

**Açık:** 262 hikâyenin hepsi tek tek izlenmedi, telefonda denenmedi. Canlıda değil: sahibi söyleyince yayınlanacak.

## 26 Aralık 2026: İlk bölüm üç boyutlu yeniden yapıldı, hikâye şablonlarına el geldi

**Neden:** Sahibi ilk bölümde kupanın takılarak döndüğünü, anlatımın tekdüze olduğunu söyledi. Olayı yazının değil görüntünün anlatmasını, kupanın olayın içinde olmasını istedi. Seri yalnız Instagram'da, haftada iki bölüm, numaralı ve sabit kapaklı olacak; en çok beğenilen yorum kazanacak, sahibine kupa gidecek.

**Ne:**
- `tools/seri/bolum-1`: altı üç boyutlu sahne (lamba altında kupa, kutu ve boş adres, sofra, gece çalışma masası, avluda çay tepsisi, seçim), 47 saniye, saniyede 30 ayrı kare. Eski çizim ve kurgu betikleri silindi.
- Anlatımda satır satır hız, perde ve durak (`ses.py`); yeni son: "En çok beğenilen yorum kazanır."
- Kapak şablonu: `kapak.mjs`, her bölümde yalnız kare, numara ve başlık değişir.
- 262 hikâye şablonunun ilk sahnesinde bir el kupayı masaya bırakır, son sahnesinde alıp kaldırır. Termosta kılıftan tutar; tabaklı fincanda el görünmez.

**Nasıl:** `tools/seri/film.py` Blender'da sahne parçalarını kurar. El, parmak boğumlarını kupaya değene kadar büküp kendisi kavrar; aynı el `public/video-esya/el.glb` olarak şablonlara verildi. Eevee motoru bu bilgisayarda bazı karelerde ışığı düşürdüğü için Cycles kullanıldı.

**Doğrulama:** Jest'in tamamı (1661), site kodunda tip denetimi ve ESLint geçti. El latte, lüks, büyük, cam, kahve, termos ve tabaklı kupada tarayıcıda bakıldı; bir hikâye 1080 × 1920 sesli dışa aktarılıp kareleri incelendi.

**Açık:** Şablonların orta sahnelerini hâlâ yazı anlatıyor; kutu, kapı, tepsi gibi olaylar sırada. 262 hikâyenin hepsi tek tek izlenmedi, telefonda denenmedi. İlk hediyeden önce kampanya izni mali müşavire ya da avukata sorulmalı. Aynı gün canlıda Firestore günlük okuma kotası doldu, bazı ürün sayfaları 404 verdi; sonradan PR 197 ile düzeltildi ve canlıya alındı (son başarılı ürün listesi sunucuda saklanır, kota dolunca o gösterilir; kotanın kendisi büyümedi). Şablonlar ve seri canlıda değil: sahibi yayını durdurdu.

## 26 Aralık 2026: 262 hikâye video şablonu oldu, "Bir kupa, bir hikâye" ilk bölümü

**Neden:** Sahibi, defterdeki hikâyelerin hepsinin gerçekçi görünen şablona dönüşmesini, her birine uygun şarkının bağlantısıyla bulunmasını ve çizim dizisinin ilk bölümünü görmek istedi. Müşteri de hikâyeyi kendi kupasıyla seçebilecek.

**Ne:**
- Video stüdyosunda "Hikâyeler" sekmesi (yönetici ve müşteri): üstte "Kime?", altında duygu süzgeci, arama ve hikâye kartları. Kupa, tasarımın kendisidir; zemin hikâyeyle değişir.
- Yönetici kartında şarkı adı, YouTube ve TikTok bağlantısı, "Paylaşım metni". Müşteri şarkıları görmez, telifsiz fon müziği alır. Hüzün ve Filistin hikâyelerinin metninde satış cümlesi yoktur.
- Liste: `docs/HIKAYE_SARKILARI.md` (262 hikâye, 76 şarkı).
- 16 yeni fotoğraf zemin: ikisi kendi üretimimiz, 14'ü CC0 (Wikimedia Commons).
- `tools/seri/`: çizim dizisi için ses, kupa, çizim ve kurgu betikleri; `bolum-1` 42 saniye.

**Nasıl:** Metin tek yerde, defterde durur; `tools/hikaye/cevir.mjs` defteri, `esles.txt` ve `sarkilar.json` ile birleştirip `lib/video/hikayeler.json` ve şarkı listesini yazar. Plan `lib/video/hikayeler.ts` içinde kurulur. Kupa havada durmasın diye `tools/hikaye/zemin.py` her mekânı hafif bulanıklaştırıp önüne ahşap masa koyar; motor hikâyede kamerayı masayı gören açıda tutar ve masaya temas gölgesi çizer.

**Doğrulama:** Jest'in tamamı, tip denetimi ve ESLint geçti. Hikâyeler masaüstünde yönetici, 360 pikselde müşteri olarak açılıp bakıldı; taşma yok. Bir hikâye tarayıcıda gerçekten dışa aktarıldı (1080 × 1920, 18,7 sn, sesli) ve kareleri incelendi. 76 YouTube bağlantısının başlığı tek tek karşılaştırıldı.

**Açık:** 262 hikâyenin hepsi tek tek izlenmedi. TikTok bağlantıları arama açar. Gerçek telefonda ve girişli canlı panelde denenmedi. Seri seslendirmesinde yalnız metin Microsoft'un ses hizmetine gider. Henüz canlıda değil.

## 26 Aralık 2026: Dini videolar için 183 hikâye, kısa sözler ve TikTok araştırması

**Neden:** Sahibi, dini video şablonlarının yalnız hareket eden kupa olmamasını, izleyiciyi tutan bir olay anlatmasını istedi. Yelpaze geniş olacak: hüzün, sevinç, tebessüm, tevhid ve dava, Filistin, okumak ve ilim. Neyin tuttuğuna TikTok ve Instagram'dan bakılacak.

**Ne:**
- `docs/DINI_HIKAYELER.md`: 183 kısa hikâye, duyguya ve 17 konuya göre dizinli. Her birinde duygu, kupadaki yazı, eşleşen ilahi ya da fon müziği, merak bırakan açılış, beş sahne ve son var.
- `docs/DINI_ARASTIRMA.md`: tutan ve tutmayan kalıplar, süreler, stüdyo listesinde olmayan 13 ilahi, fon müzikleri, kıraat önerileri.
- `docs/DINI_SOZLER.md`: 88 kısa söz ve öğüt.

**Nasıl:** TikTok'un herkese açık on etiket sayfasında görünen videoların izlenme, paylaşma, kaydetme ve süreleri okundu. Metinler kendi kurgumuzdur (67 bilinen bir kıssanın uyarlaması); hadis ve şarkı sözü yoktur, ayete değinen 130, 151 ve 153'te kaynak yazar. Filistin bölümünde acı gösterilmez, altına satış cümlesi konmaz.

**Doğrulama:** Betikle bakıldı: numaralar sıralı, açılışlar 70, sahneler 80 karakteri geçmiyor, açılışlar tekrar etmiyor, ilahi adları listelerle aynı.

**Açık:** Hiçbiri henüz şablona çevrilmedi; stüdyo kodu değişmedi. TikTok sayfaları rastgele örnek değildir, Instagram'da yalnız bir sayfaya bakıldı. Yeni ilahilerin tempo ve nakaratı ölçülmedi. Dükkân, gar, hastane koridoru, sahil, sınıf ve kütüphane zemini gerekiyor.

## 26 Aralık 2026: Veritabanı kotası dolunca ürün sayfaları kapanmıyor

**Neden:** 26 Aralık gecesi Firestore'un günlük okuma kotası doldu. Okuma hatası "böyle ürün yok" sayıldığı ve bu cevap bir saat önbellekte kaldığı için birçok ürün sayfası 404 verdi; kota yenilendikten sonra da bir süre kapalı kaldı.

**Ne / nasıl:**
- `lib/products-cache.ts`: sayfaların ortak önbellekli okuması. Saklanan işlev hatada boş cevap döndürmez, hata verir; böylece kesinti önbelleğe yazılmaz.
- `lib/son-urunler.ts`: her başarılı okumada ürün listesinin kopyası diske yazılır. Veritabanı cevap vermezse sayfalar bu kopyadan açılır. Kopya `son-urunler` Docker birimindedir, yeni yayında silinmez; ilk kopya derlemeden gelir.
- 404 artık yalnız gerçekten olmayan ürün içindir. Kopya da yoksa geçici hata verilir.
- Kota doluyken yapılan derleme boş mağazayla tamamlanmaz, durur; eski sürüm yayında kalır.

**Doğrulama:** `__tests__/lib/urun-kopya.test.ts` kota hatasını taklit eder; Jest, tip denetimi ve ESLint çalıştırıldı.

**Açık:** Kotanın kendisi büyümedi. Kota doluyken sipariş, panel ve yorumlar yine çalışmaz; kalıcı çözüm Firebase'in ücretli planıdır (sahibinin kararı). Gece yedeği ve sık yayın okumaları artırır.

## 26 Aralık 2026: Yönetici video stüdyosuna 28 ilahi MP3 sesi eklendi

**Neden:** Sahibi, elindeki 28 ilahi ses/video kaydının yönetici panelindeki video stüdyosunda ilgili ilahi taslaklarına yerleştirilmesini istedi (MP3 olanlar olduğu gibi, olmayanlar MP3'e dönüştürülerek).

**Ne:**
- 28 ilahinin ses dosyası `data/ilahi-ses/<id>.mp3` altına yerleştirildi (13 MP3 doğrudan kopyalandı, 15 M4A/MP4 dosyası `ffmpeg` ile MP3'e dönüştürüldü; toplam 246,5 MB).
- Sesler `public/` yerine `data/ilahi-ses/` klasöründe tutulur ve yalnız yönetici oturumuyla (`getAdminSession()`) erişilen `GET /api/admin/ilahi-ses/[id]` üzerinden sunulur; müşteriler ve giriş yapmamış ziyaretçiler erişemez.
- Her ilahi taslağı (`ilahiPlan`) artık kendi MP3 sesine (`ilahi-ses-<id>`) ve nakarat saniyesine (`start: s.nakarat`) bağlı açılır; önizleme ve indirilen MP4 bu sesle çıkar.
- `Dockerfile` ve `docker-compose.yml` güncellendi: `data/ilahi-ses/` `.gitignore`'a alındı, depoya girmeden sunucuda `./data/ilahi-ses:/app/data/ilahi-ses:ro` hacmiyle konteynere bağlanır.

**Nasıl:** `lib/video/ilahiler.ts` (`sure`, `ilahiTrackId`, `ilahiAudioUrl`, `ILAHI_TRACKS`, `ilahiPlan`), `lib/video/muzikler.ts` (`'ilahi'` türü), `app/api/admin/ilahi-ses/[id]/route.ts`, `components/video/VideoStudyosu.tsx`, `components/video/paneller.tsx`, `components/video/Ilahiler.tsx`, `.gitignore`, `Dockerfile`, `docker-compose.yml`, `__tests__/lib/video-ilahi.test.ts`.

**Doğrulama:** Jest (106 paket / 1158 test) ve değişen dosyalarda ESLint geçti; 28/28 MP3 dosyasının varlığı ve `nakarat < sure` koşulu testle doğrulandı.

**Açık:** Canlı panelde giriş yapılarak ve gerçek telefonda çalma/indirme henüz denenmedi.

**Yayın:** Sahibinin onayıyla `main` dalına birleştirildi ve Oracle sunucusunda elle derlenip canlıya alındı (`~/kartabaski/data/ilahi-ses` altında 28 MP3, 247 MB). Konteyner sağlıklı; ana sayfa 200, `/admin/video` 307, `/api/admin/ilahi-ses/kabede-hacilar` oturumsuz 401 veriyor; konteyner içinden 28 MP3 okunabiliyor. Geri dönüş imajı: `onceki-20261226-025449`.

## 26 Aralık 2026: İlahilere nakarat dakikası

**Neden:** Sahibi, elindeki 28 ilahi kaydının panele konmasını ve nakaratlara dikkat edilmesini istedi.

**Ne:**
- Her ilahide nakaratın dakikası var: listede, kaydırmalı akışta ve video indirilince çıkan notta yazar. Şarkı uygulamada oradan başlatılır.
- Dört şarkının hızı düzeltildi (Hasbi Rabbi 102, Koy Bizi de Cennetine 106, Al Eline Kalemi 115, Düğünü Var 100); taslakları yeni hıza göre kurulur. Artık bütün hızlar ölçümdür, tahmini hız kalmadı.
- **Ses dosyaları siteye konmadı:** kayıtlar telifli şarkıların izinsiz kopyalarıdır. Yalnız ölçülen sayılar kullanıldı.

**Nasıl:** Ölçüm bilgisayarda yapıldı: en çok tekrar eden ve sesi en dolu bölüm aday seçildi, sonra yerel konuşma tanımayla şarkının adının geçtiği an arandı. 21 şarkı böyle doğrulandı; 7'si yalnız ölçüme dayanır ve panelde "tahminen" yazar (`nakarat`, `tahmini`, `lib/video/ilahiler.ts`).

**Doğrulama:** 1651 Jest testi ve ESLint geçti; tür denetiminde uygulama kodunda hata yok. Yerelde 360 px'te akış, müzik paneli ve indirme notu görüldü, 720×1280 video üretildi.

**Açık:** Nakaratlar kulakla dinlenmedi; uygulamadaki kayıt başka sürümse birkaç saniye kayabilir. Giriş yapılmış canlı panelde ve gerçek telefonda denenmedi.

**Yayın:** Sahibinin onayıyla PR 194 aynı gece "Yayınla" akışıyla canlıya alındı. Başlıca sayfalar 200, panel girişsiz açılmıyor; 360 px'te müşteri video stüdyosu çalışıyor, ilahiler orada görünmüyor, konsol hatası yok. Geri dönüş imajı: `onceki-20261225-225616`.

## 25 Aralık 2026: İlahi taslakları ve kaydırmalı stüdyo yayına alındı

**Ne / nasıl:** Sahibinin onayıyla PR 192 ana sürüme girdi, GitHub'daki "Yayınla" akışıyla sunucuya alındı. Aşağıdaki kayıt artık canlıdadır. Geri dönüş imajı: `onceki-20261225-191634`.

**Doğrulama (canlı):** Başlıca sayfalar ve yeni zemin dosyası 200; `/admin/video` girişe yönlendiriyor, `/api/video-ses` oturumsuz 401 veriyor. 360 px'te tasarım ekranı ve müşteri video stüdyosu açılıyor; ilahiler ve taslak akışı müşteride görünmüyor, taşma ve konsol hatası yok.

**Açık:** Kaydırmalı ekran ve ilahi listesi giriş yapılmış canlı panelde ve gerçek telefonda denenmedi.

## 25 Aralık 2026: İlahiye göre video taslakları, telefonda kaydırmalı stüdyo

**Neden:** Sahibi çok kullanılan ilahi listesinin müzik panelinde, yalnız yöneticiye açık durmasını ve her şarkıya hızına uygun taslak istedi. Video stüdyosunun özellikle telefonda daha açık ve sade olmasını istedi.

**Ne:**
- **İlahiler:** Müzik panelinde 28 şarkı; her birinin "Sakin" ve "Ritimli" taslağı var (56 video). Sahneler şarkının ölçü başlarında değişir, zemin ve yazılar şarkının konusuna göre.
- **Ses dosyası yok:** kayıtlar telifli olduğu için indirilmedi ve siteye konmadı. Video sessiz çıkar; ekran şarkının adını kopyalatır ve TikTok'ta aratır. Sahibinin elindeki kayıt da eklenebilir.
- **Telefon:** stüdyo, kaydırılan tam ekran taslak akışıyla açılır; ekrandaki taslak kupadaki tasarımla canlı oynar, "Bunu kullan" düzenlemeye geçirir. Düzenlemede dört araç ve "Daha fazla" var. "Taslaklar" düğmesi düzenlenen videoyu kaybetmeden akışa döner.
- **Zeminler:** Kâbe, Yeşil Kubbe, kuşlar ve bahçe ışıkları çizimle; çöl yolu fotoğrafı yapay zekâ ile üretildi.

**Nasıl:** Şarkı hızları ölçüldü; ölçülemeyen "Al Eline Kalemi" ve "Düğünü Var" için tahmini hız kullanıldı (`bpm` alanı boş). Plana isteğe bağlı `tempo` eklendi (`lib/video/ilahiler.ts`, `akis.ts`, `components/video/Akis.tsx`, `Ilahiler.tsx`). Yazılar kendi cümlelerimizdir, şarkı sözü kullanılmadı.

**Doğrulama:** 1650 Jest testi, tür denetimi, ESLint ve üretim derlemesi geçti. Yerelde tarayıcıda 360, 390 ve 1366 px: akış, düzenleme, müzik paneli ve indirme denendi; 56 taslağın şarkının kendi havasındaki 28'ine kare kare bakıldı; 18 saniyelik MP4 üretildi. Müşteri ekranı değişmedi. Bağımsız incelemenin on bulgusu düzeltildi: telefon yan çevrilince kurgunun kaybolması, kare boyutun ezilmesi, ilahiden sonra kapanış imzasının düşmesi, Kâbe önünde dans hareketi, kapının yeri.

**Açık:** Giriş yapılmış panelde ve gerçek telefonda denenmedi. Yayın kaydı yukarıda.

## 25 Aralık 2026: Yayında paket indirme dayanıklı

**Neden:** Docker derleme önbelleği temizlendikten sonraki iki yayın, sunucu paketleri baştan indirirken `ECONNRESET` ile durdu. Canlı site eski sürümde kesintisiz çalıştı.

**Ne:** `Dockerfile` içindeki `npm ci` adımı aynı anda en çok dört indirme yapar, inenleri derleme önbelleğinde saklar ve kesilirse en çok dört kez kaldığı yerden dener.

**Doğrulama:** Yalnız bu adım sunucuda, canlıya dokunmadan derlendi: 51 saniyede geçti.

**Açık:** Önbellek yeniden silinirse ilk yayın yine uzun sürer.

## 25 Aralık 2026: Dini şablonlar baştan, masaüstünde 3B, sade ekranlar, sunucu temizliği

**Neden:** Sahibi dini şablonları beğenmedi; kitleye uyan açılış cümleleri, günlük hayattan paylaşımlar ve tutulan müzikler istedi. Masaüstünde kupayı üç boyutlu göremiyordu. Ekranların mobilde ve masaüstünde daha açık olmasını, sunucuda canlı site ve Demo 3 dışındaki sürümlerin silinmesini istedi.

**Ne:**
- **Dini içerik:** "Hayattan" başlığıyla 57 yeni sahne (iftar sofrası, sahur, bayram, Cuma, anne baba); ayet ve hadislerin 138 açılış cümlesi yeniden yazıldı. 33 görünümün 21'i fotoğraf zeminli. Hayattan sahneler beyaz kutulu yazıyla gelir, ayetlerle karışmaz.
- **Dini sekmesi:** metin listesi yerine resimli akış; her kare hazır videodur. Sekiz fotoğraflı başlık, gün ve konular tek düğmenin altında. Telefonda Dini alt menüye alındı.
- **Ses:** gerçek duduk kaydından üç ses (yalın, yağmurlu, su sesli; Freesound, CC0). Çok tutulan ilahiler telifli olduğu için siteye yüklenmedi; adları Müzik panelinde, paylaşırken uygulamadan eklenir.
- **Masaüstünde 3B:** tarayıcının grafik hızlandırması kapalıysa site düz fotoğrafa düşüyordu. Artık aynı kupa işlemciyle çizilir (`components/mug3d/yazilim.ts`) ve hızlandırmanın nasıl açılacağı gösterilir.
- **Ekranlar:** tasarımda iki net alan ("Kupada görünümü", "Baskı alanı"), adı yazan düğmeler, boş tasarımda başlangıç düğmeleri, az sayıda şablon başlığı ve "Bütün başlıklar". Video stüdyosunda zaman çizelgesi sahnenin yazısını gösterir.
- **Sunucu:** Demo 1 ve Demo 2 kapsayıcıları ve imajları, 36 eski geri dönüş imajı ve Docker derleme önbelleği silindi; disk %87'den %27'ye indi. Kaynak klasörleri ve veritabanı yedekleri duruyor.

**Nasıl:** Açılış kalıpları için çok izlenen paylaşımların incelemeleri ve Ramazan paylaşımları okundu. Zemin fotoğrafları yapay zekâ ile üretildi; insan, yazı ve logo yok. Kiliseye benzeyen cami içi görseli kullanılmadı. Önce ney ve ud sesleri programla üretildi, yapay durduğu için bırakıldı.

**Doğrulama:** 1627 Jest testi, tür denetimi, ESLint (0 hata) ve üretim derlemesi geçti. Yerelde tarayıcıda, geniş ekran ve 360 px: bütün görünümler görüldü, taşma yok. WebGL kapatılarak tasarım ekranı ve video stüdyosu denendi; 1080×1920 MP4 üretilip karelerine bakıldı. Bağımsız inceleme yapıldı: iddialı 18 açılış yazısı yumuşatıldı, zemin fotoğrafı inmeden video üretilmesi ve hızlandırmasız kare videonun bulanıklığı düzeltildi.

**Açık:** Giriş yapılmış panelde ve gerçek telefonda denenmedi. Hızlandırma kapalıyken 13 saniyelik 1080p video yaklaşık iki dakikada çıkar.

## 25 Aralık 2026: Dini video içeriği ve yeni kupa modelleri yayına alındı

**Ne / nasıl:** Sahibinin onayıyla PR 188 ana sürüme girdi, GitHub'daki "Yayınla" akışıyla sunucuya alındı. Aşağıdaki kayıt artık canlıdadır. Geri dönüş imajı: `onceki-20261225-141957`.

**Doğrulama (canlı, 360 px):** Başlıca sayfalar, iki yeni GLB ve beş ses dosyası 200; `/admin/video` girişe yönlendiriyor, `/api/video-ses` oturumsuz 401 veriyor. Tükenen 8 kupa listenin sonunda, cam ve kalp kulplu büyük kupa tasarım ekranında 3B görünüyor; taşma, konsol ya da sunucu günlüğü hatası yok.

**Açık:** Giriş yapılmış panelde Dini sekmesi, kaydetme, Hızlı Paylaşım'a gönderme ve bağlantıyla müzik canlıda denenmedi. Sunucu diski %87.

## 25 Aralık 2026: Dini video içeriği, cam ve kalp kulplu büyük kupa modelleri, tükenenler sonda

**Neden:** Sahibi video stüdyosunda geniş bir dini içerik tabanı, KB-22 ve KB-23 için ayrıntılı 3B model, tükenen kupaların listede sona alınması, otomasyonların denetimi ve internetten kolay müzik ekleme istedi.

**Ne:**
- **Dini içerik** (`/admin/video` stüdyosunda "Dini" sekmesi): 25 konuda 218 söz (ayet, hadis, dua, zikir, esmâ, mesaj), 28 görünüm, 2027 mübarek gün takvimi, arama, "Kime, ne için?" seçimi, kopyalanabilen paylaşım metni. Oto video dini tasarımı tanır. Yeni zeminler: girih, hilal, cami, kandil, kemer, çini, nur. Beş ses: yağmur ve dere (Wikimedia Commons, CC0), kuş, gece esintisi ve bendir (kendi üretimimiz).
- **Kupalar:** Şeffaf Cam Kupa (`cam`, gerçek saydam gövde) ve Kalp Kulplu Büyük Kupa (`kalpbuyuk`); kulplar fotoğraftan izlenip Blender'da kuruldu. Tasarım ekranı, ana sayfa hero'ları, video stüdyosu ve sipariş ayrıntısı kullanır.
- **Stok sırası:** `soldOutLast`: ana sayfa, hero'lar, tasarımdaki kupa seçimi, benzer ürünler, kurumsal ve hediyelik sayfaları. "Boy" hero'su boy sırasını korur.
- **Bağlantıyla müzik:** Mixkit ve Pixabay düğmeleri, bağlantı kutusu (ses dosyası, Drive, Dropbox, Commons). Sunucu yalnız izinli sitelere gider. YouTube ve indirme siteleri bilerek kapalıdır (telif ve zararlı reklam).

**Nasıl:** Arapça metinler mushaf metninden programla kesildi; 119 ayet kesiti yeniden karşılaştırıldı ve özetle kilitlendi. Hadisler derlemelerdeki numaralarıyla karşılaştırıldı.

**Bağımsız inceleme (düzeltilenler):** ayet, hadis, hastalık ve taziye metinlerinin altındaki satış çağrısı kaldırıldı; iki kudsî hadis böyle adlandırıldı; Asr 3 ve iftar duasının anlatımı düzeltildi; on ayetin Arapçası Türkçesi kadar uzatıldı; "Sesten video" dini kurguyu bozmaz; oto mod kişi adı olan Ramazan ve Cuma'yı dini saymaz; kaydedilen dini şablon dini kalır; geçersiz bir gün etiketi düzeltildi ve teste bağlandı.

**Otomasyon denetimi (yalnız bakıldı):** zamanlayıcı ve gece yedeği düzenli. Instagram, Facebook ve Threads otomasyonu Meta geliştirici hesabındaki kısıtlama nedeniyle 2 Aralık'tan beri kapalı. Telegram, Pinterest ve TikTok çalışıyor. Blog planı 27 Aralık'tan sonra seyrekleşiyor. Paylaşım sistemi önizleme kipinde. Sunucu diski %86.

**Doğrulama:** 1558 Jest testi, tür denetimi, ESLint (0 hata) ve üretim derlemesi geçti. Yerelde tarayıcıda: 28 görünüm tek tek görüldü; dikey, kare ve yatay boyut; 720×1280 MP4 üretildi ve kareleri incelendi; 360 px'te taşma yok; tükenen 8 kupa listenin sonunda; bağlantıyla Mixkit, Pixabay ve Commons dosyası alındı (giriş denetimi çıkarılmış geçici kopyayla), oturumsuz istek reddedildi. Yedekte bu iki kupadan eski sipariş yok, baskı alanı değişikliği kimseyi etkilemez.

**Açık:** Canlı panelde (giriş yapılmış) kaydetme, Hızlı Paylaşım'a gönderme ve bağlantıyla müzik denenmedi. Gerçek telefonda denenmedi. 2028 dini takvimi yayımlanınca eklenecek. Cam kupada tasarımın beyaz yerleri opak beyaz görünür. Sunucu diskinin temizliği ve Meta kısıtlaması sahibini bekliyor.

## 23 Aralık 2026: Sesten video ve telefon paneli yayına alındı

**Ne / nasıl:** Sahibinin onayıyla PR 186 ana sürüme girdi, GitHub'daki "Yayınla" akışıyla sunucuya alındı. Aşağıdaki iki kayıt artık canlıdadır. Geri dönüş imajı: `onceki-20261223-024449`.

**Doğrulama (canlı, 360 px):** Başlıca sayfalar 200, `/admin/video` girişe yönlendiriyor; mikrofon izni ve gizlilik metni yeni. Tasarımdan video stüdyosu açıldı, eklenen müzik ve tek alkıştan ayrı videolar türedi, 1080×1920 MP4 üretildi; taşma ve konsol hatası yok.

**Açık:** Canlı panelde kaydetme ve "Hızlı Paylaşım'a gönder", gerçek telefon ve gerçek mikrofon denenmedi.

## 23 Aralık 2026: Videoda kupa sesi oynuyor, her sesten video türüyor

**Neden:** Sahibi kupanın eklenen müzikle "bir orkestranın parçaları gibi" birebir uyumunu, herhangi bir sesten kendiliğinden video türetilmesini, daha çok şablon ve biten videonun Hızlı Paylaşım'a tek adımda gitmesini istedi.

**Ne:**
- Ses çözümlemesi (`lib/video/ritim.ts`) tempo ızgarası yerine gerçek davul, ezgi ve zil vuruşlarını, beş ses bandını, sessizliği ve patlamayı bulur; sesi ayırır: müzik, serbest ezgi, konuşma, süren ses, kısa ses.
- Orkestra katmanı (`lib/video/orkestra.ts`): her harekette kupa davulda ezilip yaylanır, ezgide yana yatar; kamera ve ışık eşlik eder; ses susunca hareket yavaşlar (`flow`).
- Yeni hareketler: davul, orkestra, sütun, plak, konuşan, yankı. Zeminler: ses, iz, sok, pist, tablo. Parçacıklar: nota, kıvılcım. Yazı canlandırması: ses.
- Sesten video (`ritim-kurgu.ts`): sahne, renk, zemin, açılış sözü ve süre sesten türer. Tohum sesin parmak izidir: aynı ses hep aynı ilk videoyu verir, "Aynı sesten yenisini türet" yenisini. Kullanıcının kendi açılış sözü korunur.
- Mikrofonla kayıt (`SesKaydi.tsx`, en çok 28 sn; cihazdan çıkmaz). `next.config.js` mikrofona kendi alan adımızda izin verir; gizlilik sayfası güncellendi. Müzik panelinde "Kupanın duyduğu" vuruş çizelgesi.
- 16 yeni şablon, "Sesle oynayan" süzgeci (toplam 55).
- Panelde biten videoda "Hızlı Paylaşım'a gönder": kaydeder ve videoyu o sayfada hazır açar. Hesap seçimi ve yayın onayı orada kalır; müşteri tasarımında önce izin sorulur.

**Bağımsız inceleme (9 bulgu, düzeltildi):** izin beklerken çift dokunuşta mikrofonun açık kalması; pistin saniyede üçten çok parlayabilmesi (`bigHits`); sık ezgide kupanın sıçraması; yazının ses çubuklarına değmesi; geri alınca önceki sesin dönmemesi (dosya kimlikleri artık ayrı: `dosya-1`, `dosya-2`); kayıt sırasında değişen ayarın yok sayılması; önceki denemenin sonrakine sızması; tabloda ilk lekelerin silinmesi; panelden çıkınca kaydın kaybolması. Denemede ayrıca ikinci dosya eklenince ilk sesin kullanılması bulundu ve düzeltildi.

**Doğrulama:** 1245 Jest testi (vuruş hizası, ses türleri, belirlenimcilik, sıçrama ve parlama sınırı dahil), tür denetimi, ESLint, derleme. Üretim derlemesinde tarayıcıda: davul, konuşma, alkış, yağmur ve sessiz dosya eklendi; ilk dördünden ayrı videolar (14, 16, 8, 15 sn) türedi, sessiz dosya uyarı verdi. Kareler tek tek bakıldı: kupa davulun çözümlenen anında (3,31 / 3,61 / 4,81. sn) yere iniyor. 16 yeni şablonun hepsi görüldü; 360 px'te müzik paneli taşmıyor; 1080×1920 MP4 üretildi, ses ve görüntü aynı uzunlukta.

**Açık:** Gerçek telefonda ve gerçek mikrofonla denenmedi (kayıt, tarayıcıda taklit mikrofonla denendi). "Hızlı Paylaşım'a gönder" gerçek yüklemeyle denenmedi (canlı veritabanına deneme kaydı yazmamak için; akış birim testli).

## 23 Aralık 2026: Video stüdyosu paneli telefonda yeniden düzenlendi

**Neden:** Sahibi panelin telefonda kullanışsız, müşteri ekranının ise çok kullanışlı olduğunu söyledi. Panel uzun bir formdu: düzenlerken kupa görünmüyor, şablon kutusu sayfa içinde ayrıca kayıyordu.

**Ne (sayfa ≤860 px, stüdyo <900 px; masaüstü yerleşimi aynı):**
- `/admin/video`: "Yeni video" / "Kayıtlı videolar" sekmesi, üstte "Kendiniz tasarlayın", altta iki sütun müşteri tasarımları.
- "Kendiniz tasarlayın" müşterinin tasarım ekranını açar (`/tasarla/[slug]?video=1`): aynı araçlar, sepet yerine "Videoyu yap", geri düğmesi panele döner. Adres parametresi yalnız sunucuda doğrulanan yönetici oturumunda geçerlidir.
- Müşteri tasarımına dokununca tam ekran kupa: altta renk ve kupa çeşidi, üstte "Videoyu yap" (oto video).
- Stüdyoda alt çubukta Şablonlar, Müzik, Yazı, Hook ve "Daha fazla" (Sahneler, Zemin, Efekt, Kupa, Boyut). Zaman çizelgesi yalnız Sahneler'de ve panel kapalıyken görünür; önizleme büyüdü.
- Müzik (panel ve müşteri, her ekranda): sahibinin isteğiyle YouTube anlatımı kalktı. "Müzik ekle" (yalnız ses türü istenir, telefon kendi müzik / dosya seçicisini açar) ve "Videodan ses al"; müziği olmayana Mixkit bağlantısı (üyelik istemez; lisansı sosyal medya videosu ve reklama izin verir, TV, oyun ve müziği tek başına dağıtmaya vermez).

**Nasıl:** `YeniVideo.tsx` (`TamEkran`), `VideoStudyosu.tsx` (`MAIN`, `compact`), `DesignEditor.tsx` (`forVideo`; taslağı `video:` önekiyle ayrı saklanır).

**Bağımsız inceleme (5 bulgu, düzeltildi):** telefon yan çevrilince stüdyo baştan kuruluyordu; masaüstündeki tasarım ekranı bağlantısı paneldeki tasarımı kaybettiriyordu (yine yeni sekmede); kısa telefonda müşteri paneli büyümüştü; 3B açılamazsa düğme sessiz kalıyordu; video taslağı sipariş taslağının üzerine yazılıyordu.

**Doğrulama:** 1200 Jest testi, ESLint, derleme. Tarayıcıda 360×720: siparişten ve kendi tasarımından (iki yüz) videoya kadar, bütün araç panelleri taşmasız; 1280×800'de sayfa ve stüdyo eskisi gibi. Üretim derlemesinde: deneme ses dosyası eklenince ritmi okunup video ona göre kuruldu, yan çevirince kurgu korundu.

**Açık:** Gerçek telefonda denenmedi. Kaydetme, gönderme ve paylaşma bu turda denenmedi (o bölümler değişmedi).

## 23 Aralık 2026: Video stüdyosu yayına alındı

**Ne / nasıl:** PR 184 ana sürüme girdi; `~/kartabaski-yayinla.sh` ile sunucuda yayınlandı. 16 Aralık'taki hediyelik değişiklikleri (PR 182, 183) de aynı yayınla çıktı; hediyelik bölümü kapalı kaldı, sepetteki hediye notu alanı ise herkese açık. İlk deneme `npm ci` sırasında ağ kopmasıyla durdu (canlı etkilenmedi), ikincisi tamamlandı. Geri dönüş imajı: `onceki-20261223-011413`.

**Yayın öncesi inceleme düzeltmeleri:** Açılamayan fotoğraf (ör. HEIC) uyarısı, hazır fotoğrafın şablondaki boş yere girmesi, yalnız arka yüz doluyken uyarı, telefonda sayfa kayması, yüklenemeyen parça için "Yeniden dene".

**Doğrulama:** 1200 Jest testi, tür denetimi, ESLint, derleme. Canlıda başlıca sayfalar açılıyor; 360 px'te tasarım ekranından müşteri videosu açılıp oynatıldı; `/hediyelik` 404, öneri listesi boş.

**Açık:** Canlı panelde giriş yapılmadığı için `/admin/video` canlıda denenmedi (kaydetme, WhatsApp ile gönderme, sosyal medyada paylaşma dahil). Video indirme canlıda, iPhone / Safari ve gerçek telefonda denenmedi.

## 23 Aralık 2026: Video stüdyosu 2 (müşteri tasarımları, ritim kurgusu, kupa değiştirme)

**Neden:** Sahibi siparişlerdeki müşteri tasarımlarının stüdyoya çekilmesini ve videonun müşteriye gönderilebilmesini, eklenen müziğe göre kendiliğinden kurulan videoyu, daha çok şablonu, daha kullanışlı bir video sayfasını ve tasarım ekranında başka kupaya geçmeyi istedi.

**Ne:**
- `/admin/video`: "Müşteri tasarımları" (arama, küçük resim, eski siparişler) ve "Kendi tasarımım"; ikincisinde ön ve arka yüz ayrı hazırlanır (ön yüz arkaya kopyalanabilir) ve müşterinin gördüğü şablon galerisinin aynısı (`SablonPaneli`) kullanılır, şablonun yazıları orada değiştirilir; canlı 3B önizleme, "Oto video" / "Kendim yapayım". Siparişten gelen videoda WhatsApp mesajı o müşteri için hazır gelir, gönderen yöneticidir.
- Sipariş ayrıntısında "Bu tasarımdan video yap" kartın üstünde; tasarım PDF ise dosya tarayıcıda açılıp kupaya giydirilir.
- "Müziğe göre kur": sahne, hareket ve uzunluk müziğin vuruş ve enerjisinden çıkar; panelde ve müşteride var, kendi müziğini ekleyince kendiliğinden çalışır (kapatılabilir). Müzik yerine video dosyası da seçilir, yalnız sesi alınır.
- 20 yeni şablon (39), 8 hareket, 5 zemin, 5 hook; şablonlarda tür süzgeci.
- `/tasarla` Kupa panelinde "Kupa çeşidi": dokununca tasarım (iki yüz, fotoğraflar, adet, not) o kupaya geçer.

**Nasıl:** `lib/video/ritim-kurgu.ts` (saf, testli), `app/admin/video/YeniVideo.tsx`, `useOrderDesign.ts` (çizim, yoksa PDF, yoksa seçilen görsel), kupa geçişi `lib/tasarim/devir.ts` ile. Yazı rengi artık WCAG kontrastıyla seçilir (`readable`).

**YouTube bağlantısı eklenmedi:** Bağlantıdan ses indirmek YouTube koşullarına ve telife aykırı, sunucudan da engelleniyor. Müzik panelinde yasal yollar anlatılır (dosya ekleme, YouTube Ses Kitaplığı, müziksiz indirip uygulamada ekleme).

**Doğrulama:** 1189 test, tip denetimi, ESLint ve `next build` temiz. Tarayıcıda (masaüstü, 360 px): yeni şablon ve hareketler kare kare, gerçek siparişten oto video, müzik ve video dosyasından ses, geniş PDF'in ön / arka yüze bölünmesi, kupa değiştirme, geri al. Bağımsız denetimin 8 bulgusu düzeltildi: tasarım yüklenmeden kupa değiştirilemez (sepetteki satır boşalıyordu); fotoğrafı silinmiş ya da yüklenemeyen siparişten eksik video yapılmaz; seçilen görsel başka siparişe düşmez; geri al ve şablon seçimi bekleyen ritim kurgusunu iptal eder; saklama süresi dolan siparişin videosu kaydedilmez.

**Açık kalanlar:** Canlı veriye yazmamak için videoyu kaydetme ve WhatsApp ile gönderme uçtan uca denenmedi. Gerçek telefon ve iPhone / Safari denenmedi. PDF örnek dosyayla denendi. Yayına alınmadı.

## 23 Aralık 2026: Video stüdyosu (hook, oto mod, KAR-TA imzası)

**Neden:** Sahibi her kupa tasarımının müzikli bir lansman videosuna dönüşmesini istedi: panelde tam stüdyo (indir, müşteriye gönder, sosyal medyada paylaş), müşteride basit bir düğme. Sonra eklendi: videolar hook ile açılsın, oto mod olsun, akılda kalan bir imzamız olsun.

**Ne:** Panelde `/admin/video` ve sipariş ayrıntısında "Video yap"; `/tasarla` ekranında "Video". 19 hazır lansman, 28 kupa hareketi, 17 hazır müzik, kendi müziğini ekleme, 4 oran, zemin / ışık / yazı / efekt ayarları, geri al. Filigran ve imza panelde ayrı ayrı kapanır; müşteride hep açıktır. Kaydedilen video `/video/[token]` bağlantısıyla WhatsApp'tan gönderilir ya da Hızlı Paylaşım'a hazır gelir.

**Nasıl:** Video sunucuda değil tarayıcıda üretilir (three.js + WebCodecs, `mediabunny`; yoksa MediaRecorder), maliyeti yoktur. Önizleme, küçük resim ve dosya aynı `engine.render(tuval, kurgu, saniye)` işlevinden çıkar. Müziğin vuruşları tarayıcıda bulunur (`ritim.ts`); sahne geçişleri ölçü başına, hareketler vuruşa oturur. Hook ilk 2 saniyedir. İmza (`imza.ts`): iki kupa tokuşur, iki nota (KAR, TA), altında kartabaski.com; ilk nota videonun başında da hafifçe duyulur. Oto mod (`oto.ts`) tasarımdaki yazıdan konuyu ve ismi, baskıdan rengi okur; dış yapay zekâ kullanmaz.

**Müzik lisansı:** Yalnız CC0 (HoliznaCC0, Free Music Archive); kaynak ve lisans `lib/video/muzikler.json`, hazırlama `tools/muzik-hazirla.mjs`. Listelerdeki ünlü şarkılar telifli olduğu için konmadı.

**Doğrulama:** 1152 test, tip denetimi, ESLint ve `next build` temiz. Tarayıcıda bütün şablon, hook ve hareketler dört oranda kare kare görüldü; 360×640 görünümde müşteri MP4'ü üretildi (14 sn, 1080×1920, H.264 + AAC, 30 kare/sn, filigran ve imza var), panel videosu kendi müziğiyle ve filigransız üretildi. Bağımsız kod denetiminin 15 bulgusu düzeltildi: gizli video bağlantısı istatistik ve reklam ölçümüne gitmez; siparişten yapılan video, siparişin fotoğraflarıyla birlikte silinir (`order` alanı, `deleteOrderVideos`); Cloudinary dosyası silinemezse kayıt kalır; WhatsApp numarası ülke koduyla açılır.

**Açık kalanlar:** Canlı veritabanına yazmamak için videoyu kaydetme, müşteri bağlantısı ve sosyal medyaya devretme gerçek kayıtla denenmedi; panel sayfası girişli denenmedi. iPhone / Safari ve gerçek telefon denenmedi. Müşteri filigranı arayüzden kapanmaz, fakat video tarayıcıda üretildiği için teknik bilgisi olan biri aşabilir. Yayına alınmadı: sahibinin onayı bekleniyor.

## 16 Aralık 2026: Hediyelik sitenin parçası oldu; hediye notu ve paketi

**Neden:** Sahibi hediyeliklerin sitenin dışında ayrı bir köşe gibi değil, parçası gibi durmasını istedi ve kararları bize bıraktı.

**Ne / nasıl:** Ana listede kupalarla birlikte (her üç kupadan sonra bir hediyelik) ve "Tümü / Kupalar / Hediyelikler" seçimi; kategorilerde karo; kupa sayfasında "Yanına ekleyin" satırları (eski alt şeritler kalktı); hediyelik sayfasında kupalar ve diğer hediyelikler. Sepette hediye notu (herkese açık) ve ücretsiz hediye paketi (Panel > İndirim ve Kâr'dan açılana kadar görünmez). Not ve paket siparişe, Telegram kartına ve Makine işine yazılır. Hazır set yapılmadı: set fiyatı sahibinin kararı.

**Doğrulama:** Jest, tür denetimi (uygulama dosyaları), derleme; örnek ürünlerle yerelde 375 px ekranda ana liste, kupa sayfası, hediyelik sayfası ve sepete bakıldı; bağımsız alt ajan incelemesi ve bulgularının düzeltilmesi (düzeltmeler ikinci kez incelenmedi). Deneme siparişi oluşturulmadı.

**Açık:** Paket malzemesi hazır olunca seçenek panelden açılacak. "Son eklenenler" sıralaması hediyelikleri tarihe göre dizmiyor. Hediyelik bölümü hâlâ kapalı ve mal alınmadı.

## 16 Aralık 2026: Hediyelik rakip araştırması (kod değişmedi)

**Neden:** Sahibi hazır hediyelikte rakiplerin nerede, nasıl sattığını ve sitelerinin nasıl olduğunu sordu (ilk soru kupayı da kapsıyordu; asıl sorulan hediyelik).

**Ne / nasıl:** Rakip siteleri telefon genişliğinde açılıp ekran görüntüsü ve metni alındı; Trendyol'da ürün bazında arama yapıldı. Rapor özel sayfa olarak yayınlandı: https://claude.ai/artifact/RVT7cLC5MYW9HWVRHEac4r (karşılaştırma tabloları, artı/eksi, sıralı öneriler, sonda kısa kupa eki).

**Başlıca sonuç:** Rakipler tek ürün yerine kutu ve set satıyor, hediye notu/paketi sunuyor. Bizde eksik olanlar: alınmış stok, hazır set, not/paket seçeneği, kendi fotoğraflarımız, kart ödemesi.

**Doğrulama:** Ayrı bir alt ajan sayıları kaydedilen sayfalar ve canlı aramayla karşılaştırdı; bulduğu hatalar düzeltildi (düzeltilmiş hali ikinci kez denetlenmedi). Bizim hediyelik sayfaları açılmadı, koddan okundu.

**Açık:** Öneriler için karar sahibinde. Araştırmada fark edilen: `app/layout.tsx` yapısal verisinde kartla ödeme varmış gibi yazıyor (düzeltilmedi).

## 15 Aralık 2026: Hediyelik yönetimi panele taşındı, deneme tarayıcısına 3B açılış

**Ek (aynı gün):** Açılıştaki üç nesne gerçek zamanlı üç boyuttan çıkarılıp Blender Cycles ile fotogerçekçi çevirmeli karelere çevrildi (`tools/hediye-model/render.py`, çalıştırma satırı dosya başında): cam kubbeli kar küresi (gerçek kırılma), altın kutuda balmumu mum (tarçın, yıldız anason, portakal dilimi), gerçek tüylü kapibara peluş. Her tür 32 kare, 640 px, `public/hediye/<tür>/NN.webp`. Oynatıcı `components/hero/HediyeSahne.tsx`: sürükleyince kareler arasında döner; mum alevi ışıması ve küredeki düşen kar tarayıcıda çizilir (konumlar `hediye-meta.ts`, `HEDIYE_META=1` ile üretilir). Bilgisayarda ekran kartı hızlandırması yok, tam render yaklaşık bir saat sürer. Eski GLB/üç.js nesneleri kaldırıldı.

**Ek (kesintisiz dönüş):** Oynatıcı komşu iki kareyi karıştırarak akıcı döner (adım adım değil); kar küresi ve mum yavaşça tam tur, peluş iki yana sallanır. Mumda kapak ve süsler kutunun etrafına alındı, dönüş tam kutu ekseninde; kar küresinde yalnız içindeki manzara döner (kaide, cam ve zemin sabit, `render.py` içinde). Peluş ve mum oynatıcıda yakınlaştırılır (`GIFT_ZOOM`). Yarım kalan render için `HEDIYE_START=<kare>` ortam değişkeni eklendi. Doğrulama: tarayıcıda üç nesne de her ölçümde farklı kare çiziyor, kenarda kesik yok. Açık kalan: telefon genişliğinde ve gerçek yönetici girişiyle denenmedi.

**Neden:** Sahibi hediyelik yönetiminin panelin içinde (yalnız gizli bağlantıyı açan tarayıcıda) olmasını, telefonda ve masaüstünde kolay kullanılmasını ve ana sayfada sitenin yalnız kupa satmadığının anlaşılmasını istedi.

**Ne / nasıl:**
- Yan menüde Katalog grubunda Stok'un altına "Hediyelik" (Deneme) bağlantısı; yalnız `karta-deneme-gorunum` çerezi olan tarayıcıda görünür (`adminGroupsFor`, `lib/admin-nav.ts`). Sayfa `/admin/hediyelik` sunucuda `isTrial()` ile ayrıca korunur (çerez yetki vermez); eski `/deneme/panel` oraya yönlenir.
- Sayfa yeniden yapıldı: bölümü açıp kapatan anahtar, özet kutuları (ürün, satışta, planlanan alım, ortalama kâr payı), arama ve süzgeçler (Hepsi / Satışta / Satışta değil / Az kalan), masaüstünde satır, telefonda kart; satırdan tek dokunuşla "Satışta" anahtarı (`setGiftActiveAction`); düzenleme masaüstünde sağdan çekmece, telefonda alttan açılan sayfa, kâr canlı hesaplanır, kaydet düğmesi sabit, fotoğrafta "kapak yap". Kurallar `lib/hediyelik-panel.ts` (testli), stil `app/admin/hediyelik.css`.
- Ana sayfa: deneme çerezli tarayıcıda hero'nun yerine "seçmeli sahne" geçer (`components/hero/DenemeHero*.tsx`): kupa, kar küresi, mum, peluş çipleri; ortadaki nesne three.js ile döner, parmakla çevrilir. Kar küresi, mum ve peluş kodla üretilmiş basit biçimlerdir (`components/mug3d/hediye-nesneler.ts`; Blender bu oturumda bağlanmadı, ileride Blender modelleriyle değiştirilebilir). Çipler `/api/hediyelik/oneri` verisinden ad kuralıyla seçilir (`lib/hediyelik-vitrin.ts`). Herkes için sayfa aynı ve önbellekli kalır; değişim tarayıcıda çerezle olur. Altta "aşağıda kupalar" şeridi aynı.

**Doğrulama:** Jest 1088 geçti (yeni testler: kâr payı, özet, arama, süzgeç, menü, çip seçimi); lint temiz; geçici örnek verili sayfalarla 360×640'ta ve masaüstünde hero (dört çip, taşma yok, tek ekrana sığıyor) ve panel (kart, anahtar, alttan açılan düzenleme, masaüstü çekmece) ekranda görüldü. Gerçek veriyle, gerçek giriş ve kayıtla deneme yayından sonra yapılmadı.

**Açık:** Gerçek giriş yapılmış panelde kayıt, silme ve fotoğraf yükleme canlıda denenmeli. Nesneler basit; Blender modelleri ve ürün fotoğrafı kalitesi sonra. Hediyelik bölümü hâlâ kapalı.

## 15 Aralık 2026: Hediyelik ayrı deneme alanına alındı

**Neden:** Sahibi, hediyelikle ilgili her şeyin gerçek yönetim panelinden ve müşteri sitesinden ayrı, özel bağlantıyla denenmesini istedi.

**Ne / nasıl:** `/deneme` alanı; gizli bağlantı bir çerez bırakır (anahtar veritabanında, depoda yok). Panel `/admin/hediyelik` yerine `/deneme/panel` (yönetici girişi ister); admin menüsünden kalktı, Stok listesinde yalnız denemede görünür. Yönetici oturumu tek başına artık bölümü göstermez. Deneme siparişine “DENEME SİPARİŞİ” notu düşer. Muhasebe'deki deneme gider kayıtları silindi.

**Sınır:** Ayrı bir kopya değil, aynı site ve veritabanı; deneme siparişi gerçek sipariş listesine düşer ve Telegram bildirimi gider.

## 15 Aralık 2026: Hediyelik satışa hazırlık (beş ekleme)

**Neden:** Sahibi bölümü müşteriye sunmadan önce sitedeki eksiklerin kapatılmasını istedi.

**Ne / nasıl:** Kupa sayfası, sepet ve ana sayfada hediyelik önerisi (tarayıcıda yüklenir, sayfa önbelleği değişmez; `/api/hediyelik/oneri` yalnız satışta olan ürünlerin açık alanlarını döner, bölüm kapalıyken yalnız yöneticiye). Hediyelik sayfasında WhatsApp düğmesi, kargo tarihi, kaydırmalı galeri. Yalnız hediyelik siparişinde baskı/tasarım yazıları ve aşamaları yok. Açıkken ürün sayfaları site haritasında.

**Doğrulama:** Jest, tür denetimi, lint; 375 px ekranda örnek verili geçici sayfayla (sepette taşma bulunup düzeltildi); bağımsız inceleme (düğme stili ve kalan baskı yazıları düzeltildi). Derleme ve gerçek veriyle deneme kota açılınca.

**Açık:** Yayın, uçtan uca deneme siparişi, gerçek stok ve kendi fotoğraflarımız.

## 15 Aralık 2026: Rapordaki hediyelikler deneme olarak girildi

**Neden:** Sahibi rapordaki ürünlerin hepsini fiyat, maliyet, adet, tedarik bilgisi ve fotoğrafıyla panelde görmek istedi.

**Ne / nasıl:** 9 ürün `hediyelikler` koleksiyonuna yazıldı (6 satışta işaretli, 3 "alınmasın" denen satışta değil); bölüm kapalı. Alış maliyetleri `settings/maliyet`, stok sayımı planlanan adetler, giderler "DENEME (alınmadı)" notuyla Muhasebe'de. Fotoğraflar tedarikçi sitelerinden Cloudinary'ye yüklendi. Gerçekte hiçbir ürün alınmadı. Üründe yalnız yöneticiye görünen "Tedarik notu" alanı eklendi (müşteriye giden veride yok).

**Ek (aynı gece):** Panel sadeleşti: ürün başına kart (alış, satış, fark, stok), satıcı adı ve "Satıcıda aç" bağlantısı; form yalnız ekleme/düzenlemede açılır. 375 px ekranda örnek verili geçici sayfayla bakıldı.

**Doğrulama:** Jest, tür denetimi. Yazma sırasında okuma kotası dolu olduğundan panelde henüz bakılmadı.

**Açık:** Not alanının yayını kota açılınca. Deneme kayıtları gerçek alımdan önce silinmeli (`yukle.js --sil`, sahibinin bilgisayarında). Tedarikçi fotoğrafları için izin alınmalı ya da kendi fotoğraflarımız çekilmeli.

## 15 Aralık 2026: Firestore kotası doldu (açık)

**Neden:** `/admin/hediyelik` "Bir hata oluştu" verdi.

**Bulgu:** Firestore `RESOURCE_EXHAUSTED: Quota exceeded`. Oturum doğrulaması rol okuyamayınca "Yetkisiz" dönüyor; bazı ürün sayfaları da 404 veriyor. Hediyelik koduna özgü değil. Aynı gün yapılan yerel derlemeler ve iki yayın canlı veritabanını okudu; katkı payı ölçülmedi.

**Açık:** Kota dolu iken yeniden derleme ya da konteyner yeniden başlatma yapılmamalı (önbellek boşalır). Kota Pasifik gece yarısında (Türkiye 11:00) sıfırlanır; ücretli plana geçiş sahibinin kararı. Sonrasında: okuma sayısını azaltmak, derlemeleri canlı veriden ayırmak, panelde anlaşılır hata göstermek.

## 15 Aralık 2026: Hediyelik bölümü (kapalı olarak)

**Neden:** Sahibi kupaların yanında baskısız, hazır hediyelik satmak istedi.

**Ne / nasıl:** `/hediyelik` sayfaları, ortak sepet ve sipariş; panelde `/admin/hediyelik` (ürün, fotoğraf, fiyat, alış maliyeti, bölümü açıp kapatma). Ürünler ayrı koleksiyonda (`hediyelikler`), stok mevcut stok sayfasından. 1.500₺ üzeri ücretsiz kargo yalnız içinde hediyelik olan sepete işler, kupa tutarı da sayılır; aşağıdaki "rafta" kayıt bu hâliyle uygulandı. Kupa sepeti değişmedi.

**Doğrulama:** Jest, derleme, bağımsız kod incelemesi; 375 px ekranda geçici örnek ürünlerle liste, ürün sayfası ve sepet. Panel ekranı giriş gerektirdiği için denenmedi; sipariş oluşturulmadı.

**Açık:** Bölüm kapalı. Açmadan önce vergi/adres konusu müşavire sorulacak, ürünler girilip bir deneme siparişiyle kontrol edilecek.

**Yayın:** Canlıda (PR #178, Yayınla düğmesiyle). Canlıda `/hediyelik` 404, menüde bağlantı yok, sepet ve ana sayfa 200.

## 15 Aralık 2026: 1.500₺ üzeri ücretsiz kargo (rafta, canlıda DEĞİL)

**Karar:** Sahibi ücretsiz kargonun kupa satışına şimdilik eklenmemesini, ileride kurulacak hediyelik bölümü için kullanılmasını istedi. Dal (`ozellik/ucretsiz-kargo`) birleştirilmeyecek; aşağıdaki kod kupa sepetine göre yazıldı, hediyelik bölümü yapılırken yalnız hediyeliğe göre uyarlanacak.

**Neden:** Sahibi toplu alımı teşvik etmek istedi; eşiği 1.500₺ belirledi.

**Ne / nasıl:** İndirimli ürün toplamı eşiğe ulaşan 1–9 adetlik siparişte kargo alınmaz (10+ adette ücretler aynı; büyük paketin gerçek maliyeti bilinmiyor). Kural `lib/kargo.ts`, ayar `settings/kargo` (`lib/kargo-ayar.ts`), panelde İndirim ve Kâr sayfasından değişir, 0 kapatır. Sepette "Ücretsiz kargoya X₺ kaldı" çubuğu; siparişe `freeShipping` yazılır, sunucu hesaplar. SSS ve kullanım şartlarına tutar yazmayan bir cümle eklendi.

**Doğrulama:** Jest (yeni `ucretsiz-kargo.test.ts`), derleme; 375 px sepette kalan tutar ve "Ücretsiz" görünümü. Sipariş oluşturulmadı, panel ayarı giriş gerektirdiği için ekranda denenmedi.

**Açık:** Sepette ucuz ürün önerisi ("Bunu da ekleyin") yapılmadı.

## 15 Aralık 2026: Hediyelik ürün bölümü için araştırma

**Neden:** Sahibi baskılı ürünlerin yanına hazır hediyelik eklemeyi değerlendiriyor.

**Ne / nasıl:** Tedarik, talep, kargo ve mevzuat araştırması; kâr ve sermaye hesabı. Rapor ve hesap tablosu depo dışında (depo herkese açık). Kod değişikliği yok.

**Açık:** Vergi durumu ve tedarikçi teyidi bekleniyor; karar verilmedi.

## 14 Aralık 2026: Stok ekranı baştan tasarlandı

**Neden:** Sahibi düz listeyi karışık ve kullanışsız buldu; arama istedi.

**Ne / nasıl:** Üstte sabit arama (Türkçe harfsiz de bulur) ve Hepsi / Stokta / Az kalan / Tükenen süzgeçleri. Ürünler fotoğraflı kart, renkler büyük sayılı kutu; biten renkler ve ürünler katlanır. Kutuya dokununca alttan açılan pencerede Geldi / Çıkar / Sayım, − / + ve hızlı adet düğmeleri, uyarı sınırı ve son hareketler (`app/admin/stok/`, arama kuralları `liste.ts`).

**Doğrulama:** Jest (yeni `stok-liste.test.ts`), derleme; gerçek sayılarla geçici sayfada 375 px ve masaüstü. Giriş yapılmış panelde kayıt denenmedi.

**Yayın:** Canlıda (PR #176, Yayınla düğmesiyle).

## 14 Aralık 2026: Boş kupa stok sistemi (canlıda)

**Neden:** Sahibi boş kupa stoğunu panelden izlemek, az kalınca haber almak ve sitede biten rengi göstermek istedi.

**Ne:** `/admin/stok` sayfası, Makine’de baskıya geçince otomatik düşme, uyarı sınırı (panel + Telegram), botta `/stok`, `/stokekle`, `/stokazalt`, sitede “Stokta” / “Tükendi”.

**Nasıl:** Kurallar `lib/stok.ts`, Firestore işlemleri `lib/stok-sunucu.ts` (`stok`, `stok_hareket`). Sayım girilmemiş renk takip edilmez ve satışta kalır. Siteye adet değil yalnız tükenen renkler gider. Sipariş açılırken sunucu da denetler. `STOK_DENEME=1` yerel denemede ayrı koleksiyon kullanır ve gider yazmaz.

**Doğrulama:** `npm test` (stok kuralları ve sahte veritabanıyla düşme / geri ekleme), `npm run lint`, `npm run build`. Tarayıcıda 375 px: stok ekranı örnek veriyle, ürün sayfası ve tasarım ekranında “Tükendi” görünümü geçici sahte değerle.

**İnceleme ve düzeltmeler:** Bağımsız kod incelemesi; uyarı yazımının adedi geri alabilmesi, elle açılan işte renk eşleşmesi, sipariş sonrası sepetteki tükenen tasarımın silinmesi, yarım kalan düşme, botta “yeşil” seçimi, düşülmüş işin düzenlenmesi ve gider yazım hatası düzeltildi (Jest 1066, derleme).

**İlk sayım:** Sahibinin listesi `stok` koleksiyonuna girildi (30 renk, 289 adet). Listede olmayan ürün ve renkler 0 (sitede “Tükendi”, listede kalır). Kare kulp ve Latte’ye “Mor” rengi eklendi (fotoğrafsız). Önceden basılmış işler düşülmesin diye işaretlendi.

**Açık:** Telegram bildirimi ve bot komutları gerçek grupta denenmedi. Açık sekmede stok durumu sayfa yenilenince güncellenir. Mor rengin ürün fotoğrafı yok.

**Yayın:** Canlıda (PR #174, Yayınla düğmesiyle; geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-175733`). Canlı Latte ve Lüks Kupa sayfalarında renk etiketleri sayımla tutuyor.

## 14.12.2026 — İki kategorinin adı değişti

- **Neden:** Site sahibinin isteği.
- **Ne / nasıl:** "Lüks Kupa" → "Süblimasyon Lüks Kupa", "Kahve Fincanı" → "Süblimasyon Kahve Fincan Takımı". Eski adla kayıtlı ürünler ve `?kategori=` bağlantıları `LEGACY_CATEGORIES` ile yeni ada eşleniyor. Ürün başlıkları değişmedi.
- **Doğrulama:** Jest 1056, derleme; yerelde kategori sayfası ve eski bağlantı 360 px'te bakıldı.
- **Açık:** Ürün kayıtlarındaki eski adlar taşınmadı; geçmiş satış kayıtları eski adla kalır.
- **Yayın:** Canlıda (PR #172, Yayınla düğmesiyle; geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-170709`). Canlı kategori sayfasında yeni adlar görünüyor.

## 14.12.2026 — GitHub'da "Yayınla" düğmesi

- **Neden:** Site sahibi projeyi buluttan ve telefondan da yürütmek istiyor; yayın yalnız tek bilgisayardan yapılabiliyordu.
- **Ne / nasıl:** `.github/workflows/yayinla.yml` (yalnız elle, `main`), sunucu betiği `tools/sunucu/yayinla.sh`, tek seferlik kurulum `tools/yayin/anahtar-kur.sh`. Ayrıntı `docs/YAYIN.md`.
- **Doğrulama:** Betik ve iş akışı sözdizimi kontrol edildi. 14.12'de ilk yayın düğmeyle yapıldı (çalıştırma 49338740257, yaklaşık 10 dk, konteyner sağlıklı; geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-164454`); canlı sayfalar 200.
- **Açık:** Kurulum komutunu site sahibi çalıştırdı. `actions/checkout@v4` Node 20 uyarısı veriyor. Bulut ortamına anahtar (`.env`) girişi konuşulacak.

## 14.12.2026 — Meta Pixel admin cihazında kapalı; gizlilik metnine Pixel eklendi

- **Neden:** Pixel, "admin cihazı hiç sayılmaz" kuralının dışında kalmıştı ve gizlilik sayfasında anılmıyordu.
- **Ne / nasıl:** Pixel kodu `lib/meta-pixel.ts` dosyasına alındı; hariç çerezi, `karta-notrack` işareti ya da `/admin` sayfasında hiç yüklenmiyor. `/gizlilik` sayfasına "Reklam ölçümü (Meta Pixel)" bölümü eklendi. JavaScript kapalıyken çalışan `noscript` görseli değişmedi.
- **Doğrulama:** Jest 1052 (yeni `meta-pixel.test.ts`), derleme; yerelde çerezle Facebook isteği gitmedi, yeni bölüm göründü.
- **Ek:** Sipariş (`/siparis/…`) ve yorum (`/yorum/…`) sayfalarında Pixel yüklenmiyor; bu sayfalardan çıkışta yol gönderilmiyor (`Referrer-Policy: strict-origin`). Sepetten siparişe artık tam sayfa yüklemesiyle geçiliyor (`router.push` Pixel'e adresi bildirirdi). Jest 1055; yerelde sahte sipariş yanıtıyla geçiş denendi, sepet boşaldı.
- **Yayın:** Canlıda (PR #167, geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-pixel`). Canlı sayfa kodu ana sayfa, sepet ve takipte Pixel'i yüklüyor; admin çereziyle, `/admin` ve `/yorum` altında yüklemiyor. Gerçek bir sipariş sayfasıyla denenmedi.
- **Yayın (paylaşım bağlantıları):** Canlıda (PR #169, geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-paylasim`).
- **Açık:** Onay kutusu yok. Tasarım paylaşım bağlantıları (`/tasarla/…?paylasim=`) aynı gün Pixel dışına alındı (Jest 1056).

## 14.12.2026 — Blogdaki kırık ürün bağlantısı düzeltildi

- **Neden:** Denetimde 9 blog yazısının `/urun/seramik-kahve-fincani---kisiye-ozel-baski` (404) adresine bağlandığı görüldü.
- **Ne / nasıl:** `next.config.js` içine bu adresten tek tireli güncel ürün adresine kalıcı yönlendirme eklendi. Blog yazıları değiştirilmedi.
- **Doğrulama:** Derleme geçti; yerel sunucuda eski adres 308, yeni adres 200.
- **Yayın:** Canlıda (PR #165, geri dönüş imajı `kartabaski-kartabaski:onceki-20261214-yonlendirme`); canlıda eski adres 308 ile güncel sayfaya gidiyor.

## 14.12.2026 — Site ve çalışma düzeni denetimi (kod değişmedi)

- **Neden:** Site sahibi denetim raporu istedi.
- **Ne:** Site (testler, canlı sayfalar, SEO, telefon ve masaüstü görünümü) ve asistan çalışma düzeni denetlendi. Ayrıntılı rapor yerel dosyada, depoya konmadı.
- **Nasıl:** Canlı sitede yalnızca okuma istekleri; tarayıcıda istatistik dışı bırakma çerezi ayarlandı.
- **Doğrulama:** Jest 93 paket / 1047 test (`.claude/worktrees` hariç), sitemap'teki 142 sayfa 200.
- **Açık:** 9 blog yazısında kırık ürün bağlantısı (`/urun/seramik-kahve-fincani---kisiye-ozel-baski`). Diğer bulgular yerel raporda. Sipariş akışı ve admin paneli denetlenmedi.

## 13.12.2026 — İstatistikler: admin cihazı hiç sayılmıyor, grafik ağırlıklı yeni ekran

- **Neden:** Site sahibi: kendi cihazlarımız sayıları yanıltıyor; admin girişi yapılan cihaz bir daha hiç sayılmasın. Ekran okunaklı ve grafik ağırlıklı olsun, tek tek günler ayrıntılı incelenebilsin (site ve Google).
- **Ne:** Admin girişinde cihaza kalıcı işaret konuyor (sunucu çerezi `karta-haric` + tarayıcı deposu); sayaç, "şu an bakan" sayısı ve Google Analytics bu cihazı saymıyor. "Bu cihazı yeniden say" düğmesi kaldırıldı. Site sekmesi beş görünüm (Genel, Gün ayrıntısı, Ürünler, Ziyaretçiler, İçerik): seçilebilir ölçü kutuları, önceki dönemle kıyaslı çizgi, halka ve çubuk grafikler, huni, takvim, gün × saat ısı haritası. Gün ayrıntısında saat saat grafik ve geçen haftanın aynı günüyle kıyas. Google sekmesinde ölçü seçimi, önceki dönem çizgisi, tek gün seçip o günün kelime ve sayfaları, sıra dağılımı, fırsat kelimeler, aranabilir tablolar.
- **Nasıl:** `lib/admin-device.ts`; `/api/track` hariç çerezi ya da admin oturumu olan isteği saymıyor ve çerezin ömrünü (400 gün) yeniliyor. Yeni günlük sayaçlar `hrS`, `hrWa`, `hrCart`, `land`. Grafikler kütüphanesiz SVG (`components/admin/analytics/Charts.tsx`); görünümler veriden ayrık (`SiteView`, `GoogleView`). Seri renkleri renk körlüğü denetiminden geçirildi.
- **Doğrulama:** Jest (1047), tsc, derleme. Ekranlar geçici bir sayfada örnek veriyle 1280 ve 360 px'te gözle bakıldı (yatay taşma yok); gerçek veriyle giriş yapılmış panelde bakılmadı.
- **Açık:** Geçmiş günlerdeki admin ziyaretleri toplam sayaçlardan ayrılamaz. Admin girişi yapılmamış tarayıcılar (gizli sekme, başka tarayıcı, Instagram içi tarayıcı) sayılır: her birinde bir kez giriş gerekir. Search Console'da kendi Google aramalarımız çıkarılamaz. Yeni saatlik ve ilk sayfa sayaçları yayından sonra birikir.
- **Yayın:** Canlıda (PR #164, geri dönüş imajı `kartabaski-kartabaski:onceki-20261213-istatistik`). Derleme sırasında SSH bağlantısı koptu ama imaj derlenip konteyner sağlıklı kalktı; canlıda `/api/track` hariç çerezini tanıyor.

## 10.12.2026 — Kalp Kulplu Sihirli Kupa 3D modeli (tasarım ekranı ve açılış ekranları)

- **Neden:** Site sahibi bu ürünün de diğer kupalar gibi fotoğrafıyla birebir 3D modelinin olmasını ve açılış ekranına girmesini istedi.
- **Ne:** Yeni model `kalp` (Sihirli Kupa gövdesi, yan yatmış kalp kulp; soğukken siyah, ısınınca baskı çıkar). Ürün adı `Kalp Kulplu Sihirli Kupa` ile başlayınca tanınır (`NAMES`); `Sihirli Kupa` modeline düşmez. Açılış ekranları (`heroKupalar`) 3D modeli olan her ürünü kendiliğinden listelediği için raf / boy / hepsi hero'larında ve şeritteki simgede de görünüyor; ayrı kod gerekmedi.
- **Nasıl:** Kulbun dış ve iç kenarı ürün fotoğrafından (`higbi6chpuokaeuqmgkk`, 1500×1000) 27 çift nokta olarak izlendi (`trace().outline()`, `lib/mug3d.ts` `kalp()`); açık Blender'a MCP ile bağlanıp `tools/kupa-model/model.py` oradan çalıştırıldı, `public/mug3d/kalp.glb` (159 KB, 8.309 üçgen) çıktı. Gövde ölçüsü 9,5 × 8 cm ve baskı 20 × 8,5 cm Sihirli Kupa ile aynı (`REAL_SIZES`); taban `profiller.ts`.
- **Doğrulama:** Blender'da kulbun yandan izdüşümü fotoğraf üzerine bindirildi, kenarlar örtüşüyor. Jest `mug3d` (ad tanıma, baskı alanı, kulp dosyası) ve tsc geçti. Yerelde açılış ekranında (kupa seçilince) ve `/tasarla/kalp-kulplu-sihirli-kupa` ekranında gözle bakıldı.
- **Yayın:** Canlıda (PR #162, geri dönüş imajı `kartabaski-kartabaski:onceki-20261210-kalp`, disk %76). Canlı ana sayfada hero'da kupa seçilince kalp kulplu model göründü. Gerçek cihazda denenmedi. Blender eklentisi eski (protokol 15/19) ama kod çalıştırma sorunsuzdu.

## 08.12.2026 — Termos kapağı daha yavaş ve vida gibi oturuyor

- **Neden:** Site sahibi kapağın daha yavaş ve gerçekçi dönerek oturmasını istedi.
- **Ne:** Kapak önce dönmeden ağza iniyor, sonra yaklaşık 1,8 saniyede 1,75 tur saat yönünde vidalanıyor; indikçe döndüğü kadar gömülüyor. Birleşme toplam 4,4 saniye. Önceki hareket sökme yönündeydi, düzeltildi.
- **Nasıl:** `lib/termos-birlesme.ts` (sabit diş adımı, yavaş başlayıp yavaş biten dönüş).
- **Doğrulama:** Sekiz kare gözle bakıldı; Jest (1041) ve derleme geçti.
- **Yayın:** Canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261208-kapak`). Hareketin akıcılığı gerçek cihazda denenmedi.

## 08.12.2026 — Açılış ekranında termos parçalarının birleşmesi

- **Neden:** Site sahibi: tabaklı fincandaki oturma gibi, termosa gelince parçalar birleşip kupa oluşsun; kılıf alttan geçsin, kapak döne döne otursun.
- **Ne:** Termos ortaya gelince (ve üstüne dokununca) 2,7 saniyede birleşiyor: kılıf alttan, kapak dönerek, sonra kupa yerine iniyor. Yazı yazılırken takılı durur. Windows/telefon "hareketi azalt" ayarında da oynar.
- **Nasıl:** Gövde ürün fotoğrafındaki gibi basamaklı seramik + ayrı kılıf (`geometry.ts` `sleeved`), kapağa contalı tıpa (`buildPlug`); zamanlama `lib/termos-birlesme.ts`, kadraj ve bakış açısı `raf-render.ts`, oynatma `KupaTuvali.tsx`. Takılı görünüm değişmedi.
- **Doğrulama:** Sekiz kare ve ana sayfada 375×812'de gözle bakıldı, yatay taşma yok; tasarım ekranında termos eskisi gibi. Jest ve derleme geçti.
- **Açık:** Gerçek telefonda akıcılık denenmedi.
- **Yayın:** Canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261208-birlesme`). Canlıda ayrık karede kapak kırpılmadan göründü; hareketin kendisi canlıda izlenemedi (tarayıcı bölmesi arka plandaydı).

## 08.12.2026 — Tasarım ekranında telefonda kupayı yukarı aşağı eğme

- **Neden:** Site sahibi: masaüstünde kupanın açısı yukarı aşağı değişiyor, telefonda değişmiyor.
- **Ne:** Tam ekran stüdyoda (ve vitrinin fotoğraf yerleştirme penceresinde) parmakla dikey sürükleme bütün kupaları eğiyor. Yönetici sipariş sayfasında dikey hareket yine sayfayı kaydırıyor.
- **Nasıl:** `Mug3D` `compact` iken dokunmada da eğim uyguluyor; `.m3d.is-compact .m3d-stage` için `touch-action: none`.
- **Doğrulama:** Yerelde 375×812'de dokunma olaylarıyla kupa eğildi, sayfa kaymadı, yatay taşma yok; Jest ve derleme geçti.
- **Açık:** Gerçek telefonda parmakla denenmedi.
- **Yayın:** Canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261208-egme`).

## 08.12.2026 — Elite ve termos modellerinin açık Blender'da kontrolü

- **Neden:** Modellemede Blender bağlantısı kurulamamıştı; sahip bağlantıyı kontrol edip devam edilmesini istedi.
- **Ne:** İki kupa açık Blender'da gerçek ölçüde ayrı bir sahneye kuruldu ve render alındı; site modelleri değişmedi.
- **Nasıl:** Gövde `bodyProfile` çizgisinden döndürüldü, kulp ve kapak `public/mug3d` dosyalarından alındı. `.blend` ve görsel depoya konmadı. Blender eklentisi eski sürüm (güncelleme: `uvx mcp-for-blender install-addon`).
- **Doğrulama:** Ölçüler (8 cm çap; 9,5 ve 15 cm boy) ve render, ürün fotoğraflarıyla gözle karşılaştırıldı.
- **Açık:** Gerçek telefon ve gerçek baskı denemesi.

## 08.12.2026 — Şablonlar tamamen kupasız, hero tek düğme, ürünler görünür, gerçek acele bilgisi

- **Neden:** Site sahibi: bütün şablon sayfalarında bardak kalksın; hero'da "Sepete ekle" olmasın; hero'nun altında ürünler olduğu anlaşılsın; "şu kadar kişi inceliyor" gibi acele ettiren bir hava olsun.
- **Ne:** 548 şablon görseli kupasız yeniden üretildi. Dört hero'da tek düğme tasarım ekranını açıyor. Hero altına "Aşağıda N kupa" şeridi geldi, ürün listesi hero'nun hemen altına taşındı (baskı örnekleri sonrasına). Sayfa başında kargo günü şeridi; ürün sayfasında o an bakan kişi ve son 7 günün incelenme sayısı.
- **Nasıl:** `tools/vitrin-uret` vitrin için düz çiziyor (sosyal görseller kupalı kaldı). Sayılar gerçek: açık sayfalar `/api/izleyici`'ye haber veriyor (bellekte), haftalık sayı günlük istatistikten. Uydurma sayı özellikle konmadı: haksız ticari uygulama sayılır ve güveni bozar.
- **Doğrulama:** Jest, tsc, lint temiz. 360×640'ta hero, düğme ve şerit tek ekranda; 1920×993'te ürün başlığı ilk ekranda; "Tasarıma devam et" yazıyı tasarım ekranına taşıyor; yatay taşma yok.
- **Açık:** "Şu anda N kişi" iki gerçek ziyaretçiyle canlıda gözlenmedi (testle doğrulandı).

## 08.12.2026 — Ürün sayfasındaki şablon önerileri kupasız

- **Neden:** Site sahibi, ürün sayfasında kupanın altında çıkan hazır şablon önerilerinin bardağın üzerinde görünmemesini istedi.
- **Ne:** "Bu kupaya hazır şablonlar" kartlarında artık yalnız tasarımın kendisi (beyaz zeminde, ön yüzün baskı alanı oranında) duruyor.
- **Nasıl:** Seçki `PRODUCT_STRIP` olarak `lib/vitrin-sablon.ts` içine alındı; `SablonSeridi` / `SablonKarti` `flat` ile `public/sablonlar/duz/` görsellerini gösteriyor. Görseller `tools/vitrin-uret/` üreticisine eklenen `window.__duz()` ile çıkıyor; sayfa şablon kataloğunu yüklemiyor.
- **Doğrulama:** Dört görsel gözle kontrol edildi; ürün sayfasında 360px'te yatay taşma yok, bağlantılar tasarım ekranını şablonla açıyor. Şablon vitrini testleri (eksik düz görsel testi eklendi), tsc ve lint temiz.
- **Açık:** Ana sayfa şeridi, `/kis` ve `/sablonlar/[grup]` hâlâ kupa üzerinde gösteriyor (istenmedi).

## 07.12.2026 — Açılış ekranları: renkli başlangıç, kış satırı kalktı, fotoğraf düzenleme
- Neden: Sahip seçili kupanın beyaz yerine renkli başlamasını, üstteki "Kış kupaları" satırının bütün açılış ekranlarından kalkmasını ve yeni ekranlarda da fotoğrafın düzenlenebilmesini istedi.
- Ne: Kupalar renkli açılıyor (ortadaki mavi). Kış satırı kaldırıldı; kış yazı stili klasik ekranda duruyor. "Foto" artık düzenleme penceresini açıyor (ön / arka yüz, canlı kupa). Pencere iki tarafta da yenilendi: boyut kaydırıcısı, "Alanı kapla", "Değiştir", "Fonu sil", simgeli düğmeler. Değiştirilmeyen "Yazınız" örneği artık basılmıyor.
- Nasıl: `components/VitrinPanel.tsx` kupa modelini ve 3D çizeri dışarıdan alıyor; kaydetme `lib/vitrin-kaydet.ts`, renk sırası `lib/hero-kupalar.ts`, kaplama `coverPhoto` (`lib/tasarim/hareket.ts`).
- Doğrulama: Jest, lint, tsc; yerelde 360×640 ve 1280×800: fotoğraf ekleme, kaplama, arka yüz, sepete iki yüzlü satır, tasarım ekranına devir, klasik ekrandaki pencere. Gerçek telefonda ve "Fonu sil" bu turda denenmedi.

## 07.12.2026 — Ana sayfa için yeni açılış ekranları ve panelden seçim
- Neden: Sahip, hazır 3D kupa modellerinin açılış ekranında kullanılmasını, eski ekranın silinmemesini ve hangisinin görüneceğini panelden seçebilmeyi istedi.
- Ne: Dört seçenek: Kaydırmalı raf (yeni varsayılan), Gerçek boy sırası, Tek isim bütün kupalar, Klasik Latte fincanı (eski ekran, dosyasına dokunulmadı). Tabaklı fincan öne gelince yerine oturur; sihirli kupa basılı tutunca ısınır. Panelde "Ana Sayfa Hero" sayfası: önizle, "Yayına al".
- Nasıl: Seçim `settings/hero`, sayfa `/admin/vitrin`, ekranlar `components/hero/`, önizleme `/hero-onizleme/[id]`. Tek ekran dışı WebGL çizici bütün kupaları 2D tuvallere boyar; üç boyut yüklenene dek ölçüden çizilen silüet durur. Kupa kurma kodu tasarım ekranıyla ortak `components/mug3d/kupa.ts` dosyasına alındı.
- Doğrulama: Jest (1021), lint; yerelde 360×640 ve geniş ekranda dört seçenek, sepete ekleme, tasarım ekranına devir, sihirli kupada soğuk hal ve sepet görseli. Panel sayfası sahte kayıt işlemli geçici kopyayla görüldü; girişli gerçek kayıt denenmedi. Gerçek telefonda denenmedi.
- Yayın: PR #152 canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261207-hero`). Canlı denetimde sayfa sıfır genişlikte açılınca rafın ortası boş kaldı; raf artık genişlik değişince yeniden ortalanıyor.
- Açık / dikkat: Yeni ekranlarda süslü yazı stilleri ve arka yüz yok (klasik ekranda var). Ürün eklenirse ve 3D modeli varsa ekranlarda kendiliğinden görünür.

## 07.12.2026 — Şablonlar sayfası: kupa görselleri yerine renkli raflar
- Neden: Sahip, şablonlar sayfasında bardak görselleri olmadan daha düzenli ve yaratıcı bir gezinme istedi.
- Ne: `/sablonlar` artık altı renkli raftan oluşuyor (Kime hediye?, Ne kutluyorsunuz?, Gülümsetsin, Size özel, Merakınıza göre, İş için). Üstte simge çıkartmalı renkli kapılar rafa götürür; her rafta başlıklar simge, ad ve sayıyla karo olarak durur. Başlık sayfasının altındaki 43 siyah düğme yerine aynı rafın başlıkları ve diğer raflar var.
- Nasıl: Raflar `lib/vitrin-sablon.ts` (`SHELVES`), karolar `components/sablon/BaslikKarolari.tsx`, stiller `.raf-*`. Simgeler tasarım ekranının renkli süs çizimleri (`public/suslar`), yeni görsel üretilmedi. Test, her başlığın tam bir rafta olmasını ve simgesinin bulunmasını denetler.
- Doğrulama: Jest (1014), lint; yerelde 1440px ve 360px (yatay taşma yok, dokunma hedefleri 44px üstü).
- Yayın: PR #150, canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261207-raf`); canlıda sayfa açılıyor, 44 başlık, konsol temiz. Gerçek telefonda denenmedi.
- Açık / dikkat: Kupa görselleri yalnız şablonlar sayfasından kaldırıldı; ana sayfa ve ürün sayfasındaki şeritler, `/kis` ve başlık sayfalarındaki örnekler aynı. Yeni şablon grubu eklenince `SHELVES` içine de yazılmalı.

## 07.12.2026 — Bella, Elegance, Fincan Seti ve Tabaklı Fincan 3D modelleri yeniden yapıldı

**Neden:** İşletme sahibi dört modeli ürüne yeterince benzetmedi; özellikle kulpların aynı olmasını, ince olmamasını ve kıvrımlarının belli olmasını, porselen dokusunun fotoğraftaki gibi görünmesini istedi.

**Ne / nasıl:**
- Fincan Seti ve Tabaklı Fincan: sabit kalınlıkta boru yerine kulbun fotoğraftaki dış ve iç kenarı izlendi (`trace().outline()`, `Tube.half`); `model.py` kesit genişliğini bu kenarlardan alıyor. Setin kulbunda gövde renkli iki yastık ve renk sınırı (`cut`) var.
- Bella: gönderilen referans fotoğraftan kulp ve basamaklı taban. Elegance: daralan gövde, omuz ve basamak, boyunlu halka kulp; baskı yüzeyi daralmayı izliyor (`taper`).
- Dört modele yumuşak porselen ışığı (`studio: 'porcelain'`). Diğer modellerin ışığı ve biçimi değişmedi.
- Baskı alanları değişmedi (testle sabit).

**Doğrulama:** Her model referans fotoğrafla yan yana bakıldı; ön / arka baskı ve baskıya dokunma denendi; Jest ve lint.

**Yayın:** PR #148, canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261207-4model`). Canlıda dört model dosyası aynı; Tabaklı, Set ve Elegance tasarım ekranı telefon boyutunda bakıldı, konsol temiz.

**Açık kalanlar:** Gövde oranları gerçek ürün ölçüsüne göredir (fotoğrafa göre biraz uzun görünebilir). Gerçek telefonda akıcılık denenmedi.

## Kural

Her iş bitiminde (kod, sunucu, dış hizmet ya da yalnız araştırma) bu dosyaya, **en üste**, bir kayıt ekleyin. Yarım kalan iş de yazılır.

```
## GG.AA.YYYY — Kısa başlık (PR #n)
- Neden: kullanıcının isteği ya da çözülen sorun
- Ne: görünen sonuç
- Nasıl: yaklaşım, ana dosyalar, alınan kararlar ve gerekçeleri
- Doğrulama: neyle denendi; denenmeyen ne
- Açık / dikkat: yarım kalanlar, tuzaklar
```

**Bu depo herkese açık.** Buraya anahtar, parola, kurulum kodu, sohbet kimliği, sunucu giriş bilgisi, müşteri ya da kişi bilgisi yazmayın.

---

## 08.12.2026 — Elite Kupa ve Seramik Termos Tipi Kupa için 3D modeller
- Neden: Sahip, iki ürünün de diğer kupalar gibi gerçeğine birebir benzeyen modelle tasarım ekranında ve açılış ekranında yer almasını istedi; termosta baskı alanını kılıfın üstündeki beyaz bölüm olarak işaretledi.
- Ne: Elite (renkli iç ve kulp, 5 renk, 9,5 × 8 cm, baskı 6 × 20 cm) ve Termos (mat silikon kılıf, sürgülü kapak, 15 × 8 cm, baskı 6 × 25,5 cm, bardağı tam sarar). Açılış ekranları, tasarım ekranı ve yönetici paneli bu modelleri kendiliğinden kullanır.
- Nasıl: Profil ve kulp ürün fotoğraflarından ölçüldü (`lib/mug3d.ts`, `profiller.ts`); Elite kulbu ve termos kapağı Blender'da (`tools/kupa-model/model.py`, `public/mug3d/elite.glb`, `termos.glb`). Daralan gövdede baskı yüzeyi artık duvar çizgisini izler. Gerçek boy sırasında uzun kupa kendi kadrajını alır (`realFrameCm`). Blender MCP bağlanamadığı için Blender komut satırından çalıştırıldı.
- Doğrulama: Jest (1037), lint; yerelde ürün fotoğrafıyla yan yana karşılaştırma, tasarım ekranında şablon, kaydırmalı raf ve gerçek boy sırası, 360×640 (yatay taşma yok). Gerçek telefonda ve gerçek baskıda denenmedi.
- Açık / dikkat: Termosta yüz başına 12,75 cm basılır; tek görselde kenarlar yanlara döner. Termos çapı 8 cm ise çevresi 25,1 cm olduğundan iki yüz birleşiminde ölçü baskıda kontrol edilmeli.
- Yayın: PR #157 canlıda (geri dönüş imajı `kartabaski-kartabaski:onceki-20261208-termos`).

## 07.12.2026 — Tüm kupaların 3D modelleri Blender ile yenilendi
- Neden: Sahip, tasarım ekranında ve yönetici panelinde bütün ürünlerin vitrindeki Latte Fincanı kalitesinde, fotoğrafıyla birebir görünmesini istedi.
- Ne: 18 modelin gövdesi, ağzı, ayağı, içi, bandı, tabağı ve kulbu yenilendi (Karizma'da gerçek golf çukurları, Emaye'de sarma ağız). Işık ve sır vitrinle aynı.
- Nasıl: Kulplar ürün fotoğraflarından yeniden ölçüldü (`lib/mug3d.ts`), Blender'da modellenip `public/mug3d/*.glb` olarak verildi (`tools/kupa-model/`); gövdeler `components/mug3d/profiller.ts` çizgilerinden tarayıcıda döndürülür. Baskı alanları bilerek değiştirilmedi ve testle sabitlendi.
- Doğrulama: 18 model fotoğrafıyla yan yana karşılaştırıldı; renk, ön / arka baskı, kupa üstünde sürükleme ve sihirli kupanın soğuk hali denendi. Yerelde 360×640 ve 1280×800 tasarım ekranı, sepete ekleme penceresindeki görsel; konsol temiz. Jest ve lint temiz; tür kontrolünde yalnız test dosyaları hata verir (jest tip paketi kurulu değil).
- Açık: Yönetici panelindeki 3D aynı bileşeni kullanır, giriş gerektirdiği için ekranda denenmedi; gerçek telefonda akıcılık denenmeli. `studyo.ts` vitrin sahnesindeki ışığın kopyasıdır, ileride birleştirilebilir.
- Yayın: PR #146 canlıda. Canlıda model dosyaları 200 döndü, Karizma tasarım ekranı 360×640'ta açıldı, konsol temiz. Geri dönüş: imaj etiketi `onceki-20261207-3dmodel`.

## 07.12.2026 — Yerleştirme penceresi telefonda kolaylaştı, vitrin fincanı sürekli dönüyor
- Neden: Büyütülen fotoğrafın çerçevesi alttaki düğmeleri örtüp tıklanmaz yapıyordu; sahip fincanın sürekli dönmesini istedi.
- Ne: Çerçeve tahta alanında kalır. Seçili öğe için − / + / Döndür / Ortala / Sil düğmeleri, "Tamam" üstte, telefonun geri tuşu pencereyi kapatır. Fincan yalnız tutulurken, yazı yazılırken ve pencere açıkken durur; parmak kalkınca ~1 saniyede yeniden döner.
- Nasıl: `components/VitrinPanel.tsx`, `app/site.css` (`.vp-*`), `vitrin-scene.ts` (`IDLE_MS`).
- Doğrulama: Tür kontrolü, Jest; yerelde 390×760: büyük fotoğrafta bütün düğmeler tıklanıyor, geri tuşu ve Tamam.
- Açık: Gerçek telefonda denenmeli. Bütün kupaların Blender modelleri ayrı bir işte yapılıyor.

## 07.12.2026 — Vitrinde ön / arka yerleştirme penceresi ve çevirme takılması
- Neden: Sahip, fotoğraf eklenince tasarımcıdaki gibi bir yerleştirme alanı istedi (ön ve arka yüz); fincanı elle çevirirken takılma ve donma sürüyordu.
- Ne: "Fotoğraf ekleyin" geçici bir pencere açar: düz baskı alanı, canlı fincan, ön / arka sekmesi, fotoğraf ve yazı ekleme, arka plan silme. "Tamam" sonrası vitrinde "Tasarımı düzenle" ve × kalır. Sepet ve "Tasarıma devam et" iki yüzü de taşır.
- Nasıl: Takılmanın nedeni her parmak hareketinin animasyon saatini sıfırlamasıydı (`vitrin-scene.ts`, `wake`). `components/VitrinPanel.tsx` tasarımcının `Tahta` bileşenini kullanır; `lib/vitrin-tasarim.ts`, `devir.ts` (`sides`). Vitrin artık tasarımcı ve baskıyla aynı: ön yüz kulp soldayken görünen yüz (önceden vitrin tersini gösteriyordu).
- Doğrulama: Tür kontrolü, lint, Jest. Yerelde 360×640 ve 1280×800: iki yüze fotoğraf, yazı, sürükleme, sepete ekleme, tasarımcıya aktarma; konsol temiz.
- Açık: Akıcılık ölçülemedi (test panelinde animasyon saniyede ~3 kare); gerçek telefonda ve bilgisayarda elle denenmeli.

## 07.12.2026 — Vitrin fincanı gerçek zamanlı 3D oldu
- Neden: Sahip, önceden çizilmiş karelerle çevirmeyi kesik ve yarım buldu; fincanın kendiliğinden dönmesini, her yönden bakılıp yakınlaştırılmasını, yazı ve fotoğrafın fincana işlenmiş görünmesini, kesik çizginin ve alttaki fotoğraf kontrollerinin kalkmasını istedi.
- Ne: Fincan dokunulmadıkça yavaşça döner; parmak ya da fareyle tam tur çevrilir, üstten ve alttan bakılır, iki parmak ya da tekerlekle yakınlaşır (tekerlek fincana tıkladıktan sonra, sayfa kaymasın diye). Yazı yazılırken ve renk seçilirken baskılı yüz karşıya gelir. Fotoğrafta yalnız "Değiştir", "Arka planı sil", × kaldı.
- Nasıl: `components/mug3d/HeroMug3D.tsx` ve `vitrin-scene.ts` (three.js, tembel yüklenir). Gövde Blender modeliyle aynı profilden, kulp `latte-kulp.glb` (171 KB). Üç boyut açılana kadar aynı kadrajlı sabit görsel durur. 13 açılık kareler ve maskeler silindi; çizim araçları renk başına tek görsel üretir. `PhotoControls` kaldırıldı. Çevirme `hero` olayında `cevir` olarak sayılır.
- Doğrulama: Tür kontrolü, lint, Jest. Yerelde 1024 genişlik ve 360×640: kendiliğinden dönüş, üstten / alttan bakış, tekerlek yakınlaştırma, fotoğraf, arka plan silme, yazı, renk, sepete ekleme, tasarımcıya aktarma.
- Açık: Gerçek telefonda parmak hareketleri denenmedi. Vitrinde fotoğraf taşınıp büyütülemez (tasarımcıda yapılır). Baskı yalnız tek yüzde. Cihazda hareket azaltma açıksa dönüş daha yavaş. Sadeleştirilen çizim araçları yeniden çalıştırılmadı.

## 07.12.2026 — Ana sayfada 3D Latte Fincanı
- Neden: Sahip, vitrindeki Lüks Kupa yerine gerçeğinden farksız bir 3D Latte Fincanı istedi.
- Ne: Fincan ürün fotoğrafından ölçülüp Blender'da modellendi, Cycles ile 8 kulp rengi × 13 açı çizildi (`public/vitrin/latte`, ~4 MB; bir açılışta yalnız seçili renk iner). Ziyaretçi sürükleyerek çevirir, yazı birlikte döner. Kulp kaybolmasın diye zemin tonları değişti. Kargo günü kutusunun düğmeye yapışması düzeltildi. Lüks Kupa fotoğrafları şablon vitrininde kullanılmaya devam ediyor.
- Nasıl: `tools/latte-render/model.py` (başsız Blender, bu bilgisayarda işlemciyle ~40 dk) ve `webp.py`. Gerçek zamanlı 3D yerine önceden çizim: görüntü kalitesi için, ana sayfa da hafif kalır.
- Doğrulama: Jest, tür kontrolü; 1024×768 ve 360×640'ta renk, çevirme, yazı.
- Açık: Gerçek telefonda parmakla çevirme denenmedi. Çevirme ±48°; fotoğraf eklenince fincan karşıdan durur.

## 07.12.2026 — Sepet sadeleşti, kargo günü bilgisi
- Neden: Sahip, çok tasarımlı sepetin aşağı doğru uzamasını istemedi; ayrıca müşteriyi hemen almaya ikna eden bir hava istedi.
- Ne: Aynı kupanın tasarımları tek kartta (küçük resim şeridi, seçilenin adedi ve işlemleri altta). Telefonda altta sabit toplam + "Siparişi tamamla". Ana sayfa, ürün, tasarım bitiş penceresi ve sepette "Bugün onaylarsanız <gün> kargoda"; hediye gününe 30 günden az kaldıysa gün sayısı.
- Nasıl: `components/cart/SepetGrubu.tsx`, `SiparisCubugu.tsx`, `lib/kargo-tarihi.ts` (saat 17 sınırı, hafta sonu ve tatiller). Karar: sahte geri sayım, stok ya da "şu an bakan kişi" konmadı (müşteriyi yanıltır).
- Doğrulama: Jest 973, tür kontrolü; 360px'te sepet, ana sayfa ve ürün sayfası.
- Açık: Saat 17 sınırı varsayımdır, sahip farklı isterse `APPROVAL_CUTOFF`. 2028 dini bayram günleri eklenmeli.

## 07.12.2026 — Çoklu adette her kupaya ayrı tasarım
- Neden: Sahip, çok adetli siparişte her kupaya ayrı tasarım yapılabilen, çoğaltma ve kopyalaması kolay bir akış istedi.
- Ne: Tasarım ekranında "Çoğalt" / "Tasarımlar (n)" düğmesi: o kupanın bütün tasarımları küçük resimle; her birine adet, çoğalt, sil, boş yeni tasarım, toplam indirimli tutar. Sepette "Kopyala ve değiştir". İndirim notu "ayrı tasarım" diyor. Telefonda üst çubuktaki taşan "Sepete ekle" düzeldi.
- Nasıl: Her tasarım ayrı sepet satırı (yeni saklama biçimi yok); açık satır kendiliğinden kaydedilir (`persist`, `DesignEditor.tsx`). Kopya dosyaları paylaşır; son satır silinince cihazdan silinir. `components/tasarim/TasarimSeti.tsx`. Satır sınırı 30 → 60, sipariş isteği sınırı 128 KB → 512 KB.
- Doğrulama: Jest, tür kontrolü, lint; 360px ve 1280px'te çoğaltma, yazı değiştirme, adet, boş tasarım, silme, fotoğraflı kopya, sepetten kopyalama.
- Açık: Çok satırlı gerçek sipariş (gönderme ve paneldeki sipariş ekranı) denenmedi. Gerçek telefonda dokunma denemesi yapılmadı.

## 07.12.2026 — Yeni indirim basamakları
- Neden: Sahip yumuşatılmış, altı basamaklı oranların uygulanmasını istedi.
- Ne: Standart indirim 5+ %10, 10+ %18, 15+ %25, 20+ %30, 30+ %37, 45+ %45. Bütün ürünlerde geçerli.
- Nasıl: `DEFAULT_TIERS` (`lib/indirim.ts`) ve testleri. Canlıda panelden kaydedilmiş ayar ya da ürüne özel basamak yoktu (yalnız okunarak bakıldı), bu yüzden kod varsayılanı yeterli.
- Doğrulama: Jest 968, tür kontrolü, lint; 360px ürün sayfasında yedi kutu taşmadan sığıyor.
- Açık: Tavan kuralı yapılmadı; 14→15, 19→20, 27–29→30 ve 40–44→45 adetlerde çok alan hâlâ biraz daha az ödüyor (275₺ üründe en çok 817₺).

## 07.12.2026 — Teşvik paketi ve panelde "İndirim ve Kâr"
- Neden: Sahip, müşteriyi daha çok almaya ikna eden gerçek teşvikler ve panelden yönetim istedi; basamak oranları ekip onayında olduğu için şimdilik aynı.
- Ne: Sepete ekleme ekranında ve sepette "N adet daha yalnız X₺" (kargo farkı dahil; toplam düşüyorsa "az ödeyin"), ilerleme çubuğu, "N adet yap" düğmesi, "her kupaya ayrı isim" cümlesi. Panelde `/admin/indirim`: standart basamaklar, ters fiyat uyarısı, ürün maliyeti ve basamak başına kâr / zarar.
- Nasıl: `nudge()` ve `inversions()` (`lib/indirim.ts`). Standart basamaklar `settings/indirim`, maliyetler `settings/maliyet` (herkese kapalı koleksiyon). Sunucu ürünü istemciye vermeden standardı `discountTiers` olarak doldurur. Sabit metinlerden adet ve yüzde çıkarıldı.
- Doğrulama: Jest 968, tür kontrolü, lint; telefon genişliğinde sepet, ürün sayfası ve (sahte veriyle) panel sayfası. Panel girişle denenmedi, kaydetme canlıda denenmedi. Canlı sepette aynı kupadan iki ayrı tasarım (3 + 2 adet) birlikte sayıldı, ikisi de %25 indirimli göründü (sipariş oluşturulmadı).
- Açık: Tavan kuralı yapılmadı. Mevcut oranlarla bazı adetlerde ipucu "daha çok alın, az ödeyin" der; yeni basamaklar onaylanınca panelden girilecek.

## 07.12.2026 — İndirim basamakları ve teşvik paketi (görüşme, kod yok)
- Neden: Basamak sınırında çok alan daha az ödüyor; sahip ayrıca sitede daha çok almaya teşvik istedi.
- Ne: Öneri 5+ %10, 10+ %18, 15+ %25, 20+ %30, 30+ %37, 45+ %45 ve tavan kuralı; ekip onayı bekleniyor. Teşvik paketi uygun bulundu: "az farkla fazlası" mesajı, tek dokunuşla tamamlama, ilerleme çubuğu, ayrı isim cümlesi; panelde standart basamak ayarı ve kâr görünümü.
- Nasıl: Latte fiyatı üzerinden seçenekler karşılaştırıldı.
- Doğrulama: yalnız hesap.
- Açık: hiçbiri uygulanmadı. Maliyet bilgisi herkese açık ürün belgesine yazılmamalı.

## 07.12.2026 — Adet indirimi, sipariş sayfasında ödeme adımı, sepet sırası
- Neden: Sahip bütün ürünlerde adede göre indirim istedi (1–4 standart, 5+ %25, 20+ %35, 45+ %50), ürün bazında elle değiştirilebilsin. İhsan: sipariş sayfasında ödeme çok aşağıda kalıyor, müşteri bitti sanıp çıkabilir. Ek istek: sepette son eklenen en üstte.
- Ne: Ürün sayfasında ve tasarım ekranında adet–fiyat kutuları; sepette indirimli fiyat, indirim toplamı ve "N adet daha ekleyin" ipucu. Panelde ürün formunda "Adet İndirimi" (Standart / Bu ürüne özel / İndirim yok; yüzde ya da TL); Min/Max yerine tek "Tek adet fiyatı". Yeni siparişte ödeme bekliyorsa en üstte "Henüz bitmedi: 2 adım kaldı"; telefonda altta "Ödeme yapın" çubuğu.
- Nasıl: `lib/indirim.ts` (saf). Ürün alanı `discountTiers`: yok = standart, [] = indirim yok. Aynı ürünün bütün satırları (renk, tasarım) birlikte sayılır. Adet fiyatı tam liraya yuvarlanır. Sunucu siparişte yeniden hesaplar: satır `unitPrice` indirimli, `listPrice` indirimsiz; toplam, ödeme ve muhasebe `unitPrice` kullandığı için değişmedi. Sınırlar: istekte aralıklar uç değerde çakışıyordu, "45 ve üzeri"ne uyularak 5, 20 ve 45 yeni aralığa dahil edildi.
- Doğrulama: Jest, tür kontrolü, lint; telefon genişliğinde ürün sayfası, tasarım ekranı, sepet, indirim düzenleyici ve sipariş sayfası (son ikisi geçici deneme sayfasında sahte veriyle). Panel girişle ve gerçek siparişle denenmedi.
- Açık: Blog yazılarının bir kısmı 27 Kasım liste fiyatlarını (set ve 45+ fiyatları dahil) yazıyor; güncellenmedi. Paylaşım panelindeki onaylı fiyat satırları da eski listeden. Set ürünlerinde (2'li, 6'lı) indirim set adedine göre uygulanır; istenmezse üründe "İndirim yok" seçilir.

## 05.12.2026 — Panelde isteğe bağlı "Önizleme görseli oluştur" (PR #136)
- Neden: İhsan önizlemeleri ücretsiz Gemini / ChatGPT sohbetinde elle yapıyor, haklar çabuk bitiyor. Kullanıcı bir düğme istedi ama elle yapılan yol aynen kalsın ("opsiyon olarak kalsın").
- Ne: Yönetici sipariş detayında her baskı kartında "Önizleme görseli oluştur". Müşterinin tasarımı, ürünün 3D kupa modelinde ve seçtiği renkte çizilir; açık zemin, sağ üstte küçük "KAR-TA BASKI". Tek yüz 1920×1920, iki yüz 2880×1440 (Ön / Arka yan yana). "İndir" ve "Onaya ekle"; eklenen görsel Önizleme onayı kartındaki listeye düşer, "Onaya gönder" ile müşteriye gider. Dosya seçici aynı kalır, elle hazırlanan görsel de birlikte gönderilebilir.
- Nasıl: `scene.snapshot(bg, twoSided, scale)` yeni `scale` (sepet 1, panel 2). `lib/onizleme-gorseli.ts`: marka yazısı (`brandProof`), dosya adı, `sip-onizleme-ekle` olayı (PrintCard → TrackingPanel). TrackingPanel dosyaları `picked` (seçilen) + `made` (oluşturulan) diye tutar. Tamamen tarayıcıda, ücretsiz; dış servis yok.
- Doğrulama: geçici deneme sayfasında tek ve iki yüzlü görsel üretildi (boyutlar ve marka yazısı doğru), sayfa silindi. Jest 87/958, lint temiz. Panel ekranı yönetici girişi gerektirdiği için görsel olarak bakılmadı.
- Açık: gerçek fotoğraf mockup'ı (masa, ışık) değil, 3D kupa görüntüsü; daha gerçekçi görsel isterse İhsan Gemini ile elle yapmaya devam eder.

## 05.12.2026 — Kargo varsayılan PTT; takip bağlantısı ptt.gov.tr (PR #135)
- Neden: Kargoların hepsi PTT ile gidiyor. Sahip, panelde firmanın varsayılan PTT olmasını ve takip bağlantısının PTT sorgusunu açmasını istedi; KB koduyla sipariş takibinden de aynı bağlantı olmalı.
- Ne:
  - Panel kargo formunda firma "PTT Kargo" olarak dolu geliyor; takip numarası büyük harfe çevriliyor ve boşluksuz kaydediliyor.
  - PTT için bağlantı boş bırakılırsa müşteri sayfasında "Kargoyu takip edin" ptt.gov.tr'yi açıyor. Basınca takip numarası panoya kopyalanıyor ve "kutuya yapıştırıp Sorgula'ya basın" açıklaması çıkıyor.
  - Aynı kutu hem `/siparis/[token]` hem `/siparis-takip?kod=KB…` sayfasında (ortak `Shipment`).
  - "Müşteriye haber ver" WhatsApp mesajına firma ve takip numarası eklendi.
  - Bot: `/kargo KB… KP…` yazılabiliyor; firma yazılmazsa PTT.
- Nasıl: `lib/kargo.ts` (`DEFAULT_CARRIER`, `trackingUrl`, `normalizeTrackingNo`, `isPtt`), `TrackingPanel.tsx`, `OrderTracking.tsx`, `parseCargo`.
  - Önceden sorgulanmış PTT sayfası açılamıyor: ptt.gov.tr sorguyu bot doğrulamasıyla yapıyor ve adresten takip numarası almıyor (denendi: `gonderitakip.ptt.gov.tr/Track/Verify?q=` ana sayfaya yönleniyor). Doğrulama aşılmaya çalışılmadı.
- Doğrulama: jest (kargo, bot-utils, bot), tsc, lint; yerelde sahte siparişle iki sayfada 360px görüldü, test siparişi silindi.
- Açık / dikkat: PTT ileride numara parametresi kabul ederse yalnız `trackingUrl` değişir.

## 05.12.2026 — Havale / EFT ile ödeme, dekont ön kontrolü (PR #134)
- Neden: Ödemeler IBAN'a havale / EFT ile alınacak. Sahip, sipariş sonrası ekranda IBAN ile ödeme, zorunlu dekont, dekontun otomatik ön kontrolü ve Telegram bildirimi istedi.
- Ne:
  - Sipariş sayfasında (`/siparis/[token]`, sipariş verilince açılan ekran) "Havale / EFT ile ödeme" kartı var. Alıcı, IBAN, banka, tutar ve açıklama (sipariş kodu) gösteriliyor; her birinin "Kopyala" düğmesi var.
  - Müşteri şimdi ya da önizleme onayından sonra ödeyebiliyor.
  - "Ödemeyi yaptım" düğmesi: gönderen adı ve dekont (PDF ya da fotoğraf) zorunlu.
  - Dekont sunucuda okunuyor ve şunlar kontrol ediliyor: alıcı IBAN bizim mi, tutar kalan tutarla tutuyor mu, tarih siparişten sonra mı, açıklamada sipariş kodu var mı, dekont daha önce kullanıldı mı (dosya parmak izi ve işlem/sorgu numarası).
  - Sahtecilik işaretleri de kontrol ediliyor: düzenleme programı izi, PDF'e sonradan eklenen kayıt, oluşturulduktan sonra değiştirilmesi, okunabilir yazı olmaması, ekran görüntüsü ya da fotoğraf olması. Bunlar kanıt değil, şüphe sinyali; dekontu otomatik onaylatmazlar, elle kontrole düşürürler.
  - Müşteri mesajları:
    - Eksik tutar: "X₺ eksik"; kalan tutar gösteriliyor, yeni dekont istenebiliyor.
    - Fazla tutar: "X₺ fazla, iade için WhatsApp'tan yazın".
    - IBAN farklı: IBAN uyarısı.
    - Şüphe ya da fotoğraf: "ekibimiz kontrol edecek". Sahtecilik işaretleri müşteriye söylenmiyor.
  - Telegram grubuna "KB… ödeme bildirdi, X₺" gidiyor. Kontrol temiz değilse mesaja "ELLE KONTROL" ve nedenleri ekleniyor; açıklamada kod yoksa bu da yazılıyor. Kartta "Ödendi olarak onayla" düğmesi var. Gönderen adı ve dekont gruba gitmiyor.
  - Panelde sipariş ayrıntısında "Ödeme" kartı var:
    - ödenecek tutar ve değiştirme;
    - 45 adetten fazla siparişte tutar girilince müşteri kartı açılıyor;
    - dekontlar, kontrol sonucu ve nedenler, dekontu açma;
    - tek tuşla onay ya da onayı geri alma.
- Nasıl:
  - Kurallar saf ve testli `lib/odeme.ts` dosyasında. Sunucu tarafı `lib/odeme-sunucu.ts` (`reportPayment`, `confirmPayment`, `setPayDue`).
  - PDF okuma `lib/odeme-dekont.ts` içinde, `unpdf` (pdf.js) ile, sunucuda; dekont dış servise gönderilmiyor. `next.config.js` içinde `unpdf` paketlenmeden yükleniyor.
  - Sipariş belgesine `payDue`, `payments`, `paidAt`, `paidBy` alanları eklendi.
  - Tekrar kullanım kayıtları `odeme_dekontlari` koleksiyonunda tutuluyor (yalnız parmak izi özetleri ve sipariş kimliği).
  - Dekontlar sipariş fotoğraflarıyla aynı kapalı depoda duruyor ve 30 gün sonra onlarla birlikte siliniyor. Müşteri görünümüne (`customerView`) dekont, gönderen ve işaretler gitmiyor.
  - Otomatik "Ödendi" kararı yalnız banka hareketiyle eşleşince verilecek; o adım için `confirmPayment(token, 'banka')` hazır.
  - IBAN, alıcı adı ve banka adı depoda değil, sunucu `.env` dosyasında: `PAYMENT_IBAN`, `PAYMENT_NAME`, `PAYMENT_BANK`. Bunlar yoksa kart görünmüyor.
  - Gizlilik metnine dekont satırı eklendi.
- Doğrulama:
  - `__tests__/lib/odeme.test.ts` 17 test; bot testine ödeme düğmesi eklendi. Tüm jest testleri, lint ve build geçti.
  - Geliştirme sunucusunda (Telegram kapalı, sahte IBAN, sahte sipariş) şunlar denendi: 360px'te taşma yok, eksik tutar, aynı dekontun tekrar yüklenmesi ve fazla tutar.
  - Production derlemesinde temiz dekont uçtan uca denendi. Test siparişi, dekont kayıtları ve dosyalar silindi.
  - Panel kartı yerelde görülmedi (yönetici girişi gerekiyor).
- Açık / dikkat:
  - Banka bildirim e-postasının bağlanması sonraki iş. KB kodu ve tutarla eşleşince `confirmPayment(…, 'banka')` çağrılacak.
  - Tutar okuma, etiketli ("Tutar", "İşlem Tutarı") ve sipariş tutarına eşit sayıyı tercih ediyor. Gerçek banka dekontlarıyla ilk haftalarda gözden geçirilmeli; bankaya özel kalıp gerekebilir.

## 05.12.2026 — Penguen, Takvim, Çizgi dostlar şablonları; Dini ve Motivasyon büyüdü; takvim aracı
- Neden:
  - Sahip şu şablonları istedi:
    - Penguen: meme, komik, sevgili.
    - Çizgi film karakterleri.
    - Kupaya basılacak, günleri işaretlenebilen takvimler.
    - İslami içerik: zevc/zevce, İnşirâh ve Duhâ sureleri, Kâbe, Kudüs, Mescid-i Aksa, Ayasofya ve bunların gerçek fotoğrafları.
    - Motivasyon: "İnsan için ancak çalıştığının karşılığı vardır".
- Ne:
  - Yeni gruplar:
    - **Penguen** (`pgn`, 26 şablon).
    - **Takvim** (`tkv`, 15 şablon).
    - **Çizgi dostlar** (`czg`, 14 şablon).
  - Dini grubuna 29 şablon eklendi (`dn2`):
    - Zevcem / zevcim.
    - Rûm 21, Bakara 187, Furkân 74.
    - İnşirâh ve Duhâ: tam sure (iki sütun), okunuş, Diyanet meali, tek ayetler.
    - Kutsal mekân çizimleri.
    - Lale ve geçme yıldız süsleri.
  - Motivasyon grubuna 9 şablon eklendi (`mtv2`): Necm 39 ve emek atasözleri.
  - Tasarım ekranında takvim seçilince araç çubuğunda **Takvim** çıkıyor. Bu araçla:
    - bir ay ya da bütün yıl seçiliyor;
    - aylar ve yıllar arasında geçiliyor;
    - günlere dokunarak işaret konuyor (kalp, daire ya da yıldız);
    - işaretler temizleniyor.
  - "Hazır tasarımlar"a **Kutsal mekânlar** kategorisinde 6 fotoğraflı şablon eklendi: Kâbe, Mescid-i Haram, Mescid-i Nebevî, Kubbetü's-Sahra, Mescid-i Aksa, Ayasofya. Panelden (`/admin/konfigurator`) yönetiliyor.
- Nasıl:
  - **Takvim tek bir boyanabilir şekil (`kt`).** Ay, yıl, işaret ve günler şeklin adında durur. Böylece editör, 3B kupa, sepet ve 2400px baskı dosyası aynı takvimi çizer.
    - Ad biçimi: `takvim-2027-02-kalp-14` ya da `takvimyil-2027-kalp-0214`.
    - Ayrıştırma ve ad üretimi: `lib/tasarim/takvim.ts`.
    - Çizim: `lib/tasarim/sekiller.ts` (`drawCalendar`).
    - Panel: `components/tasarim/panel/TakvimPaneli.tsx`.
    - Ad 80 harfi geçmesin diye işaret sınırı var: ayda 20, yılda 11 gün.
  - Yeni `kt` şekilleri: `kabe`, `kubbetus-sahra`, `mescid-i-aksa`, `ayasofya`, `yesil-kubbe`, `sultanahmet`, `lale`, `yildiz-gecme`, `onlu-yildiz`. Kayıtlı siparişler bunları adıyla çağırır; ad değiştirilmez, şekil silinmez.
  - Takvim şablonları açıldığı ayı gösterir. Sevgililer Günü, Anneler Günü ve Babalar Günü yaklaşan yılı gösterir.
  - **Bilinen çizgi film karakterleri kullanılmadı.** Tom ve Jerry gibi karakterlerin adı, görünüşü ve logosu telif ve marka hakkıyla korunur; baskılı satış hukuki risk taşır. Onların yerine sitenin kendi kedi-fare, köpek, ayıcık ve tilki çizimleriyle "Çizgi dostlar" grubu yapıldı.
  - **Fotoğraflar yalnız CC0 (kamu malı) lisanslı Wikimedia Commons görselleridir.** Lisansları Commons API ile denetlendi. Pinterest ve stok sitelerindeki görseller lisanssız olduğu için alınmadı. Fotoğrafçılar:
    - Bjelica (Kâbe).
    - LaachirDeeper (Mescid-i Haram).
    - Commons kullanıcısı آرمین (Yeşil Kubbe).
    - Gary Todd (Mescid-i Aksa).
    - Julian Lupyan (Ayasofya).
    - Kubbetü's-Sahra fotoğrafı da Commons'tan, CC0.
  - Fotoğraflar Cloudinary'de `karta-baski/hazir/` klasöründe. Kayıtlar `configurator_designs` koleksiyonunda; türü `sablon`, fotoğraf katmanı `n=-1`.
  - Arapça sure metni alquran.cloud'un "quran-simple" metninden alındı, mealler Diyanet'ten.
  - Vitrin: `lib/vitrin-sablon.json` yeni grup sırasına göre yeniden dizildi. Penguen, Takvim, Çizgi dostlar, Dini ve Motivasyon görselleri `tools/vitrin-uret` ile yeniden üretildi.
- Doğrulama:
  - Bütün yeni şablonlara düz önizlemede tek tek bakıldı; çakışan yazı ve çizimler düzeltildi.
  - Takvim aracı 360px telefon genişliğinde denendi: gün işaretleme, ay değiştirme ve yıllığa geçiş çalışıyor, yatay taşma yok.
  - Fotoğraflı hazır şablon tahtada ve 3B kupada denendi.
  - jest (939), lint, tsc ve build temiz.
- Açık / dikkat:
  - Hazır tasarımlar listesindeki kartlarda fotoğraf görünmüyor, yalnız yazılar görünüyor. Uygulayınca fotoğraf geliyor.
  - Vitrin görsellerindeki takvimler Aralık 2026'yı gösteriyor; ileride yeniden üretilmeli.
  - Yıllık takvimdeki rakamlar doğası gereği küçük.

## 05.12.2026 — Tasarım paylaşma; ana sayfa şablon şeridi askıya alındı (PR #132)
- Neden:
  - Sahip, tasarımın bir bağlantıyla paylaşılmasını istedi. Açan kişi tasarımı kendi cihazında kilitli görecek; isterse kilidi açıp üzerinde değişiklik yapabilecek.
  - Paylaşılan tasarım açılınca kupa, "Döndür"e basılmış gibi kendi kendine dönecek.
  - Sahip ayrıca ana sayfanın altındaki "Hazır şablonla başlayın" bölümünü yeni bir karar verene kadar gizlemek istedi.
- Ne:
  - `/tasarla` üst çubuğunda paylaş simgesi var. Tasarım ve fotoğrafları kaydediliyor; açılan pencerede bağlantıyı kopyala ve WhatsApp'ta gönder düğmeleri çıkıyor.
  - Bağlantı `/tasarla/<ürün>?paylasim=<kod>` biçiminde. Açan kişi yalnız dönen 3D kupayı görüyor; araçlar ve baskı alanı gizli, kendi cihazındaki taslağa dokunulmuyor.
  - "Kilidi aç ve düzenle" düğmesiyle tasarım o cihazın taslağı oluyor ve düzenlenebiliyor. Paylaşanın tasarımı değişmiyor.
  - Ana sayfadaki şablon şeridi `SHOW_TEMPLATE_STRIP = false` ile gizli; `/sablonlar` sayfası duruyor.
- Nasıl:
  - Saf kurallar: `lib/paylasim-turleri.ts` (`parseShare`, 24 karakterlik kod).
  - Sunucu: `lib/paylasim.ts`. Firestore koleksiyonu `tasarim_paylasimlari`, yalnız Admin SDK erişiyor (kurallarda eşleşme yok, istemci okuyamaz). Fotoğraflar Cloudinary'nin kapalı (`authenticated`) deposunda, `karta-baski/paylasim` klasöründe.
  - API: `POST /api/paylas` (10 dakikada IP başına 20), `GET /api/paylas/[kod]`, `GET /api/paylas/[kod]/foto?n=`. Fotoğraf kimlikleri dışarı verilmiyor.
  - İstemci: `lib/tasarim/paylas-istemci.ts`. Açılışta fotoğraflar cihazın IndexedDB'sine kaydediliyor, kilit açılınca düzenlenebilsin diye.
  - `Mug3D`'ye `autoSpin` eklendi. Kilitli görünümün stili `.std.is-locked` (`studyo.css`).
- Doğrulama:
  - jest 939/939 geçti (yeni `__tests__/lib/paylasim.test.ts`); build başarılı.
  - Yerelde uçtan uca denendi: şablonlu tasarım paylaşıldı, kilitli açıldı, Döndür basılı geldi. Kilit açılınca araçlar geri geldi ve taslağa yazıldı. Fotoğraflı paylaşım API ile denendi; fotoğraf kupada göründü.
- Açık / dikkat:
  - Paylaşımların süresi yok. Eski kayıtlar ve fotoğraflar için temizlik adımı yazılmadı.
  - Gizli sekmede IndexedDB kapalıysa fotoğraflar gösterilmeyebilir.

## 05.12.2026 — Lüks kulbu ikinci fotoğrafa göre düzeltildi; hazır tasarıma serbest kategori (PR #131)
- Neden:
  - Sahip, PR #130'daki kulbun fotoğraftaki kavisi ve çıkıntıyı vermediğini söyledi.
  - Sahip ayrıca Hazır Tasarımlar'a kendi kategori adını ekleyebilmek istedi.
- Ne:
  - Lüks kulbu ağza yakın, kısa bir üst kolla başlıyor. Dış üst köşede belirgin bir çıkıntı var. Dış bacak aşağı doğru eğik açılıyor (yamuk delik). Kulp daha kalın.
  - Hazır tasarım formundaki kategori listesinde artık "+ Yeni kategori ekle…" seçeneği var; serbest ad yazılabiliyor.
  - Daha önce kaydedilmiş özel kategoriler de listede çıkıyor.
- Nasıl:
  - `lib/mug3d.ts` `luksModel()`: Sahibin işaretlediği fotoğraftan (kulp sağda) eksen noktaları ölçüldü ve referans çerçevesine aynalanarak aktarıldı. Kol yükseklikleri render üzerinde fotoğraf oranlarına eşlendi: üst kol %12, alt kol %69. Yarıçap `m.r(33)`.
  - `components/ConfiguratorItemForm.tsx`: Kullanılmış kategoriler `configurator_designs` koleksiyonundan okunuyor. Yeni kategori metin kutusuyla giriliyor (en çok 40 karakter, boşluklar sadeleştiriliyor).
  - Sunucu ve vitrin zaten serbest kategori adı kabul ediyordu.
- Doğrulama:
  - jest 936/936 geçti; build başarılı; uygulama kodunda tip hatası yok.
  - Kulp, `/tasarla/luks-kupa` sayfasında iki açıdan gözle kontrol edildi.
  - Admin formu tarayıcıda denenmedi; giriş gerekiyor.
- Açık / dikkat: Kulp ölçüleri fotoğraftan gözle alındı.

## 05.12.2026 — Lüks Kupa kulbu referans fotoğrafa göre yeniden çizildi
- Neden: Sahip, PR #128'deki Lüks kulbunu beğenmedi. Kıvrımlar bozuktu ve kulbun ucu gövdeden geçip kupanın içine taşıyordu. Sahibin gönderdiği referans fotoğraftaki kulbun aynısı istendi.
- Ne: Lüks Kupa'nın 3D kulbu artık tek parça ve kalın. Üst kol gövdeden yatay çıkıyor, dış üst köşede hafif bir çıkıntı var. Dış bacak aşağı doğru dışa açılıyor (yamuk delik). Alt köşe yuvarlak, alt kol gövdeye yatay dönüyor. Kulbun ucu artık kupanın içinde görünmüyor.
- Nasıl:
  - `lib/mug3d.ts` `luksModel()`: Referans fotoğraftan (kulp solda) ölçülen tek bir boru.
  - Boyun parçaları ve küre başlıklar kaldırıldı; içe taşmanın sebebi bunlardı. Başlık yarıçapı iç duvarı (0,46) aşıyordu.
  - Yolun uçları `'none'` ile gövde içinde 0,48'de bitiyor, yani iç duvarın dışında kalıyor.
  - Alt bant yüksekliği 0,05; baskı alanı 6,5 cm olarak kalıyor.
- Doğrulama:
  - jest 936/936 geçti; `npm run build` başarılı.
  - Uygulama kodunda tip hatası yok. `__tests__` içindeki eski jest tip uyarıları önceden de vardı.
  - Kulp, `/tasarla/luks-kupa` sayfasında ön yüzden ve döndürülerek gözle kontrol edildi.
- Açık / dikkat: Ölçüler referans fotoğraftan gözle alındı. Fotoğraf depoda yok.

## 05.12.2026 — Ön yüz ile arka yüz yer değiştirdi
- Neden: Sahip, ön yüzün kupa sağ elle tutulurken karşıdakinin gördüğü yüz olmasını istedi. Arka yüz, içenin kendi gördüğü yüz olacak.
- Ne: Tasarım ekranında ön yüz artık kulp solda görünüyor; arka yüzde kulp sağda. 3D kupa, yüz düğmelerindeki kupa simgeleri ve ipuçları da buna göre çevrildi. İki yüzlü sepet görüntüsü de aynı kuralı izliyor.
- Nasıl:
  - `components/mug3d/scene.ts`: ön baskı 180°'ye, arka baskı 0°'ye alındı. `VIEWS` ve iki yüzlü görüntünün kesitleri buna göre değişti.
  - `lib/design-sides.ts`: `SIDE_HINTS`.
  - `components/tasarim/ikonlar.tsx`: `MugGlyph`, ön yüzde kulp solda.
  - `DesignEditor`: 3D'siz önizlemede ön yüz aynalı gösteriliyor.
  - Kayıtlı veri değişmedi: `front` / `back` alanları ve baskı dosyaları aynı.
- Doğrulama: jest 936, tsc, build geçti. `/tasarla/luks-kupa` ekranında ön (kulp solda, baskı karşıda) ve arka (kulp sağda) yüze bakıldı.
- Açık / dikkat:
  - Bu değişiklikten önce verilen siparişlerde müşteri ön yüzü kulp sağdayken görerek tasarladı. Üretimde "Ön yüz" artık karşıdan görünen tarafa basılmalı; eski açık siparişlerde müşterinin gördüğü önizlemeye bakılmalı.
  - Ana sayfa vitrini ve `/sablonlar` görselleri kulp sağda kaldı; istenirse ayrıca çevrilir.

## 05.12.2026 — Lüks Kupa ve Kahve Fincanı 3D modelleri yeniden yapıldı
- Neden: Kullanıcı iki modeli fazla basit buldu. Ürün görselleri için üreticinin (Yaprak Seramik) sayfalarını gösterdi.
- Ne:
  - Lüks Kupa: yamuk kulp (dış bacak aşağı doğru açılır, alt dış köşe sivri), daha kalın kulp, gövdeye bağlanan kısa beyaz boyunlar.
  - Kahve Fincanı: alçak ve geniş gövde, alt kenar yuvarlak, kalın köşeli dikdörtgen kulp.
- Nasıl:
  - İki model de üreticinin yandan çekilmiş ürün fotoğrafından ölçüldü (`measure`).
    - Lüks: 900 × 1200 px, gövde 93–630 px.
    - Kahve: 2400 × 3200 px, gövde 636–1710 px.
  - Kulp orta çizgisi ve kalınlığı fotoğraftan alındı.
  - Lüks'ün beyaz boyunları ayrı `plain` boru parçaları olarak eklendi.
  - Boy / çap ve baskı alanı yine `REAL_SIZES` ile gerçek ölçüye esnetiliyor (Lüks 7,5 × 8 cm, Kahve 5,5 × 8 cm).
- Doğrulama: jest 936, tsc, build geçti. İki model `/tasarla` ekranında iki açıdan ve renkli kulpla kontrol edildi.
- Açık / dikkat: Kulp kesiti yuvarlak boru. Fotoğraftaki kare kesitli kulp (Kahve) bu yüzden biraz daha yumuşak görünüyor.

## 05.12.2026 — Pro Kupa çapı üreticiye göre 8 cm
- Neden: Kullanıcı üreticinin (Yaprak Seramik) Pro Kupa ürün özelliklerini gösterdi: 9,5 cm yükseklik, 8 cm ağız çapı, 300 ml.
- Ne: Bizde 8,2 cm olan çap 8 cm oldu. Hem 3D model ve tasarım alanı (`REAL_SIZES.pro`) hem ürün açıklaması ("Ağız çapı: 8 cm") değişti.
- Doğrulama: jest 936, tsc, build geçti; açıklama Firestore'dan geri okundu.

## 04.12.2026 — Pro Kupa baskı alanı araştırıldı (veri, kod yok)
- Neden: Pro Kupa açıklamasında 8,5 × 20 cm yazıyordu, tasarım ekranı ise 5,5 cm kullanıyordu. Kullanıcı internetten araştırılıp düzeltilmesini istedi.
- Ne: Açıklama "beyaz kupada 8,5 × 20 cm; renkli kupalarda alttaki renkli bandın üstünde 5,5 × 20 cm" oldu.
- Nasıl:
  - Üretici Yaprak Seramik'in Pro Kupa sayfası bizimkiyle aynı ürün: oval kulp, renkli alt bant. Ölçü olarak 9,5 cm yükseklik, 8 cm ağız çapı ve 300 ml veriyor; baskı alanı yazmıyor.
  - Ürün fotoğraflarından ölçüldü:
    - Renkli modellerde alttaki yaklaşık 3,5 cm boyalı, üstteki beyaz kısım yaklaşık 6 cm. Ağız payı düşülünce 5,5 cm baskı kalıyor.
    - Beyaz model tamamen beyaz; düz duvar yaklaşık 9 cm, 8,5 cm baskıya yetiyor.
- Doğrulama: Firestore'dan geri okundu; fiyat satırları aynı.
- Açık / dikkat: Tasarım ekranı (`REAL_SIZES.pro`) her renkte 5,5 cm kullanıyor. Beyaz seçilince 8,5 cm'ye çıkması için baskı alanının renge bağlı olması gerekir; bu yapılmadı.

## 04.12.2026 — Bütün bardakların açıklamasına baskı alanı yazıldı (veri, kod yok)
- Neden: Kullanıcı bulunan ölçülerin bütün bardakların teknik özellik satırlarına yazılmasını istedi.
- Ne: 18 ürünün hepsinin açıklamasında artık "Baskı alanı" satırı var.
  - Eklenenler: Lüks 6,5 × 20; Kahve Fincanı 4,5 × 20; Latte 5,8 × 20; Seramik Kahve 5,8 × 20; Sihirli 8,5 × 20; Büyük Beyaz 8,5 × 20; Tabaklı 5,5 × 13; Porselen Kahve 6 × 17 cm.
  - Karizma: yükseklik 9,5 cm, çap 8 cm, 325 ml ve 6 × 20 cm baskı eklendi.
  - Zaten yazılı olanlar değişmedi.
- Nasıl:
  - Firestore `products` açıklamalarına Admin SDK ile yazıldı. Satır "Yükseklik" satırının hemen arkasına eklendi.
  - Fiyat satırlarına dokunulmadı. `updatedAt` sayı (ms) olarak yazıldı.
  - Önceki açıklamalar scratchpad'e yedeklendi; depoya girmez.
- Doğrulama: Firestore geri okundu. 18 üründe baskı satırı var, hiçbir eski satır silinmemiş.
- Açık / dikkat:
  - Pro Kupa açıklamasında 8,5 × 20 cm yazıyor. Tasarım ekranı ise baskıyı renkli alt bandın üstünde 5,5 cm'de tutuyor. Hangisinin doğru olduğu sahibine sorulmalı.
  - Latte, Seramik Kahve ve Kahve Fincanı değerleri tahmini; tedarikçiden teyit edilmeli.
  - Ürün sayfası önbelleği (1 saat) yüzünden yeni satırlar sitede gecikebilir. Admin panelinden bir ürünü kaydetmek önbelleği hemen yeniler.

## 04.12.2026 — Kalan altı kupanın baskı alanı (Lüks, Kahve, Latte, Pro, Seramik Kahve, Karizma)
- Neden: Kullanıcı tedarikçide olmayan modellerin baskı ölçülerinin internetteki güvenilir kaynaklardan, ürün görselleri karşılaştırılarak bulunmasını istedi.
- Ne: Altı modelin baskı alanı artık cm ölçüsüne dayanıyor. Yüz başına en hepsinde 10 cm (toplam 20 cm). Yükseklikler: Lüks 6,5; Karizma 6; Latte 5,8; Seramik Kahve 5,8; Pro 5,5; Kahve Fincanı 4,5 cm.
- Nasıl: `REAL_SIZES` (`lib/mug3d.ts`) içine `print` ve kaynak notu eklendi.
  - Karizma: bayi açıklaması (Karizma Sapı ve İçi Siyah Kupa KSAN202: 9,5 × 8 cm, baskı 6 × 20 cm). Ürün görseli bizimkiyle aynı: siyah kulp, siyah iç, kabartmalı alt bant.
  - Lüks: aynı ölçüdeki (7,5 × 8 cm) Lüks Kupa için bayi cevabı, 6,5 × 20 cm.
  - Krem serinin üreticisi büyük olasılıkla Yaprak Seramik (kategori adları ve renkler aynı). Ancak baskı alanı yayınlamıyor; boy / çap ölçüleri bizimkiyle tutuyor.
  - Latte ve Seramik Kahve: kaynak bulunamadı. Aynı ölçüdeki Lüks Kupa değeri (6,5 × 20) kullanıldı, düz duvara göre 5,8'e kısaldı.
  - Kahve Fincanı: kaynak bulunamadı; gövde boyuna göre 4,5 × 20 cm.
  - Pro: alt kısmı renkli bant; baskı yalnız üstteki beyaz bölüme gidiyor, 5,5 cm.
- Doğrulama:
  - jest 936 test, tsc, build geçti.
  - Altı model `/tasarla/<slug>?sablon=trd-5` ile ekranda kontrol edildi; konsol hatası yok.
- Açık / dikkat:
  - Kaynak notunda "tahmini" yazan Latte, Seramik Kahve ve Kahve Fincanı ölçüleri tedarikçiye sorulup düzeltilmeli.
  - Bu altı modelde baskı alanının oranı değişti: eski tasarımlar biraz kayabilir.

## 04.12.2026 — Latte Fincanı tedarikçi eşleşmesi kaldırıldı
- Neden: Kullanıcı, Latte Fincanı'nın tedarikçideki T Kupa'dan farklı bir ürün olduğunu söyledi.
- Ne: Latte'nin baskı alanı yeniden fotoğraftan ölçülen haline döndü; boy / çap katalog açıklamamızdan (7,5 × 8 cm).
- Doğrulama: jest, build.

## 04.12.2026 — 3D kupalar ve baskı alanı tedarikçi ölçülerine göre
- Neden: Kullanıcı modellerin fotoğraftan tahmin edilen ölçüleri yerine tedarikçinin (teknofinal.com) verdiği gerçek ölçüleri istedi.
- Ne: 17 modelin boy / çap oranı gerçek ölçüde; 13 modelde (`buyuk`, `sihirli`, `tabakli`, `porselen`, `motto`, `afilli`, `elegance`, `bella`, `takim`, `set`, `halka`, `emaye`) baskı alanı tedarikçinin baskı ebadına göre. Tasarım ekranındaki alanın oranı, 3D baskı, sepet görüntüsü ve admin 2400 px dosyası birlikte değişti. Fotoğraf netlik uyarısı artık kupanın gerçek çapıyla hesaplanıyor.
- Nasıl: `lib/mug3d.ts` içinde `REAL_SIZES` (cm, kaynak ürün adıyla) ve `fitToSize`: fotoğraftan ölçülen model boy / çap oranına esnetilir (kulp, profil, taban, bant yükseklikleri aynı katsayıyla). Baskı ebadı kupayı saran toplam endir; iki yüze bölünür (yüz başına en / yarıçap = açı). Baskı düz duvara sığmazsa kısaltılır, gövdede ortalanır (Bella 8,5 → 7,4 cm, Elegance 4,5 → 4,3, Tabaklı 5,5 → 5,1). Eşleştirme ürün fotoğrafları yan yana konarak yapıldı: Porselen Kahve Fincanı ↔ Nescafe Fincanı, Tabaklı ↔ tekli Türk kahvesi fincanı, Kahve Fincan Seti ↔ Türk Kahvesi Fincan Takımı 6'lı, Büyük Beyaz ↔ Promosyon Beyaz Porselen Kupa.
- Tedarikçide karşılığı yok: Lüks Kupa, Kahve Fincanı, Latte Fincanı, Pro Kupa, Seramik Kahve Fincanı (krem gövdeli seri) ve Karizma. İlk beşinde boy / çap kendi katalog açıklamamızdan, baskı alanı fotoğraftan ölçülen haliyle; Karizma hiç değişmedi.
- Doğrulama: jest 935/935 (yeni: gerçek ölçü, baskı ebadı, kısaltma testleri), eslint; 18 modelin `/tasarla/<slug>?sablon=trd-5` ekranında 3D ve baskı alanı göz kontrolü, konsol hatası yok.
- Açık / dikkat: Baskı alanı oranı değiştiği için önceden kaydedilmiş tasarımlar (sepet, sipariş) yeni oranla yeniden yerleşir: yazı ve şekil alanda kalır ama konum ve boyut biraz kayabilir (en çok Emaye ve Halka). Açık siparişlerin baskı dosyası müşteriye gösterilen önizlemeyle karşılaştırılmalı. Krem seri ve Karizma için tedarikçi bilgisi sahiplerden istenebilir.

## 04.12.2026 — Sepette PDF alanı küçültüldü
- Neden: Kullanıcı telefonda PDF kartının ekranı kapladığını, metnin fazla olduğunu söyledi.
- Ne: Kart tek satırlık şerit oldu: küçük PDF simgesi, "Hazır PDF ekleyin", altında "İsteğe bağlı"; şeridin tamamı tıklanır, sürükle-bırak sürüyor. "Kaliteyi artır" açıklaması tek cümleye indi.
- Doğrulama: 375 px'te şerit 192×49 px, taşma yok; tsc temiz.

## 04.12.2026 — Kargo kademeleri: 1–9 adet 89₺, 10–20 adet 120₺, 21–45 adet 190₺
- Neden: Kullanıcı kargo ücretini adede göre üç kademeye çevirdi ("hepsini güncelle").
- Ne: Sepet, sipariş kaydı (`shippingFee`), blog (veritabanında 6 yazı), SSS (`lib/faq.ts`), blog taslak şablonları ve kullanım şartları yeni kademeleri yazıyor. 45 adetten fazlasında sepette kargo "WhatsApp’ta belirlenir", toplamın yanında "+ kargo" görünür ve siparişe `shippingFee` yazılmaz.
- Nasıl: Kural tek yerde, `lib/kargo.ts` (`SHIPPING_TIERS`); `shippingFee` 45 üstünde null döner. Kullanıcının "9-20" aralığı 10–20 olarak alındı (9 adet 89₺ diliminde). Blog metinleri tam metin değişimiyle, önce kuru deneme; önceki hal İndirilenler'de JSON yedek.
- Doğrulama: Kargo testi sınırları (9/10/20/21/45/46) denetliyor; 1821 test ve tsc temiz. Veritabanında eski kargo cümlesi kalmadı.
- Açık / dikkat: 45 adet üstü kargo ücreti kullanıcı tarafından belirtilmedi; WhatsApp'ta belirlenir diye bırakıldı.

## 04.12.2026 — Blog kargo bilgisi, kurumsal fatura kaldırıldı, sepette PDF kartı
- Neden: Kullanıcı blog yazılarındaki kargo bilgisinin yeni kurala (1–4 adet 89₺, 5+ 190₺) göre güncellenmesini, sepetteki "Kurumsal fatura istiyorum" seçeneğinin kaldırılmasını ve PDF ekleme bağlantısının dikkat çekici, açıklamalı bir alana dönüşmesini istedi.
- Ne: Sepette kurumsal fatura kutusu ve alanları yok (eski siparişlerdeki fatura bilgisi panelde görünmeye devam eder). PDF alanı kesik çizgili mavi kart: belge çizimi (`PdfUploadArt`), "Hazır baskı dosyanız var mı?" başlığı, açıklama, sınırlar ve "PDF yükleyin" düğmesi; sürükle-bırak da çalışır. Veritabanında 6 blog yazısının kargo cümlesi güncellendi (4'ü yayında: kupa-baski-fiyatlari, 45-adet-ve-uzeri-toplu-kupa, teslimat-adresi-ve-hediye-gonderimi, kupa-siparisi-adim-adim; 2'si yayında olmayan yılbaşı yazısı). Koddaki metinler: `lib/faq.ts`, `lib/blog-topics.ts`, `lib/blog-draft.ts`, kullanım şartları.
- Nasıl: Blog güncellemesi tam metin değişimiyle, önce kuru deneme sonra yazma; değişen yazıların önceki hali yerel İndirilenler klasöründe JSON yedek. Sipariş notu örneğindeki "fatura" kelimesi çıkarıldı.
- Doğrulama: 1821 test, tsc, lint, build geçti; sepet kartı yerelde görüldü, 360 px'te taşma yok. Veritabanı sonrası tarama yeni cümleleri gösterdi.
- Açık / dikkat: 45 adet yazısında "Fatura kurumsal mı kesilecek?" soruları duruyor (yalnız sepetteki alan kaldırıldı; kurumsal fatura kesilip kesilmeyeceği sahiplere sorulmalı).

## 04.12.2026 — Kargo ücreti, PDF baskı dosyası, fotoğraf kalitesi, "iki yüz aynı fiyat" notu
- Neden: Kullanıcı istedi: iki yüze baskının aynı fiyat olduğu tasarım ekranında yazsın; sepette kargo ücreti görünsün (1–4 adet 89₺, üstü 190₺); müşteri isterse baskı için PDF gönderebilsin; fotoğraflar en yüksek kalitede gelsin, gerekirse "kaliteyi artır" seçeneği olsun.
- Ne: Tasarım ekranında "Arka yüz ekle · aynı fiyat" rozeti ve Kupa panelinde not. Sepette ürün tutarı + kargo + toplam, kargo kuralı ve "iki yüz aynı fiyat" açıklaması. Her sepet satırında "Hazır baskı dosyanız varsa PDF ekleyin" (satır başına 2 PDF, 10 MB). Fotoğrafı 2000 px'ten küçük satırda "Kaliteyi artır" kutusu (varsayılan işaretli). Sipariş sayfasında toplam kargoyla birlikte, admin siparişte "Kargo ücreti" satırı, kalemde "PDF baskı dosyası" rozeti ve "PDF'i indir" düğmesi.
- Nasıl: Kargo kuralı `lib/kargo.ts` (`shippingFee`), siparişte `shippingFee` alanı olarak saklanır (`total` ürün tutarı olarak kaldı, muhasebe etkilenmez). PDF: sepet satırında `pdfs` (IndexedDB kimlikleri, `components/cart/SatirEkleri.tsx`), siparişte `pdfCount` / `pdfs`, yükleme türü `pdf`; Cloudinary'de `raw` + `authenticated` (`uploadPrivateFile`). Hesap PDF teslimini kapattığı için imzalı adres 401 veriyor; dosya imzalı indirme API'siyle (`privateDownloadUrl`) `/api/siparis/[token]/belge` üzerinden akar. Silme ve 30 gün temizliği `raw` türünü de siler. Kalite: `prepareUpload` artık 7,75 MB'a kadar dosyaya hiç dokunmuyor (önce 4 MB üstü 3000 px / %90'a küçülüyordu); büyük olan 4500 px, %95 ile sınıra sığdırılır. "Kaliteyi artır" (`lib/foto-kalite.ts`) küçük fotoğrafı adım adım (en çok 2 kat) 3000 px uzun kenara büyütür, keskin maske uygular; sipariş gönderilirken çalışır, satıra `enhance` yazılır. Tasarım yeniden kaydedilince satırın PDF'leri ve kalite tercihi korunur (`upsertLine`). Sınır sabitleri `lib/cart-schemas.ts`'te (ana sayfa paketine zod girmesin diye).
- Doğrulama: `__tests__/lib/kargo-pdf-kalite.test.ts` (8 test) dahil 1821 test geçti; `tsc` ve lint temiz; `npm run build` geçti. Cloudinary'de raw/authenticated yükleme, indirme API'si ve silme deneme PDF'iyle denendi (sonra silindi). Yerelde: tasarımdan fotoğraflı satır sepete eklendi, kalite kutusu 900 px için çıktı, PDF eklendi, 1 adette kargo 89₺, 5 adette 190₺; büyütme tarayıcıda 900×700 → 3000×2333 (≈1,7 sn), büyük fotoğrafa dokunmadı; 360 px'te taşma yok.
- Açık / dikkat: Uçtan uca gerçek sipariş (PDF'in sunucuya yüklenip admin'den indirilmesi) canlıda denenmedi; ilk PDF'li siparişte admin'den indirme kontrol edilmeli. Kargo ücreti blog/SSS metinlerinde geçmiyor ("teklifte belirtilir" yazan yazılar var). Büyütme klasik (yapay zekâsız) yöntemdir; çok küçük fotoğrafta mucize yapmaz.

## 04.12.2026 — Emaye 3D gövde ve kulp düzeltmesi
- Neden: Canlı editörde Emaye Kupa'nın 3D modeli düzgün değildi; gövde yan yüzeyinde çıkıntı görünüyor, gövde konik duruyordu, kulp ince kalıyordu.
- Ne: Gövde düz duvarlı silindir oldu; alt kenar yuvarlak (taban yarıçapı 0.4, duvar 0.5), üst kısım ağız dudağına kadar dik iniyor. Kulp biraz kalınlaştı (yarıçap 36/900).
- Nasıl: `lib/mug3d.ts` `emaye()` içinde profil elle bir eğri yerine çeyrek elips (9 nokta) + düz duvar olarak yeniden yazıldı. Profilin en üst noktası artık ağız yüksekliğine (`m.height - 0.021`) kadar geliyor; önceki 0.8 değeri ile ağız arasında adım oluşuyordu (yan yüzeydeki çıkıntının olası nedeni). Taban yüksekliği (`rise`) 0.1'de tutuldu; 0.12 yapılınca baskı alanı testi bozuluyor.
- Doğrulama: `npx jest __tests__/mug3d.test.ts` 95/95; uygulama kaynağında `tsc --noEmit` ve eslint temiz. `/tasarla/emaye-kupa` yerelde açıldı: ön görünümde düz gövde ve siyah dudak halkası, yan görünümde çıkıntı yok.
- Açık / dikkat: Referans fotoğraflar bu oturumda yok; şekil ekran görüntüsündeki işaretlere göre ayarlandı. Canlıda büyük ekranda son bir göz gerekli.

## 04.12.2026 — Son eklenen ürünlere AI görselleri, Karizma taban/kulp, Emaye 3D ve özellikleri
- Neden: Son eklenen ürünlerin (KB-012–KB-018) mağazada yeterli görseli yoktu; her ürünün ilgili rengi için 6 görsel istendi. Karizma 3D'sinde taban düz ve kulp referanstan farklıydı. Emaye Kupa (KB-018) için teknik özellik, 3D model ve görseller istendi.
- Ne: Gemini (tarayıcıda) ile referans fotoğraftan 6 görsel: 1. saf beyaz ürün; 2–6. mutfak, kafe, masa, hediye, bahçe sahneleri. Baskısız. Görseller Cloudinary `karta-baski/urunler/` klasörüne yüklendi ve ürüne eklendi (renkli ürünlerde renk girişine, diğerlerinde `images` başına).
- Nasıl: KB-018 için 6 görsel tek sohbette üretildi, `scratchpad\gen` içine JPEG'e çevrilip kontrol tablosuyla incelendi, `attach.cjs` ile eklendi. Emaye teknik özellikleri Teknofinal'in siyah kulplu enamel kupa sayfasından (SKUPA40SI-1: 8 cm yükseklik, 9 cm çap, 5×20 cm baskı, 300 ml, kutulu, koli 36) alındı; açıklamaya yalnız özellik satırları yazıldı, fiyata dokunulmadı. `updatedAt` sayı (Date.now) olarak yazıldı. Emaye 3D: lib/mug3d.ts `emaye()` (finish accent, siyah iç ve kulp, düz gövde), NAMES'e 'emaye kupa', testlere EMAYE KUPA. Karizma: taban bump map ile çukurlu (golf topu) doku (`dimples: true`, components/mug3d/scene.ts `dimpleTexture`), kulp alt bağlantısı referansa göre yukarı alındı.
- Doğrulama: `npx jest __tests__/mug3d.test.ts` 95/95; `tsc --noEmit` uygulama kaynağında hata yok (test dosyalarındaki eski jest tip hataları bu işle ilgisiz). /tasarla/karizma-kupa ve /tasarla/emaye-kupa yerelde açıldı, konsol hatası yok. Karizma çukurları bu önizleme boyutunda net seçilmedi; canlıda ve büyük ekranda ayrıca bakılmalı.
- Açık / dikkat: (1) KB-013 bahçe sahnesi, önceki kayıtta eksik görünüyordu; durumu canlıda kontrol edin. (2) Emaye özellikleri Teknofinal'in siyah kulplu kupasından; KB-018'in birebir aynı ürün olduğu tedarikçi kodu ile teyit edilmedi. (3) Gemini kotası dolarsa mevcut oturumlar kullanıldı; yeni hesap açılmadı. (4) Canlı sayfa 1 saat önbellekten eski görünebilir; admin kaydı önbelleği temizler.

---

## 04.12.2026 — Karizma Kupa için 3D model eklendi (KB-017)
- Neden: Yeni eklenen Karizma Kupa (KB-017) tasarım ekranında 3D görünmüyordu; kullanıcı 3D model ve teknik özellik istedi.
- Ne: Beyaz gövde, siyah iç yüzey, siyah kulp ve gövdeden içeri çekilmiş siyah alt bant. Varsayılan renk siyah.
- Nasıl: Ürün fotoğrafı (1500 px) ölçüldü; gövde çapı 840 px, rim merkezi 318 px, taban merkezi 1270 px. lib/mug3d.ts: karizma() (finish accent + band + profile), NAMES, MUG_MODELS. Yeni alan MugModel.defaultColor (renk adı boşken varsayılan renk). mugPalette accent case: band alanı yalnız modelin bandı varsa aksan renginde. components/mug3d/geometry.ts paintHandle: accent+band modellerde üst kısım kulp rengi.
- Doğrulama: npx jest __tests__/mug3d.test.ts (92/92), tsc ve eslint temiz; yerelde /tasarla/karizma-kupa ekranında 3D görünüm kontrol edildi (beyaz gövde, siyah iç, kulp ve alt bant).
- Açık / dikkat: (1) Teknik özellikler yazılmadı: Teknofinal'de Karizma yok, arama sonucu boş; web aramasında da güvenilir ölçü bulunamadı. Ürün ml/ölçüsü sahibinden ya da fiziksel örnekten alınmalı. (2) Kulp fotoğraftaki gibi solda; 3D görünümde model kuralına göre sağda. (3) Alt bant düz siyah; fotoğraftaki dokulu desen yok.

---
## 04.12.2026 — KB-012..016 ve Afilli/Motto teknik özellikleri (veri, PR yok)
- Neden: Kullanıcı son 5 ürünün (KB-012..016) ve diğer ürünlerin teknik özelliklerinin tedarikçi Teknofinal'e göre girilmesini istedi.
- Ne: KB-012..016 açıklamalarına özellik satırları yazıldı (boştu). KB-009 Afilli ve KB-010 Motto özellik satırları tedarikçiyle güncellendi; fiyat blokları aynen kaldı. Sonradan KB-002 Pro Kupa özellik satırları (çap 8,2 cm, baskı alanı 8,5 × 20 cm) Premium kutulu kupa ile eşlenerek güncellendi. Fiyat alanlarına hiç dokunulmadı (doğrulandı).
- Nasıl: Teknofinal ürün sayfalarından ölçü ve hacim okundu; metinler kendi cümlelerimizle yazıldı, tedarikçi görseli kullanılmadı. Yazım Firestore products belgelerine Admin SDK ile yapıldı (kod değişikliği yok). Önceki açıklamalar yedeklendi (scratchpad, depoya girmez).
- Doğrulama: Firestore'dan geri okunup kontrol edildi. Canlı sayfa önbelleği (1 saat) nedeniyle site görünümü henüz kontrol edilmedi.
- Açık / dikkat: (1) Fiyat tier satırları (tek adet / set / 45+) KB-012..016 için yok; sahibin fiyat listesinden eklenmeli. (2) KB-001, KB-003..008 ve KB-011 için Teknofinal karşılığı netleşmedi; eşleşme onayı bekliyor. (3) KB-016 tek adet mi 2'li set mi teyit edilmedi. (4) Afilli ve Motto değerleri sahibin önceki ölçüleriyle farklı (Afilli 6,8→7,5 cm, 180→225 ml; Motto 6,8→6 cm, 180→150 ml); fiziksel örnekten teyit edilmeli. (5) Git değişikliği yok; bu kayıt commit edilmedi. (6) HATA VE DÜZELTME: Admin SDK ile `updatedAt: new Date()` yazıldığı için ürün şeması (sayı bekliyor) belgeleri geçersiz saydı; KB-002, 009, 010, 012–016 canlıda 404 verdi. updatedAt ve createdAt sayıya (ms) çevrildi, alanlar doğrulandı. Canlı sayfa yeniden doğrulanana kadar ürün önbelleği (1 saat) 404'ü tutabilir; hemen yenilemek için ürün admin panelinden kaydedilebilir (revalidateTag tetiklenir).

---
## 04.12.2026 — Halka Kulplu Kupa için 3D model eklendi
- Neden: panelden yeni eklenen ürün (Halka Kulplu Kupa) tasarım ekranında 3D göstermiyordu; sahip modellenmesini istedi.
- Ne: düz beyaz gövde, yanında tam daire kulp; halkanın dış yarısı seçilen renkte (Siyah, Kırmızı, Mavi), gövdeye bakan yarısı beyaz.
- Nasıl: `lib/mug3d.ts` içinde `halka()` modeli, ad eşlemesi `halka kulplu kupa`. 1500×1500 ürün fotoğrafından (naoojzuxybfljfpcvpgz) ölçüldü: gövde 226–845 px, halka merkezi (1083, 966), orta çizgi yarıçapı 224 px, kalınlık 81 px. Renk bölgesi `from`/`to` ile (tepeden −85°, dibe 90°). Gövde ve kulp boyası için `set` kaplaması kullanıldı (beyaz gövde, renkli kulp; tabak yok). Test listesine eklendi; CLAUDE.md'de model sayısı 16.
- Doğrulama: `__tests__/mug3d.test.ts` (89) geçti, tür ve lint temiz; yerelde siyah ve kırmızıda fotoğrafla karşılaştırıldı.
- Açık / dikkat: renk sınırı fotoğraftakinden biraz yumuşak; halka geniş olduğu için dar ekranda sağdaki görünüm düğmelerinin altına biraz giriyor. Yeni ürün eklendiğinde 3D model ancak adı `NAMES` listesindeki bir başlangıçla eşleşirse çıkar.

## 04.12.2026 — Kalan 10 kupanın 3D modeli kontrol edildi; Afilli kulbu düzeltildi
- Neden: sahip, Elegance / Bella / set / takım düzeltmelerinden sonra diğer kupaların da kontrol edilmesini istedi.
- Ne: Lüks, Kahve, Latte, Pro, Seramik, Büyük, Sihirli, Porselen Kahve ve Porselen Motto fotoğraflarla uyumlu bulundu, değişmedi. Afilli Porselen Kupa'nın kulbu yuvarlak ve aşağıdaydı; artık fotoğraftaki gibi köşeli yamuk, ağzın hemen altından çıkıyor.
- Nasıl: her ürünün ilk üç fotoğrafı tek sayfada toplanıp canlı tasarım ekranındaki 3D görüntüyle yan yana karşılaştırıldı. Afilli 800×800 fotoğraftan (uhfzycwki1qy9l4mgbkn) yeniden ölçüldü: gövde 151–567 px; kulp köşelerine yakın noktalar eklendi ki eğri köşeleri yuvarlamasın.
- Doğrulama: `__tests__/mug3d.test.ts` geçti, tür ve lint temiz; Afilli yerelde siyah kulpla fotoğrafla karşılaştırıldı.
- Açık / dikkat: Pro Kupa'nın kulbu fotoğrafta biraz daha uzun oval ve ağza daha yakın; fark küçük olduğu için dokunulmadı.

## 04.12.2026 — Tabaklı Kahve Fincanı 3D modeli kontrol edildi (değişiklik yok)
- Neden: set ve takımdaki basık fincan sorunu bu modelde de var mı diye sahip kontrol istedi.
- Ne: model ürün fotoğrafıyla uyumlu bulundu; kod değişmedi.
- Nasıl: 1024×1024 ürün fotoğrafı (goldbb3vy27s53zwuayp) ölçüldü: gövde 272–636 px, yükseklik/çap ≈ 1,0 (modelde 1,03); kulp ağzın ~%16 altından çıkıp gövdenin alt dörtte birine iniyor, dışa çıkıntısı çapın ~0,34'ü (modelde 0,32); tabak kalın kenarlı derin çanak, çapı fincanın ~2 katı (modelde aynı). Canlı tasarım ekranında siyah tabakla karşılaştırıldı.
- Açık / dikkat: fotoğraftaki kulp biraz daha köşeli ve kalın; sahip isterse ince ayar yapılabilir.

## 04.12.2026 — Kahve Fincan Takımı (T kulp) 3D modeli düzeltildi
- Neden: sahip, T kulbun modelde çok aşağıda durduğunu bildirdi.
- Ne: fincan çapından biraz yüksek (eski model 0,77 oranında basıktı); tutamak ağız hizasından tabağa yakın yere iniyor, sap gövdenin ortasının biraz üstünden çıkıyor; tabak ince.
- Nasıl: 1120×873 ürün fotoğrafından (shiylkkso5oezgfnauwz) gövde 353–767 px, sap ve tutamak satır taramasıyla ölçüldü. Eski ölçüler de setteki gibi üstten çekilmiş bir görselden alınmıştı. Tabak `height` 0.17 → 0.12, `seat` 0.08 → 0.055.
- Doğrulama: `__tests__/mug3d.test.ts` geçti, tür ve lint temiz; yerelde ekranda fotoğrafla karşılaştırıldı.
- Açık / dikkat: oranlar fotoğraftan; tabaklı Kahve Fincanı (`tabakli`) da aynı yöntemle bakılmadı.
- Aynı işte Kahve Fincan Seti kulbu da düzeltildi (sahip: "onun da kulpu sıkıntılı"): kulp ağza dayanıyor, pabuçlar kulp üstünde şerit gibi duruyordu. Yandan çekilmiş ürün fotoğrafından (gövde 462–805 px) kulp ağzın altından çıkıp gövdenin alt dörtte birine inecek biçimde yeniden ölçüldü; pabuçlar ayrı, dik, gövde renginde parçalar (`Tube.plain`, `paintHandle` boyamaz).

## 03.12.2026 — Kahve Fincan Seti 3D modeli yeniden yapıldı
- Neden: sahip, `/tasarla/kahve-fincan-seti-6li-set` modelinin ürün fotoğrafına benzemediğini bildirdi (fincan basık, kulp farklı, tabak kalın).
- Ne: fincan çapı kadar yüksek (eski model 0,68 oranındaydı); kulp üstte yataya yakın çıkıp dışta kıvrılan, aşağıda gövdeye dönen kulak biçiminde, uçları gövdedeki beyaz pabuçlara oturur; tabak ince ve sığ.
- Nasıl: 1176×1043 ürün fotoğrafından (fjs64jqf7zyboa39neuq) gövde 354–786 px ölçüldü; fotoğraf üstten çekildiği için yükseklik bakış açısıyla düzeltildi (~1,05 × çap). Kulp uçları `from`/`to` ile gövde renginde. Tabak `height` 0.17 → 0.12, `seat` 0.08 → 0.055. Eski ölçü üstten çekilmiş bir görselden alındığı için fincan basık çıkmıştı.
- Doğrulama: `__tests__/mug3d.test.ts` geçti, tür ve lint temiz; yerelde siyah ve kırmızı renkte fotoğrafla karşılaştırıldı.
- Açık / dikkat: yükseklik oranı fotoğraftan tahmin; gerçek cm ölçüsü gelirse güncellenmeli.

## 03.12.2026 — Bella kupa 3D modeli ve Elegance kulp bağlantısı düzeltildi
- Neden: sahip Bella'nın modelinin kontrol edilmesini istedi; Elegance'ta kulbun gövdeye bağlandığı iki yerde ince "boyun" olduğunu ekran görüntüsüyle gösterdi.
- Ne: Bella'nın kulbu fotoğraftaki gibi iri, kalın, D biçiminde; ağzın hemen altından tabana yakın yere iniyor. Taban yuvarlağı fotoğraftan ölçüldü. Elegance'ın kulbu boyunsuz, gövdeye oturan tam halka.
- Nasıl: Bella ölçüleri 1220×1403 ürün fotoğrafından (gövde 227–847 px, kulp orta çizgisi satır satır iç/dış kenardan), tabanı `profile` ile. Elegance halkası −170°…170° arası; sol yayı gövdenin içinde kaldığı için uçlar kırpılmıyor (`'none'`). Eski yolda uçlar gövdeye 0.47'ye çekildiği için yatay bir boyun oluşuyordu.
- Doğrulama: `__tests__/mug3d.test.ts` geçti, tür ve lint temiz; yerelde iki model döndürülerek fotoğrafla karşılaştırıldı.
- Açık / dikkat: öbür modellerde de uçlar 0.47'ye çekiliyor; ince kulplarda bu boyun görünebilir, şikâyet gelirse aynı yöntemle bakılmalı.

## 03.12.2026 — Elegance fincanın 3D modeli yeniden yapıldı
- Neden: sahip, `/tasarla/elegance-beyaz-kahve-fincani` ekranındaki 3D modelin ürüne hiç benzemediğini bildirdi. Model düz bir kupa gibiydi; kulp küçük bir C biçimindeydi.
- Ne: üstte düz silindir, alt üçte birde dışa taşan basamak, altında tabana doğru daralan koni; kulp kalın, tam bir halka.
- Nasıl: `MugModel`'e isteğe bağlı `profile` (tabandan gövdeye dış çizgi) eklendi; `buildBody` (`components/mug3d/geometry.ts`) bunu taban köşesi yerine kullanıyor, iç duvar da aynı çizgiyi duvar kalınlığı kadar içeriden izliyor (basamakta dışarı taşmasın diye). Ölçüler 1220×1125 ürün fotoğrafından piksel taramasıyla alındı (gövde 299–805 px, basamak tabandan 137 px, kulp merkezi (884, 554) ve yarıçapı 98 px). Baskı alanı basamağın üstünde başlıyor. Öbür modeller değişmedi.
- Doğrulama: `__tests__/mug3d.test.ts` (86 test) geçti, tür denetimi ve lint temiz; yerelde tasarım ekranında model döndürülerek fotoğrafla karşılaştırıldı, konsolda hata yok.
- Açık / dikkat: ölçüler fotoğraftan; gerçek cm ölçüleri hâlâ yok. Gerçek telefonda denenmedi.

## 03.12.2026 — Hazır Tasarımlar listesi telefonda düzeltildi
- Neden: telefonda "Düzenle" yazısı düğmesinden taşıyordu, kod rozeti bütün satıra yayılıyordu (sahibin ekran görüntüsü).
- Ne: telefonda satırın altında "Aktif" rozeti ve eşit genişlikte iki düğme; kod rozeti kendi boyunda.
- Nasıl: ≤560px'te ürün listesi için konan 44px simge düğme kuralı bu sayfanın yazılı düğmelerini de sıkıştırıyordu. Satıra `adm-cfg-row` sınıfı eklendi, `app/admin/mobile.css` içinde yalnız bu sayfa için geçersiz kılındı.
- Doğrulama: sahte verili kopyada 360px: sayfa genişliği 360, düğmeler 118×44, yazı taşmıyor. Canlıda (PR #104) konteyner sağlıklı, `/admin/konfigurator` 307.
- Yönetim kılavuzu PDF'i (depoda değil, yerel indirme klasöründe) yenilendi: Hazır Tasarımlar ekranları yeniden çekildi. Önceki telefon görüntüleri sağdan kesikti, çünkü headless Chrome `--window-size` ile pencereyi 500px'in altına indirmiyor. Telefon görüntüleri artık CDP `Emulation.setDeviceMetricsOverride` (390×844, mobile) ile çekiliyor; sipariş önizlemeleri sahte kopyada örnek görsellerle gösterildi.
- Açık / dikkat: yok.

## 03.12.2026 — Pinterest Standard başvurusu hazırlandı (demo videosu)
- Neden: Trial Pinleri herkese görünmüyor; hesap sahibi Standard başvurusu için videonun çekilip gönderilmesini istedi.
- Ne: ekran kaydı (ffmpeg gdigrab) ile 75 sn'lik demo: panelde "Bağlı değil" → "Pinterest'e bağlan" → Pinterest izin ekranı → "Bağlı (OAuth)" → "Şimdi 1 pin paylaş" → Pin "Kahve Fincanı - KAR-TA BASKI" panosunda. Sekme şeridi ve tarayıcı uyarı şeridi kırpıldı, İngilizce adım yazıları eklendi, 30 fps .mp4 (Pinterest 20–60 fps istiyor). Video yükleme formuna yüklendi; "Uygulamanın amacı" İngilizceye çevrildi ve blog ifadesi çıkarıldı (blog paylaşılmıyor). Kullanım: Pin oluşturma; hedef kitle: İşletmeler. Video depoya girmedi (yerel indirme klasöründe).
- Dikkat: 04:11 UTC'deki bir yayında konteyner `PINTEREST_API_BASE` olmadan oluştu (satır .env'de duruyordu); Pin kod 29 ile düştü ve token üretimden alındı. `docker compose up -d --force-recreate kartabaski` ile düzeldi, yeniden bağlanıldı. Yayından sonra `sudo docker exec kartabaski printenv PINTEREST_API_BASE` kontrol edilmeli.
- Doğrulama: ikinci Pin (ELEGANCE BEYAZ KAHVE FİNCANI) sandbox'ta oluştu; panelde Toplam pin 2. Otomasyon kapalı.
- Açık: reCAPTCHA ve "Gönder" hesap sahibinde. Onay gelince: `.env`'den `PINTEREST_API_BASE` silinir, konteyner yeniden oluşturulur, "Pinterest'e yeniden bağlan", otomasyon kullanıcı onayıyla açılır.

## 03.12.2026 — Pinterest API bağlandı (Trial, sandbox), deneme Pini başarılı
- Neden: Pinterest geliştirici uygulaması "KartaBaski Paylasim" Trial erişimi onaylandı; hesap sahibi bağlantının kurulmasını istedi.
- Ne: sunucu `.env` dosyasına `PINTEREST_APP_ID`, `PINTEREST_APP_SECRET` (hesap sahibi kendi terminalinden, gizli girişle yazdı; anahtar sohbete ve depoya girmedi) ve `PINTEREST_API_BASE=https://api-sandbox.pinterest.com/v5` eklendi, konteyner yeniden oluşturuldu. `/admin/pinterest` "Bağlı (OAuth)". Deneme Pini (BELLA PORSELEN KUPA, "Kahve Fincanı - KAR-TA BASKI" panosu) başarıyla oluştu.
- Nasıl: ilk bağlantı üretim API'siyle kuruldu; Pin denemesi "Apps with Trial access may not create Pins in production … use API Sandbox (kod 29)" hatası verdi. API adresi sandbox'a çekilince eski (üretim) token "Authentication failed (kod 2)" aldı; "Pinterest'e yeniden bağlan" ile token sandbox'tan alındı (kod `base()`'i token değişiminde de kullanıyor) ve Pin geçti. Hatalı satır panelden "Kuyruğa al" ile geri alındı.
- Otomasyon: Pinterest sayfasındaki eski "Otomasyon açık" kutusu bağlantıyla birlikte açık görünüyordu, kapatıldı. Paylaşım Paneli ayarlarında Pinterest zaten kapalı, panel önizleme modunda. Kendiliğinden hiçbir şey Pinterest'e gitmez.
- Doğrulama: değişkenler sunucuda tek ve konteynerde etkin (değer gösterilmeden denetlendi); panelde Toplam pin 1, durum "Satışta", pano adı görünüyor.
- Açık / dikkat: sandbox Pinleri pinterest.com'da herkese görünmez. Herkese açık paylaşım için Standard erişim başvurusu gerekiyor (developers.pinterest.com/apps/1645713/upgrade/): .mp4 demo videosu (panelden bağlanma, Pinterest izin ekranı, "Bağlı", 1 Pin paylaşma) yüklenecek; başvuru hesap sahibinin onayıyla gönderilecek. Standard gelince `.env`'den `PINTEREST_API_BASE` satırı silinir, konteyner yeniden oluşturulur ve "Pinterest'e yeniden bağlan" ile üretim token'ı alınır (sandbox token'ı üretimde geçmez). Otomasyon ancak bundan sonra ve kullanıcı onayıyla açılır.

## 03.12.2026 — Şablon sayfası 404 düzeltmesi, Taraftar ve Dini şablonlar, admin şablon/fotoğraf ekleme, 4 yeni 3D kupa
- Neden: `/sablonlar/<grup>` sayfaları canlıda 404 veriyordu. Sahip, panelden şablon ve hazır fotoğraf eklemek; dört büyükler, Vanspor ve Amedspor için taraftar şablonları; ayet, hadis, hat yazısı, elif-vav ve latifelerden oluşan dini şablonlar; panelde eklenen yeni kupaların 3D modellerini istedi.
- Ne:
  - `/sablonlar/[grup]` yeniden açılıyor.
  - Tasarım ekranında "Şablonlar → Hazır tasarımlar" üç bölüm: Şablonlar, Tasarımlar, Fotoğraflar.
  - Yeni gruplar: "Taraftar" (6 takım × 15 şablon + 8 genel) ve "Dini" (83 şablon: Arapça hat, mihrap, madalyon, kaynaklı ayet mealleri ve sahih hadisler, tesbihat, mübarek günler, Nasreddin Hoca ve Ramazan-bayram latifeleri).
  - 3D modeller: Elegance fincan, Bella porselen kupa, kahve fincan takımı (T kulp, tabaklı), kahve fincan seti (renkli kulp ve tabak).
- Nasıl:
  - 404 nedeni: `dynamicParams = false` ile ISR, standalone Docker derlemesinde önceden üretilmiş sayfaları bile 404 döndürüyordu. Satır kaldırıldı; bilinmeyen grup zaten `notFound()`.
  - `configurator_designs` belgelerine `kind` (`gorsel` / `sablon` / `foto`) ve `layers` eklendi. Eski belgeler `gorsel` sayılır.
  - Admin, `/tasarla` içindeki "Şablon olarak kaydet" düğmesiyle o yüzün katmanlarını şablon olarak saklar (`saveLayoutTemplateAction`, `requireAdmin` + `LayersSchema`). Müşteri fotoğrafları boş yere döner (`lib/hazir-tasarim-turleri.ts`).
  - Hazır fotoğraf seçilince Cloudinary'den alınıp müşteri fotoğrafı gibi eklenir.
  - Panel `/admin/konfigurator`: tür süzgeci ve "+ Görsel / + Fotoğraf / + Şablon tasarla" düğmeleri. Telefonda tam genişlik, 44px.
  - Arapça için `ARABIC_FONTS` ailelerinde fontsource `arabic` alt kümesi de yüklenir (`lib/tasarim/yazi-dosya.ts`, `/api/yazi-tipi`).
  - Yeni `kt` şekilleri: `octagram`, `crescent`.
  - Takım armaları kendi çizimimiz (kalkan + kısa ad + yıl); kulüp logo dosyası gömülmedi.
  - Yeni 3D şekiller ürün fotoğraflarından ölçüldü (`lib/mug3d.ts`). Yeni yüzey türü `set`: kulp ve tabak renkli.
  - Vitrin görselleri `tools/vitrin-uret` ile Taraftar grubundan sonuna kadar yeniden üretildi.
- Doğrulama:
  - Bütün yeni şablonlar gerçek yazı tipleriyle ekranda tek tek görüldü. Taşmalar düzeltildi: kemer yan yazısı, kalbim yazısı, Amedspor renkleri.
  - jest: şablon, hazır şablon, mug3d ve vitrin testleri geçti.
  - Canlı (PR #101, Oracle Docker, geri dönüş imajı `kartabaski:onceki-20261203`): `/sablonlar/trend-ve-meme`, `/sablonlar/taraftar`, `/sablonlar/dini`, `/tasarla/luks-kupa` 200; Arapça yazı tipi dosyası 200; `/admin/konfigurator` girişe yönlendiriyor (307). Disk %83.
- Açık / dikkat:
  - Hadisler yalnız bilinen sahih kaynaklardan, kaynak kartta yazılı. Yeni söz eklerken uydurma olduğu bilinen sözlerden kaçının.
  - Amedspor kuruluş yılı 1990 olarak yazıldı.
  - Paneldeki "Şablon olarak kaydet" düğmesi yalnız admin oturumunda görünür.
  - Yönetim paneli kullanım kılavuzu (27 sayfa PDF, 19 bölüm) depoya konmadı; sahibin bilgisayarında. Ekranlar gerçek panel arayüzünden, örnek veriyle (müşteri bilgisi yok) çekildi: proje kopyası + sahte Firestore + headless Chrome `--screenshot`, sonra HTML → `--print-to-pdf`.

## 02.12.2026 — Meta geliştirici hesabı kısıtlandı; Instagram, Facebook, Threads otomasyonu kapatıldı
- Neden: 01.12 akşamından beri Instagram, Facebook ve Threads paylaşımları "API access blocked (kod 200)" ile başarısız; Telegram grubuna hata bildirimleri yağıyordu.
- Ne: neden kodda değil. `developers.facebook.com` "Account confirmation needed — unusual activity on this developer account" gösteriyor; Meta geliştirici hesabı kısıtlı, uygulamanın API erişimi kesik. Telegram ve TikTok etkilenmedi.
- Nasıl: panelde `/admin/sosyal-medya` üzerinden üç platformun "Otomasyon" düğmesi kapatıldı. Paylaşım Paneli (`/admin/paylasim`) önizleme modunda, yayın yapmadığı için dokunulmadı.
- Doğrulama: panelde üç kart "Kapalı" görünüyor. Meta tarafı denenmedi: "Confirm Account" adımı Meta'da "teknik sorun oluştu" hatasıyla açılmıyor (kullanıcı birkaç kez denedi).
- Açık / dikkat: kullanıcı Meta doğrulamasını (telefon uygulaması, gizli pencere ya da Meta Business Support) tamamlayınca belirteçler kontrol edilip üç otomasyon yeniden açılacak.

## 30.11.2026 — Bildirim onayı ve eski paylaşımların kontrolü
- Neden: kullanıcı deneme siparişinin bildiriminin geldiğini ve eski yılbaşılı paylaşımları kaldırdığını bildirdi.
- Ne: Telegram bildirimi kullanıcı tarafından doğrulandı. Listedeki 18 paylaşımdan 12’si kaldırılmış; 6’sı hâlâ görünüyor (Instagram 1, Facebook 2, Threads 2, Telegram 1; çoğu blog paylaşımı).
- Nasıl: platformların okuma uçları ve kanalın herkese açık sayfası; hiçbir şey yazılmadı ve silinmedi.
- Doğrulama: taranan: Instagram 55, Facebook 21, Threads 14, Telegram 15 kayıt. TikTok listelenemiyor.
- Açık / dikkat: kalan 6 gönderi hesap sahibince kaldırılacak.

## 30.11.2026 — Sepette yüzen WhatsApp düğmesi kaldırıldı
- Neden: deneme siparişinde, telefonda yüzen düğmenin sepet formundaki alanların üstüne geldiği görüldü.
- Ne: düğme `/sepet` sayfasında artık gösterilmiyor (`components/WhatsAppFloat.tsx`); üst çubuktaki WhatsApp düğmesi duruyor.
- Nasıl: sayfa, düğmenin gizlendiği yollar listesine eklendi; test `__tests__/app/whatsapp-float.test.tsx`.
- Doğrulama: 890 test, tip kontrolü, lint ve yalıtılmış derleme geçti.
- Canlı: 30.11’de yayınlandı (geri dönüş etiketi `onceki-20261130-140003`); telefon boyutunda aynı kaydırmayla Hakkımızda’da düğme göründü, sepette görünmedi.
- Açık / dikkat: yorum formu sayfasında düğme hâlâ çıkabilir (incelenmedi).

## 30.11.2026 — Deneme siparişi silindi
- Neden: kullanıcı “QA Test” deneme siparişinin silinmesini onayladı.
- Ne: sipariş kaydı, fotoğrafları (3 görsel) ve üretim hattındaki işi silindi.
- Nasıl: silmeden önce tek kayıt ve tek işin “QA Test” olduğu, satış satırı bulunmadığı kontrol edildi; panelin kendi “Sil” düğmeleri kullanıldı.
- Doğrulama: sipariş 0, üretim işi 0, satış satırı 0; üç görsel depoda yok (404).
- Açık / dikkat: yok. Günlük istatistiklerde deneme sırasındaki ziyaret ve sepet sayıları kalır.

## 30.11.2026 — Google dizin durumu incelendi, ana sayfaya ürün bağlantıları eklendi
- Neden: kullanıcı dizine girmeyen sayfaların nedeninin bulunmasını ve önemli sayfalar için dizine ekleme istenmesini istedi.
- Ne: site haritasındaki 107 adresin 81’i dizinde; 20’si Google’ca bilinmiyor, 6’sı keşfedilmiş ama dizine alınmamış. Ürün sayfalarından yalnız 3/11’i dizinde. Daha önce söylenen “yalnız birkaç sayfa dizinde” bilgisi yanlıştı (Search Console özet grafiği geride kalmıştı). Ana sayfadaki ürün listesi yalnız tarayıcıda çiziliyordu; sunucu sayfasında artık bütün ürünler bağlantılarıyla var (`app/page.tsx`), sıralama `byFeaturedThenNewest` ile ortak.
- Nasıl: Search Console URL Inspection (salt okunur, sitenin hizmet hesabı); sayfaların etiketleri ve iç bağlantıları denetlendi: engelleyen `noindex`, robots ya da yanlış kanonik yok.
- Doğrulama: 882 test, tip kontrolü, lint ve yalıtılmış derleme geçti; derlenen ana sayfada 11 ürün bağlantısı görüldü.
- Canlı: 30.11’de yayınlandı (geri dönüş etiketi `onceki-20261130-132148`); canlı ana sayfanın sunucu çıktısında 11 ürün bağlantısı görüldü.
- Dizine ekleme: mülk sahibi hesabın oturumundan 10 adres için istendi: dizinde olmayan 8 ürün sayfası, `/nasil-siparis-verilir` ve `/sablonlar/kis`. İki denemede Google “bir sorun oluştu” dedi, tekrarında kabul etti.
- Açık / dikkat: kalan dizin dışı sayfalar (şablon başlıkları, blog yazıları, `/hakkimizda`, `/kategoriler`) için istek yapılmadı; günlük sınır nedeniyle başka gün yapılabilir. Dizine girme günler sürebilir ve garanti değildir.

## 30.11.2026 — Uçtan uca deneme siparişi (QA Test)
- Neden: henüz hiç gerçek deneme siparişi verilmemişti.
- Ne: telefon boyutunda ürün sayfası → tasarım (ön yüze fotoğraf, arka yüze Türkçe harfli yazı) → sepet → teslimat formu → sipariş; panelde liste, ayrıntı, iki yüz için 2400 px baskı şablonu, önizleme gönderme, müşteri onayı, üretime aktarma, Tasarım → Baskı → Paketleme → Kargoda; müşteri sipariş sayfası ve kodla takip.
- Nasıl: canlı sitede, açıkça sahte bilgilerle. Fotoğraf dosya seçici yerine tarayıcıda kodla eklendi. “Teslim edildi” yapılmadı (muhasebeye satış yazardı), WhatsApp mesajı gönderilmedi.
- Doğrulama: bütün adımlar çalıştı; kodla takip sayfasında ad, telefon ve tasarım yazısı görünmüyor; baskı tuvallerinin dolu olduğu denetlendi.
- Açık / dikkat: Telegram bildiriminin gruba ulaştığı buradan görülemedi (bot gruba bağlı). Baskı dosyası indirilmedi. Telefon görünümünde yüzen WhatsApp düğmesi sepet formundaki alanların üstüne geliyor. Deneme siparişi duruyor; silinmesi onay bekliyor (açıkken panel cirosuna ve hatırlatmalara girer).

## 30.11.2026 — Google Arama sekmesi çalışır hale geldi
- Neden: paneldeki İstatistikler → Google Arama sekmesi “Search Console API etkin değil” hatası veriyordu.
- Ne: sitenin Google Cloud projesinde Search Console API etkinleştirildi; Search Console’daki `https://www.kartabaski.com/` mülküne sitenin hizmet hesabı “Sınırlı” (yalnız görüntüleme) kullanıcı olarak eklendi. Kod değişmedi.
- Nasıl: hesap sahibinin onayıyla, kendi oturumundaki Google panellerinden (API’yi açmak Google API’leri Hizmet Şartları’nı kabul etmek sayılıyor; onay bunu da kapsadı).
- Doğrulama: panel sekmesi veri gösterdi (28 gün: 1 tıklama, 27 gösterim, ortalama sıra 9,4). Search Console’da site haritası gönderilmiş ve başarıyla okunmuş.
- Açık / dikkat: veriler az ve 1–2 gün gecikmeli. Geri almak için kullanıcı listeden kaldırılır, API kapatılır.

## 30.11.2026 — Reddedilen 5 Pin yeniden yüklendi
- Neden: kullanıcı düzeltilmiş dosyanın yüklenmesini onayladı.
- Ne: ayrı bağlantılı 5 Pinlik dosya yüklendi; toplam 30 Pin 1–15 Aralık için planlı.
- Nasıl: Pinterest “Toplu Pin oluşturma”.
- Doğrulama: profilde “Planlanan Pinler: 30”.
- Açık / dikkat: iki dosya da yeniden yüklenmemeli. Liste 15 Aralık’ta bitiyor.

## 30.11.2026 — Toplu Pin yüklemesinde 25 Pin planlandı, 5’i reddedildi
- Neden: Pinterest, dosyadaki 5 satır için “Yinelenen Pin bağlantısı” e-postası gönderdi.
- Ne: profilde 25 Pin planlanmış görünüyor. Reddedilen 5 satır, aynı şablon başlığı sayfasına ikinci kez bağlanan satırlar. Bu 5 Pin için her biri tasarım ekranını kendi şablonuyla açan ayrı bağlantılı bir dosya hazırlandı; henüz yüklenmedi.
- Nasıl: yüklenen dosyadaki yinelenen bağlantılar sayıldı (30 satır, 25 farklı bağlantı); yeni bağlantılar `/tasarla/luks-kupa?sablon=<kimlik>`.
- Doğrulama: profildeki “Planlanan Pinler: 25”; 5 yeni bağlantı 200 döndü (şablonun ekranda açıldığı ayrıca izlenmedi).
- Açık / dikkat: 5 Pinlik dosyanın yüklenmesi onay bekliyor; ilk 30’luk dosya yeniden yüklenmemeli. Sonraki toplu dosyalarda her satırın bağlantısı farklı olmalı.

## 30.11.2026 — Pinterest otomasyonunun durumu (araştırma)
- Neden: kullanıcı kurulum ve otomasyonun bitip bitmediğini sordu.
- Ne: hesap kurulumu tamam; sitenin kendiliğinden Pin paylaşması henüz çalışmıyor. Geliştirici uygulaması “Trial erişimi bekliyor”, sunucuda Pinterest anahtarlarının dördü de boş.
- Nasıl: Pinterest’in erişim düzeyleri belgesi, geliştirici sayfası ve sunucu ortam değişkenlerinin yalnız dolu/boş bilgisi.
- Doğrulama: belgeye göre deneme (Trial) erişimiyle oluşturulan Pin ve panoları yalnız oluşturan görüyor; herkese açık paylaşım için Standard erişim ve bağlantı akışını gösteren ekran videosu gerekiyor.
- Açık / dikkat: sıra: Trial onayı, anahtarı hesap sahibinin sunucuya yazması, `/admin/pinterest`’ten bağlanma, ekran videosuyla Standard başvurusu, onaydan sonra otomasyonu açma. Standard gelmeden otomasyon açılmamalı (Pinler görünmez ama sistem paylaşıldı sayar). Videolar Pinterest’e kendiliğinden gitmiyor.

## 30.11.2026 — İlk 30 Pin Pinterest’e yüklendi
- Neden: kullanıcı hazırlanan taslağın yüklenmesini onayladı.
- Ne: 11 ürün ve 19 hazır şablon Pini, 1–15 Aralık arasında günde iki (12:00 ve 20:00) yayınlanacak şekilde toplu yükleme dosyasıyla gönderildi.
- Nasıl: Pinterest ayarlarındaki “Toplu Pin oluşturma”; panolar dosyadaki adlarla açılacak. Aynı sayfadaki otomatik yayın (RSS) bağlanmadı.
- Doğrulama: Pinterest “Yükleme başarılı” dedi ve Pinlerin yaklaşık 2 saat içinde oluşacağını bildirdi.
- Açık / dikkat: Pinlerin planlandığı ve panoların açıldığı henüz görülmedi; sorun olursa Pinterest e-posta gönderiyor. Aynı dosya ikinci kez yüklenmemeli (Pinler çiftlenir). Liste 15 Aralık’ta bitiyor.

## 30.11.2026 — Pinterest site doğrulaması ve ilk Pin taslağı
- Neden: Pinterest’in başlangıç adımlarının (profil, site sahiplenme, Pin ekleme) tamamlanması istendi.
- Ne: kök sayfa bilgisine Pinterest doğrulama etiketi eklendi (`lib/seo-meta.ts`; sayfa kaynağında görünen, gizli olmayan bir kod). Profil (fotoğraf, ad, açıklama, site) zaten doluydu, değiştirilmedi. 15 güne yayılmış 30 Pinlik toplu yükleme dosyası taslak olarak hazırlandı (depoya girmedi, indirme klasöründe); yüklenmedi.
- Nasıl: etiket Pinterest’in sahiplenme penceresinden alındı. Taslak canlı ürün akışı (`/meta-feed.xml`) ve `public/sosyal` şablon görsellerinden üretildi; “Mutlu yıllar” yazan doğum günü şablonu yanlış anlaşılmasın diye alınmadı.
- Doğrulama: 881 test, tip kontrolü, lint ve yalıtılmış derleme geçti; etiket derlenen sayfada görüldü. Taslaktaki 30 görsel ve bağlantı açıldı.
- Canlı: 30.11’de yayınlandı (geri dönüş etiketi `onceki-20261130-114630`); etiket canlı ana sayfada görüldü ve Pinterest kartabaski.com’u hesaba bağladı (ayarlarda site listeleniyor).
- Açık / dikkat: Pinterest geliştirici uygulamasının deneme erişimi hâlâ onay bekliyor; sitenin kendiliğinden Pin paylaşması o onaya ve gizli anahtarın hesap sahibince girilmesine bağlı. Taslağın yüklenmesi onay bekliyor.

## 29.11.2026 — Yenilenen dört video yayınlandı
- Neden: kullanıcı yılbaşı içeriği çıkarılmış dört videonun paylaşılmasını istedi.
- Ne: lansman, tanıtım, çeşitlilik ve kurumsal videoları 17:00–18:30 arasında yarım saat arayla yayınlandı: Instagram, Facebook, Threads, Telegram; TikTok’a taslak gitti; Pinterest bağlı olmadığı için atlandı.
- Nasıl: videolar Hızlı Paylaşım’ın imzalı yüklemesiyle Cloudinary’ye konup sunucuda “Sırada” kayıtları açıldı (`scheduledAt` ile aralıklı); yayını otomasyon turu yaptı. Metinler indirme klasöründeki dosyalardan.
- Doğrulama: dört kaydın durumu “yayınlandı”, platform sonuçları başarılı. Gönderilerin görünümü platformlarda ayrıca incelenmedi.
- Açık / dikkat: TikTok taslakları uygulamada yayınlanmayı bekliyor (eski yılbaşılı taslaklar yayınlanmamalı). Hesaplardaki eski yılbaşılı paylaşımları hesap sahibi kaldıracak.

## 29.11.2026 — Hesaplardaki yılbaşı içerikli paylaşımların listesi
- Neden: kullanıcı, daha önce paylaşılmış yılbaşı içeriklerinin bağlantılarını istedi.
- Ne: Instagram 4, Facebook 5, Threads 5, Telegram 4 gönderi bulundu (videolar ve blog paylaşımları). Liste depoya girmedi (kullanıcının indirme klasöründe).
- Nasıl: platformların okuma uçları ve kanalın herkese açık sayfası; hiçbir şey yazılmadı ve silinmedi.
- Doğrulama: taranan: Instagram 53, Facebook 13 gönderi ve 4 video, Threads 11, Telegram 12. TikTok listelenemiyor.
- Açık / dikkat: silme ya da arşivleme hesap sahibinin kararında.

## 29.11.2026 — Dört tanıtım videosu yılbaşı içeriksiz yeniden üretildi
- Neden: yılbaşına özel içerikler kaldırıldı; videolarda yılbaşı satırı, şablonu, stili ve ekran görüntüsü vardı.
- Ne: tanıtım, kurumsal, çeşitlilik ve lansman videoları ile paylaşım metinleri yenilendi. Kapanış satırı “Kış ve teşekkür şablonları hazır”; lansmandaki çıngırak sesi çıkarıldı. Eski sürümler indirme klasöründe `eski-surumler-kullanmayin` altında.
- Nasıl: aynı video düzenekleri; yeni şablonlar, yeni tasarım ekranı ve `/kis` görüntüleriyle bütün kareler yeniden üretildi. Dosyalar depoya girmez.
- Doğrulama: kare özetleri incelendi; siyah bölüm yok. Tanıtım ve kurumsaldaki kısa durağan sahneler eski sürümlerde de vardı. Ses kulakla dinlenmedi. 346 ürün fotoğrafı tek tek tarandı: yılbaşı süslemesi görülmedi.
- Açık / dikkat: yeni videolar yayınlanmadı. Hesaplarda paylaşılmış eski videolar ve gönderiler duruyor (silme geri alınamaz, onay bekliyor).

## 29.11.2026 — Yılbaşı bölümleri yerine Kış ve Teşekkür (PR #88)
- Neden: işletme yılbaşına özel içerikleri kaldırmak istedi; kullanıcı yerine kış ve teşekkür koleksiyonlarını seçti.
- Ne: `/kis` sayfası (kış kupaları ve teşekkür hediyeleri), ana sayfada kış satırı, “Kış” yazı stili, tasarım ekranında 22 `Kış` ve 22 `Teşekkür` şablonu. 42 yılbaşı şablonu, `/yilbasi` sayfası ve görselleri kaldırıldı; eski adresler yönleniyor. Blogda 7 yazı yayından kaldırıldı, 1 planlı yazı bekletildi, 3 yazıdaki yılbaşı cümlesi çıkarıldı (ikisi yeniden sırada).
- Nasıl: `lib/tasarim/sablon/kis.ts` ve `tesekkur.ts`, `lib/kis-satiri.ts` (kasım–şubat), vitrin ve sosyal görseller `tools/vitrin-uret` ile yeniden üretildi. “Kelime avı: yeni yıl” kış kelimeleriyle, takvim şablonunun aralık yaprağı çay temasıyla değişti. Blog verisi silinmedi: eski değerler `heldPublishedAt`, `heldScheduledAt`, `heldContent` alanlarında; değişiklikten önce veritabanı yedeği alındı.
- Doğrulama: 881 test; tip, lint, ayrı derleme; yeni şablon görselleri tek tek bakıldı; 360px’de `/kis` ve ana sayfa; blogda yayında ya da sırada yılbaşı geçen yazı kalmadı.
- Açık / dikkat: sosyal hesaplarda daha önce paylaşılan gönderiler ve videolar silinmedi (geri alınamaz, onay bekliyor). Diğer özel günler (Sevgililer, Anneler, Kara Cuma) değiştirilmedi.
- Canlı: 29.11 yayına alındı; `/kis` 200, eski adresler yönleniyor; ana sayfa, şablonlar, blog, site haritası, llms.txt ve RSS’te yılbaşı geçmiyor; hata kaydı yok.

## 29.11.2026 — Otomatik yılbaşı yayınları durduruldu (PR #87)
- Neden: işletme yılbaşına özel içerikleri kaldırmak istiyor; ilk adım olarak kendiliğinden yayınlanacaklar durduruldu.
- Ne: planlı 12 yazı (başlığında ya da metninde yılbaşı geçen) yayın sırasından çıkarıldı; yılbaşı sosyal kampanyası ve blog konusu kaldırıldı; günlük şablon paylaşımı yılbaşı şablonu seçmiyor, sıradakiler de gönderilmiyor.
- Nasıl: yazılar silinmedi; eski tarihleri `heldScheduledAt` alanında duruyor (geri almak için `scheduledAt` alanına yazılır). Kod: `lib/social-content-utils.ts`, `lib/blog-topics.ts`, `lib/paylasim/`.
- Doğrulama: 881 test, tip, lint, ayrı derleme; veride sırada 46 yazı kaldı.
- Açık / dikkat: sitedeki yılbaşı sayfası, şeridi, stili, şablon grubu, yayındaki yazılar, paylaşılmış gönderiler ve videolar HENÜZ duruyor; kapsam ve yerine konacaklar konuşulacak. Beklemedeki yazılardan ikisi yalnız yılbaşı yazısına bağlantı verdiği için bekletildi; bağlantı çıkarılınca yeniden sıraya alınabilir.
- Canlı: 29.11 yayına alındı; site 200, hata kaydı yok.

## 29.11.2026 — Video kapak karesi seçimi ve TikTok metni (PR #86)
- Neden: kullanıcı videoya kapak karesi seçebilmek istedi; TikTok’a giden videolarda açıklama metni boş geliyordu.
- Ne: Hızlı Paylaşım’da sürgüyle kapak saniyesi seçiliyor (varsayılan 3. saniye); Instagram, Facebook ve Telegram bu kareyi kullanıyor. TikTok video taslağıyla birlikte metin yöneticiye Telegram’dan ayrı mesaj olarak gidiyor ve gönderi kartında “Metni kopyala” var.
- Nasıl: TikTok’un resmi belgesine göre gelen kutusu video yüklemesi metin alanı kabul etmiyor; metinli doğrudan yayın ayrı izin ve uygulama incelemesi istiyor (incelenmemiş uygulamada yalnız gizli gönderi). Bu yüzden metin kopyalanıp uygulamada yapıştırılıyor; en çok 5 etiket bırakılıyor. Facebook kapağı reddederse video kapaksız yükleniyor; belirsiz ağ hatasında ikinci kez yüklenmiyor. Telegram kapağı reddederse kapaksız bir kez daha deneniyor.
- Doğrulama: 882 test; tip, lint, ayrı derleme; sahte verili kopyada 360px’de sürgü, önizleme adresi ve havuz küçük resmi. Seçilen kapağın platformlarda görünmesi gerçek gönderimle denenmedi.
- Açık / dikkat: TikTok metninin otomatik eklenmesi için uygulama incelemesinden sonra doğrudan yayın izni gerekir. Threads kapak seçtirmiyor. Otomatik modda varsayılan kapak kullanılır.
- Canlı: 29.11 yayına alındı; site 200, hata kaydı yok; yüklenmiş gerçek videonun 5. saniye karesi Cloudinary’den geldi.

## 29.11.2026 — Blog yazıları artık yalnız sitede yayınlanıyor (PR #85)
- Neden: kullanıcı blog yazılarının Instagram’da ve diğer sosyal hesaplarda paylaşılmasını istemedi.
- Ne: Instagram, Facebook, Threads, Telegram ve Pinterest otomasyonları blog yazısı paylaşmıyor; ürün, hikâye ve kampanya paylaşımları aynen sürüyor. Panel açıklamaları güncellendi.
- Nasıl: beş otomasyon turundaki blog adımları kaldırıldı. Daha önce hazırlanmış Instagram blog taslakları yayınlanmıyor (elle denenirse iptal ediliyor). Eski metin yardımcıları duruyor ama çağrılmıyor; `__tests__/lib/blog-sosyal.test.ts` yeniden bağlanmasını engelliyor.
- Doğrulama: 874 test, tip ve lint. Bu değişiklik için ayrı derleme alınmadı; canlıdaki derleme esas alındı.
- Açık / dikkat: daha önce paylaşılmış blog gönderileri hesaplarda duruyor, silinmedi. Site, blog dizini ve RSS aynen çalışıyor.
- Canlı: 29.11 TSİ 12:00 turundan önce yayına alındı; o turda blog paylaşımı yok, tur HTTP 200, hata kaydı yok.

## 29.11.2026 — Hızlı Paylaşım’da ilk gerçek video yayını
- Neden: video paylaşımı gerçek hesaplarda henüz denenmemişti; hesap sahibi lansman videosunu panelden yayınladı.
- Ne: Instagram, Facebook, Threads ve Telegram “Paylaşıldı”; TikTok’a taslak gitti; Pinterest bağlı olmadığı için atlandı.
- Nasıl: kod değişikliği yok.
- Doğrulama: panel ekran görüntüsü (gönderi “Yayınlandı”). Gönderilerin platformlardaki görünümü ayrıca incelenmedi.
- Açık / dikkat: TikTok taslağı uygulamada yayınlanmayı bekliyor. Kapak karesi videonun ilk saniyesinden alınıyor; karanlık açılan videolarda kapak sönük kalıyor.

## 29.11.2026 — Lansman videosunun girişi Latte Fincanı oldu
- Neden: kullanıcı girişte, ürün sayfasındaki Transparan Latte Fincanı’nı (geometrik baskılı fotoğraf) istedi.
- Ne: ilk 6 saniyede artık bu fincan var; baskı fotoğraftaki ölçü ve renklerle yeniden çizildi. Kapak görseli yenilendi. Kapanış kartında kupalar hafifçe salınıyor.
- Nasıl: baskı vektör olarak çizilip 3 boyutlu gövdeye, önden fotoğraftaki gibi görünecek şekilde sarıldı; yalnız değişen kareler yeniden üretildi, ses aynı.
- Doğrulama: giriş kareleri ürün fotoğrafıyla yan yana karşılaştırıldı; ffmpeg siyah ya da donmuş bölüm bulmadı, ses -13,1 LUFS, tepe -1 dB.
- Açık / dikkat: önceki kayıttaki “donmuş bölüm bulunmadı” ifadesi yanlıştı (çıktının yalnız sonu okunmuştu; kapanışta 2 saniyelik donuk bölüm vardı, bu sürümde giderildi). Giriş fincanı 3 boyutlu çizimdir; bu desenin satıştaki hazır bir tasarım olup olmadığı doğrulanmadı.

## 29.11.2026 — Lansman videosu (42 sn, 3 boyutlu)
- Neden: kullanıcı lansman havasında, gerçeği yansıtan, ses efektli bir video istedi; önceki videolarda hep ana sayfadaki bardak kullanılmıştı.
- Ne: 1080×1920, 30 kare/sn, sesli: karanlık giriş, marka açılışı, 11 modelin tek tek ve birlikte gösterimi, kahve dolarken tasarımı beliren sihirli kupa, Latte Fincanı renk halkası, gerçek ürün fotoğrafları, telefonda tasarım ekranı, şablon duvarı, kapanış. Video ve paylaşım metni depoya girmez (kullanıcının indirme klasöründe); yayınlamayı kullanıcı yapacak.
- Nasıl: yalnız yerel test kopyasında çalışan bir sayfa; sitenin kendi 3 boyutlu kupa ölçüleri (`lib/mug3d.ts`, `components/mug3d/geometry.ts`), katalog renk adları ve gerçek şablonları (`drawPrint`) ile stüdyo ışığı, yansıma ve hareket bulanıklığı; tasarım ekranı görüntüleri başsız tarayıcıyla test kopyasından alındı. Müzik ve efektler kodla üretildi (telifli parça yok). Hyperframes yerine bu yol, sitenin model ve şablon kodu doğrudan kullanılabildiği için seçildi.
- Doğrulama: sahne kareleri ekranda incelendi; ffmpeg ile siyah ya da donmuş bölüm bulunmadı, ses yaklaşık -13 LUFS, tepe -1 dB. Ses kulakla dinlenmedi. Videodaki şablon sayısı katalogdan (1146), süre ve tarih ifadeleri sitedeki metinlerden.
- Açık / dikkat: kupalar 3 boyutlu çizimdir, fotoğraf değildir (gerçek fotoğraflar ayrı bölümde). Yılbaşı satırı 18 Aralık’tan sonra eskir. Hızlı Paylaşım’daki video yolu bu dosyayla ilk kez gerçek gönderimde denenecek.

## 29.11.2026 — Hızlı Paylaşım’da video (PR #81)
- Neden: kullanıcı Hızlı Paylaşım’da yalnız fotoğraf değil video da paylaşmak istedi.
- Ne: `/admin/sosyal-medya/paylas` tek video (MP4/MOV/WEBM, 100 MB, 3 sn – 5 dk) kabul ediyor; yükleme yüzdesi, önizleme, havuzda kapak karesi. Instagram’da Reels (60 sn’ye kadar istenirse Hikâye), Facebook sayfa videosu, Threads videosu, Telegram kanalı, TikTok’ta gelen kutusuna taslak (metin uygulamada eklenir). Pinterest videoyu atlar. Bir gönderide ya fotoğraf ya video olur; stüdyo arka planı videoda yok.
- Nasıl: dosya sunucu yükleme yolundan (10 MB) geçmiyor; yönetici eylemi imzalı bilet veriyor, tarayıcı doğrudan Cloudinary’nin `karta-baski/video` klasörüne yüklüyor ve iki H.264 sürümü (1080 ve küçük 720) arka planda hazırlatılıyor (`lib/social-video-utils.ts`). `lib/social-video.ts` sürümün hazır olmasını bekliyor (423 → 200), Telegram ve TikTok’a dosyayı kendisi gönderiyor (sınır 50 / 64 MB; sığmazsa küçük sürüm). Videoda platformlar birlikte çalışıyor ve her sonuç hemen kaydediliyor; süren yayın ikinci kez başlatılamıyor, 10 dakikadan eski “yayınlanıyor” kaydı başarılılar atlanarak yeniden denenebiliyor. Video işleme 3–4 dakikayı bulabildiği için zamanlayıcının 290 sn sınırını aşan kuyruk turu kayıtta “HTTP 000” görünebilir; sunucudaki iş sürer.
- Doğrulama: 862 test; tip ve lint; ayrı derleme; sahte verili kopyada 360px’de yükleme (Cloudinary yanıtı taklit), sıraya ekleme, havuz görünümü. İmzalı yükleme gerçek Cloudinary’de 30 sn’lik tanıtım videosuyla denendi (iki sürüm ve kapak 200), deneme videosu silindi. Denemede boyutun bildirilmediği görüldü, dosya indirilip ölçülüyor.
- Açık / dikkat: yeni ekrandan hesaplara gerçek video gönderimi denenmedi (herkese açık paylaşım; ilk denemeyi hesap sahibi yapacak). Silinen gönderinin videosu Cloudinary’de kalır.
- Canlı: 29.11 yayına alındı; ana sayfa 200, panel girişe yönleniyor, kapsayıcı sağlıklı, ilk dakikalarda hata kaydı yok.

## 29.11.2026 — Veritabanı için günlük otomatik yedek
- Neden: durum incelemesinde veritabanı için kurulu bir yedekleme görülmedi; kullanıcı günlük yedek kurulmasını onayladı.
- Ne: her gece TSİ 04:15’te bütün Firestore koleksiyonları sunucuda sıkıştırılmış dosyaya yazılıyor; son 30 yedek tutuluyor; yedek alınamazsa ya da 36 saattir yenisi yoksa Telegram uyarısı. Seçmeli geri yükleme aracı (varsayılanı yalnız karşılaştırma). Kullanım: `docs/YAYIN.md`.
- Nasıl: `tools/sunucu/yedek.js` ve `geri-yukle.js` uygulama kapsayıcısında çalışır (anahtarlar kapsayıcıdan; ek bağımlılık ve imaj derlemesi yok); `zamanlayici.sh` içine `yedek` adımı ve nöbet uyarısı eklendi; ubuntu crontab’ına tek satır eklendi (önceki hâli `~/kartabaski-crontab.onceki.txt`, eski betik `~/kartabaski-zamanlayici.onceki.sh`). Erişim anahtarı alanları yedeğe yazılmaz.
- Doğrulama: testler; sunucuda ilk yedek alındı (235 belge, 24 koleksiyon, yaklaşık 160 KB; izinler 700/600). Yedek gerçek Firestore türleriyle geri çevrilip canlıyla karşılaştırıldı: 235/235 aynı, açıkta anahtar yok. Deneme geri yüklemesi “yazılan 0” verdi.
- Açık / dikkat: gerçek yazma (`--uygula`) canlı veride denenmedi. Görseller, Auth hesapları ve `.env` bu yedekte yok. Yedekler yalnız sunucuda; sunucu dışında ikinci kopya yok. Telegram uyarısı yeni koşullar için denenmedi. Zamanlanmış ilk otomatik yedek 30.11 gecesi beklenir.

## 29.11.2026 — Kurumsal ve çeşitlilik videoları; üç video yayınlandı
- Neden: kullanıcı biri kurumsal, biri model, renk ve şablon çeşitliliğini gösteren iki coşkulu video daha istedi ve üç videonun bütün aktif hesaplarda yayınlanmasını söyledi.
- Ne: iki yeni dikey 30 saniyelik video (müzik ve efektli). Üç video Instagram (Reels), Facebook sayfası, Threads ve Telegram kanalında yayınlandı (12 gönderi). TikTok’a üçü de **taslak** olarak gelen kutusuna gönderildi (yayınlamayı hesap sahibi uygulamada yapar). Pinterest’e gönderilmedi (uygulama erişimi onaylı değil).
- Nasıl: kareler ayrı kopyadaki geçici sayfada tuvale çizildi (ürün fotoğrafları ve kupa baskısı sitenin kendi malzemesi), müzik betikle sıfırdan üretildi. Videolar Cloudinary’ye (`karta-baski/video/`) yüklendi; sunucudaki uygulamanın kayıtlı bağlantılarıyla, kapsayıcı içinde geçici betikle gönderildi (anahtar okunup yazdırılmadı). Betik kaydı yinelenen gönderiyi engeller.
- Doğrulama: yayın öncesi dört hesabın adı okundu; Facebook videoları “hazır” ve yayında, Telegram gönderilerinde video görülüyor, bir Instagram Reels sayfasında video açılıyor; TikTok durumu üçünde de “gelen kutusuna gönderildi”. Müzik kulakla dinlenmedi (ses düzeyi ölçüldü, yaklaşık -13 ile -14 LUFS).
- Bağlantılar: Instagram `DgT31vQIsIz`, `DgT4CrDhgM5`, `DgT4Pdhhnv3` (instagram.com/reel/…); Facebook reel `2285403952376681`, `1504280235129686`, `1679578203698237`; Threads `DgT38mTu_5x`, `DgT4JoEJgIP`, `DgT4WcxhrlX`; Telegram t.me/kartabaski/6, /7, /8.
- Açık / dikkat: TikTok taslaklarının metni elle eklenecek (İndirilenler klasöründe dosya var). Sitede video paylaşım özelliği yok; bir sonraki video için aynı geçici yol gerekir. Ürün fotoğraflarından birinde başka bir markanın adı (“MORNING BREW”) görülüyor; videolarda kullanılmadı, sitede kaldırılması önerilir.

## 29.11.2026 — Noktalı “i” bazı yazı tiplerinde noktasız basılıyordu
- Neden: küçük harfi olmayan yazı tipleri “i” harfini noktasız büyük harf çiziyor; kupaya “İYİ Kİ” yerine “İYI KI” basılacaktı. Kullanıcı düzeltilmesini istedi.
- Ne: böyle bir yazı tipinde küçük “i” noktalı “İ” olarak çiziliyor: vitrin, tasarım ekranı, 3D kupa, sepet görseli ve yönetimdeki baskı dosyası birlikte. Yazılan metin değişmez. Etkilenen iki vitrin görseli yenilendi (“DAKİKA DAHA”, “BİR FİNCAN SÜPER GÜÇ”).
- Nasıl: `lib/tasarim/noktali-i.ts`, harfin pikselleri “ı” ya da “I” ile aynıysa noktasız sayar (yazı tipi listesi elle tutulmaz); `ciz.ts` içindeki yazı ve desen yolları bundan geçer.
- Doğrulama: testler, tip denetimi, ayrı kopyada üretim derlemesi; tarayıcıda şablonların ve öne çıkanların 84 yazı tipi tarandı, dördü noktasız çıktı (`bungee`, `monoton`, `luckiest-guy`, `cinzel-decorative`), 20 tipin çizimi gözle kontrol edildi (diğerleri değişmedi).
- Açık / dikkat: kalan yaklaşık 1.180 aile tek tek taranmadı; tanıma çizim sırasında her aileye uygulanır. Daha önce bu yazı tipleriyle verilmiş sipariş varsa baskı dosyası artık noktalı çıkar; müşterinin gördüğü eski önizleme noktasızdır.
- Canlı: 29.11.2026 dağıtıldı (öncesinde yedek ve görüntü etiketi). Vitrinde “İyi ki biz ıslık” Kutlama stilinde “İYİ Kİ BİZ ISLIK” olarak görüldü; yenilenen iki görsel depodakiyle aynı; sunucu kaydında hata yok; disk %82.

## 29.11.2026 — Tanıtım videosuna ses eklendi
- Neden: video sessizdi; kullanıcı ses istedi.
- Ne: `kartabaski-tanitim-30sn-sesli.mp4` (İndirilenler klasöründe; sessiz sürüm de duruyor): hafif bir müzik ve görüntüyle eşleşen yazma, geçiş ve açılma sesleri. Seslendirme (konuşma) yok.
- Nasıl: ses bir betikle sıfırdan üretildi (telifli parça ya da dış hizmet yok), `ffmpeg` ile görüntüye eklendi.
- Doğrulama: süre 30 sn, ses yüksekliği yaklaşık -14 LUFS, tepe -1,3 dB (ölçüm). Kulakla dinlenmedi.

## 29.11.2026 — 30 saniyelik tanıtım videosu hazırlandı
- Neden: kullanıcı süreci anlatan bir tanıtım videosunun, ek bilgi istenmeden hazırlanmasını istedi.
- Ne: 1080×1920, 30 saniyelik sessiz MP4, kapak görseli ve paylaşım metni; bilgisayarın İndirilenler klasöründe (`kartabaski-tanitim-videosu`), depoda değil. Akış: yazarak kupada görme, stil ve renk, hazır şablonlar, tasarım ekranı, sipariş adımları, yılbaşı ve iletişim. Yayınlanmadı.
- Nasıl: ayrı kopyadaki geçici bir sayfa kareleri tuvale çizdi (kupa baskısı sitenin çizim koduyla), `ffmpeg` birleştirdi; telefon ekranları canlı sitenin başsız tarayıcı görüntüsü (istatistiğe sayılmaz). Gerçek üretim çekimi ya da yapay zekâ sahnesi yok.
- Doğrulama: örnek kareler tek tek ve toplu incelendi; süre, ölçü ve biçim `ffprobe` ile bakıldı.
- Açık / dikkat: **sitede hata bulundu.** Küçük harfi olmayan bazı yazı tiplerinde noktalı “i” noktasız basılıyor (“İyi ki” → “İYI KI”). Vitrindeki “Kutlama” stilinde ekranda görüldü; ölçümde `luckiest-guy`, `bungee`, `cinzel-decorative`, `monoton` aynı davranıyor (yaklaşık 30 aile ölçüldü, tamamı değil). Videoda büyük harfe Türkçe kurala göre çevrilerek giderildi; sitede henüz düzeltilmedi.

## 29.11.2026 — Vitrine hazır yazı stilleri ve yılbaşı satırı
- Neden: vitrin yalnız iki yazı tipi sunuyor, şablonlardan ve yılbaşından söz etmiyordu; kullanıcı bu iki önerinin eklenmesini istedi.
- Ne: yazı alanının altında beş küçük karo: düz, el yazısı, kalpli, kutlama ve yılbaşı. Karoya dokununca ziyaretçinin yazısı o düzenle kupada görünüyor; sepete aynen ekleniyor ve tasarım ekranına düzenlenebilir katman olarak geçiyor. Üstte kasım–aralıkta sarı satır: “Yılbaşı kupaları · Sipariş için öneri: 18 Aralık” (19 Aralık’tan sonra tarihsiz), `/yilbasi` sayfasına gider. Düğmelerin yanına “Şablonlar” bağlantısı. Süslü stil seçimi de sayılıyor.
- Nasıl: stiller `lib/vitrin-stil.ts` içinde sıradan tasarım katmanları (katalog yazı tipi kimlikleri, tuvale çizilen şekiller); ana sayfa şablon kataloğunu ve yazı tipi listesini yüklemez (ortak yükleyici `lib/tasarim/yazi-dosya.ts`). Fotoğraf eklenince yalnız iki düz stil kalır. Yılbaşı satırı sunucuda hesaplanır (`lib/yilbasi-satiri.ts`).
- Doğrulama: testler, tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili tarayıcıda 360×640 ve 390×664’te düğme ilk ekranda, yatay taşma yok; üç stil, tasarım ekranına geçiş, sepete ekleme (yazı sepet satırında görünüyor), fotoğrafla süslü karoların gizlenmesi, 1440×800.
- Açık / dikkat: 18 Aralık yalnız 2026 için bir öneridir, teslim garantisi değildir; her yıl güncellenmeli. Gerçek telefonda denenmedi.
- Canlı: 29.11.2026 dağıtıldı (öncesinde yedek ve görüntü etiketi). 390×664 benzetimde satır, beş karo ve düğmeler ilk ekranda; üç stilin yazı tipi sunucudan indi; yılbaşı stili tasarım ekranına katman olarak geçti (deneme sırasında sayaç kapalıydı). Sunucu kaydında hata yok; disk %81.
- Telefonda (29.11.2026): kullanıcı vitrinin kendi telefonunda düzgün göründüğünü bildirdi (telefon modeli ve denenen adımlar belirtilmedi).

## 29.11.2026 — Ana sayfa vitrini telefonda tek ekrana sığdırıldı
- Neden: vitrin incelemesinde telefonda ana düğmenin ilk ekranın altında kaldığı, klavye açılınca kupanın görünmeyebildiği ve yazdıktan sonra tasarım ekranına geçiş olmadığı görüldü; kullanıcı önerilerin doğrudan uygulanmasını istedi.
- Ne: telefonda kupa, yazı alanı, yazı tipi/fotoğraf düğmeleri, kulp renkleri ve ana düğme ilk ekranda. Yazı alanına dokununca sayfa kupayı alanın üstünde görünür tutuyor. Yazınca ya da fotoğraf ekleyince iki düğme: “Sepete ekle” ve “Tasarıma devam et” (yazı, yazı tipi, fotoğraf, yerleşim ve kulp rengi tasarım ekranına geçiyor). Vitrinde yazma, fotoğraf ekleme ve düğme tıklamaları sayılıyor (İstatistikler → Etkileşimler → Ana sayfa vitrini). Masaüstü görünümü ikinci düğme dışında aynı.
- Nasıl: aktarım sekmede bir kez okunan kayıtla (`lib/tasarim/devir.ts`); tasarım ekranında ön yüze konur, yarım kalan tasarım “geri al” ile döner. Telefonda alan başlıkları görsel olarak gizli (ekran okuyucu okur), kupa altındaki fiyat bağlantısı düğmenin altında, fotoğraf ayarlarında “Ortala” ve ipucu gizli. Sayaç `hero` (`HERO_ACTIONS`), sayfa açılışı başına bir kez.
- Doğrulama: testler, tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili tarayıcıda 360×640, 390×664, 390×760 ve 1440×800: yatay taşma yok, düğme ilk ekranda, yazı ve fotoğraf tasarım ekranına geçti, sepete ekleme çalıştı.
- Açık / dikkat: gerçek telefonda (özellikle iPhone klavyesiyle kaydırma) denenmedi. Vitrine şablon örnekleri ve yılbaşı satırı eklenmedi (öneri olarak duruyor). Sayaçlar yeni; karşılaştırma için birkaç hafta veri gerekir.
- Canlı: 29.11.2026 dağıtıldı (öncesinde yedek ve görüntü etiketi). 390×664 benzetimde düğme ilk ekranda; yazı yazılıp “Tasarıma devam et” ile tasarım ekranına geçtiği görüldü (deneme sırasında sayaç kapalıydı). Sunucu kaydında hata yok.

## 29.11.2026 — Deneme baskısı seti hazırlandı
- Neden: ekranda iyi görünen bazı yerleşimlerin (ince çizgi, açık renk, koyu dolgu, küçük beyaz yazı) baskıda nasıl çıktığı bilinmiyor; kullanıcı önerilen deneme setini istedi.
- Ne: 10 riskli şablonun baskı dosyası (panelle aynı ölçü, aynalıları dahil) ve ne aranacağını söyleyen kontrol listesi. Dosyalar depoda değil, bilgisayarın İndirilenler klasöründe (`kartabaski-deneme-baskisi`).
- Nasıl: ayrı kopyadaki geçici bir sayfa, `drawPrint` ile Lüks Kupa baskı ölçüsünde çizdi.
- Doğrulama: on dosya toplu görünümde incelendi. Basılmadı.
- Sonuç (29.11.2026): kullanıcı hepsinin iyi olduğunu bildirdi; şablonlarda değişiklik gerekmedi.

## 29.11.2026 — Eskiyen 35 blog yazısı daha güncellendi
- Neden: taramada eski tasarım ekranının sınırlarını anlatan yazılar kalmıştı (“40 karakter”, “üç satır”, “yalnız ilk fotoğraf görünür”, “Düz yazı / El yazısı”, eski düğme adları); kullanıcı hepsinin yapılmasını istedi.
- Ne: yalnız eskiyen cümle, soru-cevap, özet ve iki başlık değişti (“Kupaya Yazı…” ve “Yılbaşı Mesajları…” artık 40 karakter sınırı demiyor). Yayın durumu, tarihler ve adresler aynı. Taramada görünen 36 yazıdan biri yanlış eşleşmeydi, dokunulmadı.
- Nasıl: geçici betik; önce yedek, her eski parça belirtilen satırda birebir bulunmalı, yazılardan biri yedekten sonra değiştiyse hiçbiri yazılmaz. Kod değişmedi.
- Doğrulama: 35 kayıt geri okundu. Yeniden taramada eşleşen 5 yazının hepsinde yeni, doğru metin var. Canlı sayfalar önbellek yenilenince (en geç 6 saat) görünür; ekranda bakılmadı.
- Açık / dikkat: ana sayfadaki hızlı yazı alanı hâlâ 40 karakterdir.

## 29.11.2026 — Şablonlardan günlük sosyal medya paylaşımı
- Neden: kullanıcı, şablonların her gün kupa üstünde bir görselle mevcut paylaşım sistemine girmesini istedi.
- Ne: Paylaşım Paneli’ne “Günlük şablon paylaşımı” türü eklendi: Instagram, Facebook, Threads, Telegram ve Pinterest (“Hazır Şablonlar” panosu); saat panelden (varsayılan 16:00). Tür kapalı gelir; açılana kadar sıraya bir şey girmez. 85 kare görsel (yılbaşı şablonları ve 12 başlıktan dörder örnek). Görseller incelenirken bulunan iki yerleşim hatası düzeltildi: mühür şablonlarında yaylı yazı ve noktalı harfler halkaya değiyor, plaka kodu üst üste biniyordu (63 şablon); “Yeni yıl yeni ben” şablonunda süs başlığın üstündeydi. Vitrin görselleri yeniden üretildi (36 görsel değişti).
- Nasıl: `lib/paylasim/sablon.ts` (sıra ve metinler: kasım–aralıkta yılbaşı şablonları gün aşırı, aynı başlık art arda gelmez, hepsi paylaşılınca en eskisinden başlar); planlayıcı ve yayın adımı yeni türü tanır. Görseller `tools/vitrin-uret/` içindeki `window.__sosyal()` ile üretilir. Ürünler okunamazsa yalnız şablon paylaşımı sürer, ürün paylaşımlarına dokunulmaz.
- Doğrulama: 827 test, tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili panelde tür açılıp üç günlük sıra, metin ve 360 piksel görünümü incelendi. Hiçbir platforma gönderim denenmedi.
- Açık / dikkat: paylaşımın başlaması için panelden kutunun işaretlenmesi (ve panel canlı modda değilse “Canlıya al”) kullanıcının işidir. Şablon eklenip değiştikçe görseller yeniden üretilmeli.
- Canlı: 29.11.2026 dağıtıldı (öncesinde yedek ve görüntü etiketi). Yeni görseller canlıda depodakiyle birebir aynı; site açılıyor, yönetim sayfası girişe yönlendiriyor. Canlı panele girişle bakılmadı.

## 29.11.2026 — Şablon vitrini, yılbaşı sayfası ve şablon ölçümü
- Neden: şablonlar yalnız tasarım ekranının içinde görünüyordu; kullanıcı önerilen vitrin, yılbaşı hazırlığı ve ölçüm işlerinin yapılmasını istedi.
- Ne: `/sablonlar` ve her başlık için `/sablonlar/…` sayfaları (kupa seçici, kupa üzerinde örnekler), `/yilbasi` sayfası (eşe, ofis çekilişine, öğretmene, aileye, arkadaşa bölümleri ve toplu sipariş), ana sayfa ve ürün sayfasında şablon şeritleri, menüde “Şablonlar”. Örneğe dokununca tasarım ekranı o şablonla açılır. 31 yeni yılbaşı şablonu (toplam 1.146). Seçilen ve sepete giren şablonlar sayılır; yeterli veri olunca tasarım ekranında “Popüler” grubu ve panelde iki liste görünür. Telefonda kesilen “Tasarla ve sepete ekle” alt düğmesi düzeltildi.
- Nasıl: görseller önceden üretilir (`tools/vitrin-uret/`, kupa fotoğrafının üstüne gerçek çizim; 486 görsel, yaklaşık 6,5 MB), vitrin sayfaları şablon kodunu yüklemez. Ölçüm kişisel veri tutmayan günlük sayaçlara `tpl` ve `tplc` olarak yazılır; sıralama altı saatte bir hesaplanır.
- Doğrulama: testler (vitrin görseli–şablon eşleşmesi dahil), tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili tarayıcıda yılbaşı ve başlık sayfaları, vitrinden tasarıma geçiş, ana sayfa ve ürün şeridi, 360 piksel.
- Açık / dikkat: şablon eklenince ya da sırası değişince vitrin görselleri yeniden üretilmeli. Fotoğraflı örneklerde müşteri fotoğrafı yerine çizim görünür. “Popüler” grubu veri birikene kadar görünmez.
- Canlı: 29.11.2026 dağıtıldı (öncesinde yedek ve görüntü etiketi). `/sablonlar`, `/sablonlar/yilbasi`, `/yilbasi`, site haritası ve `llms.txt` açılıyor; olmayan başlık 404. 360 pikselde taşma yok; ana sayfa ve ürün sayfası şeridi, ürün sayfasındaki yapışık düğme ve şablon bağlantısının tasarım ekranında şablonu uygulaması görüldü. Sunucu kaydında hata yok.

## 29.11.2026 — Hazır tasarım küçük resimleri ortalandı
- Neden: kullanıcı ekran görüntüsüyle “Hazır tasarımlar” kartlarında tasarımın aşağı kayıp yarım göründüğünü bildirdi.
- Ne: kartlarda tasarım, baskı alanındakiyle aynı biçimde (çevresindeki boş pay atılmış, ortalanmış) tam görünüyor.
- Nasıl: `HazirKart` artık görseli `img` yerine tuvale `drawPrint` ile çizer (`readyLayers`, kaynakta `trim`); yalnız ekrandaki kart çizilir. Sorun, kart yüksekliği orandan geldiği için görselin yüzde yüksekliğinin çalışmamasıydı.
- Doğrulama: tip denetimi, tasarım testleri, ayrı kopyada üretim derlemesi; sahte verili tarayıcıda canlıdaki 14 görselle bakıldı.
- Ek düzeltme: iki görselin köşesindeki neredeyse görünmeyen soluk leke boş payın atılmasını engelliyor, tasarım küçülüp alta kayıyordu. `contentBounds` (`lib/trim.ts`) artık küçük (içeriğin %2’sinden az), soluk ve ayrı duran parçaları saymaz; koyu küçük noktalar ve büyük soluk bölümler korunur. Aynı kural yönetim panelindeki baskı dosyasında da geçerli.

## 29.11.2026 — Eski tasarım ekranını anlatan 10 blog yazısı güncellendi
- Neden: kullanıcı, kaldırılan konfigüratörü ya da eski tasarım ekranını anlatan 10 yazının da güncellenmesini istedi.
- Ne: yalnız eskiyen cümle, ara başlık, özet, etiket ve sık sorulanlar değişti; `kupa-tasarlama-sayfasi-nasil-kullanilir` baştan yazıldı. Yayın durumu ve planlı tarihler aynı.
- Nasıl: geçici betik; önce yedek, her eski parça birebir bulunmalı, yazılardan biri yedekten sonra değiştiyse hiçbiri yazılmaz (tek işlem). Kod değişmedi, dağıtım yok.
- Doğrulama: kayıtlar geri okundu. Canlı sayfalar önbellek yenilenince (en geç 6 saat) görünür; ekranda henüz bakılmadı.
- Açık / dikkat: taramada 37 yazı daha (19 yayında, 18 planlı) eski sınırları anıyor olabilir (“40 karakter”, “üç satır”, “ilk fotoğraf görünür”, “Düz yazı / El yazısı” seçenekleri). Yeni tasarım ekranında yazı kutusu 120 karakter ve 5 satır alır; ana sayfadaki hızlı yazı alanı hâlâ 40 karakterdir. Güncellenmeleri kullanıcıya soruldu.

## 29.11.2026 — Konfigüratörü anlatan blog yazısı şablonlara göre yenilendi
- Neden: sayfa kaldırılınca `/blog/konfigurator-ile-hazir-desen-secmek` olmayan bir özelliği anlatıyordu; kullanıcı güncellenmesini istedi.
- Ne: yazının başlığı “Hazır Şablonlarla Kupa Tasarlamak” oldu; özet, metin, etiketler ve sık sorulanlar yeni tasarım ekranını anlatıyor. Adres ve kapak görseli aynı kaldı.
- Nasıl: yalnız bu belge, geçici bir betikle (yönetici bağlantısı, önce yedek, yedekten sonra değiştiyse durur) güncellendi; kod değişmedi, dağıtım yapılmadı.
- Doğrulama: kayıt geri okundu, “konfigüratör” sözü kalmadı. Canlı sayfa önbellek yüzünden eski hâlini gösterebilir: en geç 6 saatte ya da sıradaki otomatik yazı yayımlanınca yenilenir; yenilenmiş hâli ekranda henüz görülmedi.
- Açık / dikkat: konfigüratörü hâlâ anan 7 yazı var (yayında: `tasarimi-olmayanlar-icin-kupa`, `luks-kupa-250ml`, `afilli-porselen-kupa-180ml`; planlı: `sinav-donemindeki-ogrenciye-hediye`, `kedi-sahiplerine-hediye-kupa`, `muzik-severlere-hediye-kupa`, `minimalist-kupa-tasarimi`). Eski tasarım ekranını (iki yazı tipi) anlatan 3 yazı var: `kupa-tasarlama-sayfasi-nasil-kullanilir`, `el-yazisi-mi-duz-yazi-mi`, `porselen-motto-fincan-yuvarlak-kulp`. Güncellenmeleri kullanıcıya soruldu. Doğrudan veritabanına yazılan yazı değişikliği önbelleği temizlemez; panelden kaydetmek hemen temizler.

## 29.11.2026 — Trend şablonlar, hazır tasarımlar şablonlara taşındı, “Kendin Tasarla” kaldırıldı
- Neden: kullanıcı telefonda denedi; var olanlar kalarak çok daha yaratıcı şablonlar (güncel sosyal medya kalıpları dahil) istedi. Ayrı “Kendin Tasarla” sayfasına gerek kalmadığını, oradaki görsellerin şablonlar arasında ve yine panelden eklenebilir olmasını, tasarımın kupaların sepete ekleme adımından açılmasının yeterli olduğunu söyledi.
- Ne: şablon sayısı 761’den 1.115’e çıktı; yeni başlıklar Trend ve meme, Telefon ekranı, Oyun dünyası, Kelime oyunu (isimlerden bulmaca, mors, ikilik), Fiş ve etiket, Retro ve poster, Grafik ve gösterge, Günler ve aylar; var olan başlıklara dergi kapağı, koleksiyon kartı, koordinat, takımyıldız, kalp atışı, karakter kartı. Süslere 31 yeni boyanabilir şekil. Panelden eklenen görseller şablonların başında “Hazır tasarımlar” grubunda. `/konfigurator` sayfası, menü ve alt bilgi bağlantıları kaldırıldı (adres ana sayfaya yönlenir); ana sayfa bloğu şablonları anlatıyor. Yönetim panelinde “Konfiguratör” yerine “Hazır Tasarımlar”; bardak ekleme ekranları kaldırıldı.
- Nasıl: yeni kalıplar `sablon/kalip2.ts`, içerik `trend.ts`, `oyun.ts`, `etiket.ts`, `retro.ts`, `ekler.ts`. Akım araştırması web aramasıyla yapıldı; hiçbir uygulama, marka, film ya da karakter görseli ve şarkı sözü kullanılmadı, kalıplar kendi çizimimiz. Görseller sunucuda `lib/hazir-tasarimlar.ts` ile okunur (önbellek etiketi `designs`); seçilince `Side.ready` olur (`applyReady`), şablon seçilince kalkar. `configurator_cups` verisi silinmedi; eski sepet ve siparişlerdeki `konfig-` satırları okunmaya devam eder.
- Doğrulama: 809 test, tip denetimi, lint, ayrı kopyada üretim derlemesi. Sahte verili tarayıcıda 1.115 şablon gerçek yazı tipleriyle ölçüldü, yeni olanlar ekranda gözle incelenip düzeltildi; 360 pikselde hazır tasarım seçme ve ardından şablon seçme denendi. Gerçek baskı ve yönetim panelinde gerçek görsel yükleme denenmedi.
- Canlı: yedek ve eski imaj etiketi alınıp yayımlandı; depodan silinen dosyalar sunucuda silinmeyip kenara taşındı. `/konfigurator` ana sayfaya yönleniyor; 360 pikselde 14 hazır tasarım, bir tasarım ve bir sohbet şablonu seçme doğrulandı, konsolda hata yok.
- Açık / dikkat: bir blog yazısı hâlâ kaldırılan konfigüratörü anlatıyor (`/blog/konfigurator-ile-hazir-desen-secmek`); güncellenmesi ya da yayından alınması kullanıcıya soruldu. Bazı hazır görsellerin boşluk ya da leke içermesi görseli küçük gösteriyor.
- Açık / dikkat: yeni şekil adları siparişlerde geçer, değiştirilmemeli. Tasarım ekranının ilk yükü büyüdü (yaklaşık 265 kB). Meme akımları hızlı eskir; `trend.ts` ara ara tazelenmeli. Hazır tasarım görsellerinin kullanım hakkı yükleyenin sorumluluğunda.

## 29.11.2026 — “Düzenler” şablon kitaplığına dönüştü (761 şablon)
- Neden: kullanıcı “Düzenler” bölümünün “Şablonlar” olmasını ve bütün başlıklarda çok daha fazla, yaratıcı seçenek istedi.
- Ne: tasarım ekranında 30 grupta 761 şablon (doğum günü, yaş günü, sevgili, düğün, aile, bebek, kahve, mizah, 36 meslek, spor, hobi, evcil dost, özel günler, kurumsal, çoklu fotoğraf, isim, baş harf, burçlar, 81 il). Resimli grup şeridi, her grubun ana ekranda kendi sırası, arama, “isim yazın” alanı (küçük resimler o isimle görünür). Boş fotoğraf yerleri tuvalde artılı kutu olarak bekler; fotoğraf eklendikçe sırayla oturur. Süslere boyanabilir 46 şekil (“Şekiller”) eklendi.
- Nasıl: içerik `lib/tasarim/sablon/` altında kategori dosyaları ve ortak yerleşim kalıpları (`kalip.ts`); şekiller tuvalde çizilir (`sekiller.ts`, katman seti `kt`, genişlik oranı `wide`). `applyTemplate` artık `{ layers, slots }` döner; boş yerler `Side.slots` içinde taslakta ve yüz kopyasında korunur, baskıya girmez. Uzun isim yandaki süse taşmasın diye isim yazısına durduğu yere göre genişlik sınırı verilir. Küçük resimler yalnız ekrandayken çizilir.
- Doğrulama: 807 test (yeni `tasarim-sablon.test.ts`: yazı tipi, süs, yer tutucu, fotoğraf sırası, kopya şablon), tip denetimi, lint, ayrı kopyada üretim derlemesi. Sahte verili tarayıcıda 761 şablonun tamamı gerçek yazı tipleriyle ölçüldü (üst üste binme, taşma, görünmeyen yazı) ve ekranda gözle bakıldı; 12 karakterlik isimle de denendi. Masaüstü ve 360 piksel: grup seçme, arama, isim yazma, iki fotoğraf yerine yükleme, şekil ekleme. Gerçek telefonda ve gerçek baskıda denenmedi.
- Canlı: sunucuda yedek ve eski imaj etiketi alınıp yayımlandı; 360 pikselde şablon arama ve seçme, yazı tiplerinin yüklenmesi ve 3D kupa doğrulandı, konsolda hata yok. Sunucu diski yaklaşık %79 dolu.
- Açık / dikkat: şekil adları kayıtlı siparişlerde geçer, değiştirilmemeli. Tasarım ekranının ilk yükü şablonlarla büyüdü (yaklaşık 243 kB); ana sayfaya yüklenmez.

## 29.11.2026 — Arka yüz seçeneği tuvalin üstüne alındı
- Neden: kullanıcı telefonda iki yüzlü baskı seçeneğini bulamadı (Kupa panelinde, renklerin altında kalıyordu).
- Ne: tuvalin üstünde her zaman “Ön yüz” ve “Arka yüz ekle” görünür; eklenince iki yüz arasında geçiş ve kaldırma düğmesi var. Boş yüzde “diğer yüzün aynısını koy”; telefonda kaybolan “hepsini sil” ve “diğer yüze kopyala” Katmanlar panelinde. Aynı seçici Kendin Tasarla sayfasında da var.
- Nasıl: `YuzSecici` (`components/tasarim/Studyo.tsx`). Yüz kaldırılınca içeriği ekrandayken saklanır, yeniden eklenince geri gelir.
- Doğrulama: testler, tip denetimi, lint; sahte verili tarayıcıda 360 ve 390 piksel (ekleme, kopyalama, silme, kaldırıp geri ekleme).

## 29.11.2026 — Tasarım arayüzü stüdyo düzenine geçti
- Neden: kullanıcı telefonda denedi; işlevler iyi ama arayüz metin ağırlıklı. Canva benzeri, grafik tabanlı bir arayüz istedi (masaüstü ve telefon, tasarımla ilgili bütün ekranlar).
- Ne:
  - `/tasarla` ve `/konfigurator` tam ekran stüdyo: koyu üst çubuk (geri al, katmanlar, indir, sepete ekle), tuval ve 3D kupa birlikte, telefonda altta simge çubuğu ve alttan panel, masaüstünde solda simge şeridi ve panel, tuvalin üstünde araç çubuğu. Bu iki sayfada site menüsü ve alt bilgi yok.
  - Seçenekler yazı yerine resim: düzenler, yazı stilleri, desenler, şekil/filtre/kırpma/efekt/kavis küçük resimleri (müşterinin fotoğrafı ve yazısıyla), renk yuvarlakları, süs grubu simgeleri, katman küçük resimleri.
  - Öğe seçilince simge araç çubuğu; her araç tek ayar paneli açar. Yazıya çift tıklayınca yazma paneli.
  - Adet, not ve “tasarımım yok” sipariş penceresine taşındı; pencerede tasarımın görüntüsü var.
- Nasıl: `components/tasarim/` yeniden kuruldu (`Studyo.tsx`, `AracCubugu.tsx`, `panel/`, `Kucuk.tsx`, `studyo.css`, Phosphor simgeleri `ikonlar.tsx`). Katman modeli, çizim, sipariş ve sunucu kuralları değişmedi. 3D sepet görseli artık ekrandaki alan boyundan bağımsız sabit ölçüde alınır (panel açıkken kupa alanı küçülebiliyor).
- Doğrulama: 793 test, tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili tarayıcıda 360, 390 ve 1366 piksel: düzen, yazı, yazı tipi, efekt, fotoğraf şekli ve filtresi, süs, desen, kupa rengi, katmanlar, iki yüz, sipariş penceresi, sepete ekleme, konfigüratörden tasarıma geçiş. Gerçek telefonda klavye açıkken görünüm denenmedi. Yayın sonrası canlıda tasarım ekranı (390 ve 1366 piksel) ve konfigüratör açılıp hazır düzen uygulandı (PR #64).
- Açık / dikkat: telefonda panel açıkken yer kalmazsa 3D kupa gizlenir, baskı alanı kalır.

## 28.11.2026 — Tasarım ekranı yenilendi, sosyal hesap bağlantıları eklendi
- Neden: kullanıcı sitedeki iletişim alanlarına bütün sosyal hesapları, tasarım ekranına da çok sayıda yazı tipi, yazıyı kupa üstünde baskı sınırı içinde taşıma ve yaratıcı araçlar istedi; önerilen üç paketin tamamını onayladı.
- Ne:
  - Instagram, Facebook, TikTok, Threads, Telegram, Pinterest: sayfa altı, ana sayfa iletişim bölümü, Hakkımızda, arama verisi (`sameAs`) ve `llms.txt`.
  - Tasarım ekranı katmanlı: 1.269 yazı tipi (hepsinde Türkçe harfler doğrulandı), birden fazla yazı, renk, kavis, çerçeve/gölge; 1.446 boyanabilir + 1.591 renkli süs (Türkçe arama); fotoğraf şekli, kırpma, renk ayarı, kenarlık, arka plan silme; kolaj; tekrarlı desen; 20 hazır düzen; geri al/yinele; yarım kalan tasarımın cihazda saklanması; bulanıklık uyarısı; görsel indirme.
  - Öğe baskı alanında da 3D kupanın üstünde de sürüklenir; yazı ve süs alandan çıkamaz.
- Nasıl:
  - Model ve çizim `lib/tasarim/` (`model.ts`, `ciz.ts`); ölçüler baskı alanına oranlı, ekran, 3D, sepet görseli ve 2400 px yönetim şablonu aynı işlevle çizilir. Eski sepet ve siparişler eski yoldan çizilir; tasarım ekranında açılınca katmanlara çevrilir.
  - Yazı tipi listesi `tools/yazi-tipi-katalogu.mjs` ile üretilir (Fontsource; her ailenin karakter tablosu okunur). Dosyalar `/api/yazi-tipi` ile kendi alan adımızdan gelir, sunucu bir kez indirip Docker biriminde saklar; ziyaretçi dış adrese bağlanmaz.
  - Süsler Phosphor ve Fluent Emoji Flat (ikisi de MIT) npm paketlerinden derlemede `public/suslar` altına yazılır (`tools/sus-hazirla.mjs`, git'e girmez).
  - Siparişte yazı özeti ve arka plan isteği sunucuda katmanlardan üretilir; listede olmayan tip düz yazıya döner, olmayan fotoğrafı gösteren tasarım reddedilir.
- Doğrulama: 793 test, tip denetimi, lint, ayrı kopyada üretim derlemesi; sahte verili tarayıcı denemesi (düzen, sürükleme, yazı tipi ve süs seçimi, fotoğraf, arka plan silme, sepet, taslak, eski satır düzenleme, iki yüz, sipariş kaydı, yönetim şablonu, 360 px). Gerçek telefonda parmakla deneme yapılmadı. Yayın sonrası canlıda sayfalar, yazı tipi ve süs adresleri, tasarım ekranında hazır düzen ve yazı tipi seçici, ana sayfa vitrini denendi (PR #63).
- Açık / dikkat: sunucudaki `yazi-tipleri` biriminde indirilen tipler birikir. Yeni süs seti ya da paket sürümü değişirse eski siparişteki adlar korunmalı. Tarayıcının gösteremediği fotoğraf (HEIC) siparişe eklenir ama şablonda yerleştirilemez.

## 28.11.2026 — TikTok uygulaması incelemeye gönderildi
- Neden: kullanıcı hazırlanan videolarla başvurunun gönderilmesini istedi.
- Ne: "KartaBaski" uygulamasının Production sürümü incelemede ("In review").
- Nasıl: geliştirici sayfasında boş kalan form dolduruldu (simge, açıklama, kategori "Business", kullanım şartları ve gizlilik adresleri, web platformu, açıklama metni, iki demo videosu, Login Kit ve Content Posting API, yönlendirme adresi; kapsamlar yalnız `user.info.basic` ve `video.upload`; Direct Post kapalı). Web adresi doğrulaması için sondaki `/` gerekti.
- Doğrulama: kaydettikten sonra sayfa yenilendi, alanlar kalıcıydı; gönderim sonrası "is in review" uyarısı görüldü.
- Açık: TikTok'un yanıtı. Videoda izin ekranı görünmediği için reddedilebilir; o durumda web videosu yeniden çekilecek. Onay gelince sunucuya sandbox yerine canlı anahtar ve gizli anahtar yazılacak (kullanıcı girer), hesap yeniden bağlanacak.

## 28.11.2026 — TikTok demo videoları hazırlandı (yarım: izin ekranı görünmüyor)
- Neden: TikTok incelemesi için kullanıcının iki ekran kaydı yüklemeye hazırlanacaktı.
- Ne: web (28 sn) ve telefon (26 sn) videosu MP4 olarak, İngilizce adım altyazılarıyla; dosyalar kullanıcının bilgisayarında, depoda değil.
- Nasıl: ffmpeg ile kayıt programı ve pencere geçişi kırpıldı; telefon kaydının başındaki kişisel içerik bulunan bölüm çıkarıldı; ses kaldırıldı.
- Doğrulama: kare örnekleri gözle kontrol edildi; iki dosya hatasız çözülüyor, H.264, 2 MB altında.
- Açık: web videosunda TikTok izin ekranı görünmüyor (hesap daha önce izin vermiş) ve yeniden bağlandıktan sonra hesap adı gösterilmiyor; izin TikTok uygulamasından kaldırılıp web kısmı yeniden çekilmeli.

## 28.11.2026 — TikTok ilk taslak gönderildi; gönderi başına en fazla 5 etiket (PR #59)
- Neden: doğrulamadan sonra deneme taslağı gitti; kullanıcı TikTok'un 5'ten fazla etikete izin vermediğini bildirdi.
- Ne: TikTok'a giden başlık + açıklamada toplam en fazla 5 etiket.
- Nasıl: `lib/tiktok-utils.ts` `limitHashtags`; `buildPhotoDraftBody` içinde uygulanıyor, böylece tüm gönderim yolları kapsanıyor.
- Doğrulama: taslak `/admin/tiktok` sayfasında "Taslak gönderildi" görünüyor (kullanıcı ekranı); 756 test ve derleme; sunucuda yedek ve imaj etiketi (`onceki-20261128-132456`), derleme 0, konteyner sağlıklı. Yeni sınırla canlıda taslak henüz gönderilmedi. Disk %78; haftalık temizlik zamanlı.
- Açık: demo videosu, Production incelemesine gönderme; TikTok "Otomasyon açık" kapalı.

## 28.11.2026 — TikTok sandbox alan adı doğrulama dosyası yayında (PR #57)
- Neden: ilk deneme taslağı `url_ownership_unverified` hatası verdi; sandbox, URL doğrulamasını canlı uygulamadan ayrı istiyor.
- Ne: yeni imza dosyası `public/` altına eklendi ve yayına alındı; eski dosya duruyor.
- Nasıl: URL prefix `https://www.kartabaski.com/`. Sunucuda yedek ve imaj etiketi (`onceki-20261128-130758`), `docker compose up -d --build`.
- Doğrulama: derleme 0, konteyner sağlıklı; iki dosya ve ana sayfa canlıda 200.
- Açık: kullanıcı TikTok'ta "Verify"e basacak, sonra `/admin/tiktok` üzerinden taslağı yeniden deneyecek. Sunucu diski %78 dolu.

## 28.11.2026 — TikTok hesabı bağlandı (sandbox), profil dolduruldu
- Neden: kullanıcı TikTok'a devam edilmesini ve profilin doldurulmasını istedi.
- Ne: sandbox'ta hedef hesap, Login Kit (yönlendirme adresi), Content Posting API ve `user.info.basic` + `video.upload` eklendi; site `/admin/tiktok` üzerinden hesaba bağlandı. Profilde ad, logo ve biyografi (tanım, WhatsApp, site adresi) var.
- Nasıl: geliştirici ayarlarını kullanıcı yaptı. Hatalar sırayla `non_sandbox_target` (hedef hesap yoktu) ve `redirect_uri` (Login Kit eklenmemiş/kaydedilmemişti). Web sitesi biyografiyi kaydetmedi; kullanıcı kaydetti.
- Doğrulama: sunucuda TikTok bağlantısı ve hesap adı kayıtlı (salt okunur kontrol); profil ekran görüntüsünde biyografi görünüyor. Taslak gönderimi henüz denenmedi.
- Açık: sandbox'ta alan adı (pull_by_url) doğrulamasının durumu, bir deneme taslağı, demo videosu, Production incelemesine gönderme. Paylaşım paneli hâlâ önizlemede; sıra yalnız iki ürün içeriyor ("Sırayı yeniden kur" basılmadı).

## 28.11.2026 — Hikâyede yazılar fotoğrafın dışında (PR #54)
- Neden: kullanıcı yazıların kupayı ve fotoğrafı kapattığını bildirdi.
- Ne: ad üstte, fotoğraf ortada temiz, fiyatlar ve site adresi altta.
- Nasıl: `lib/paylasim/metin.ts` `hikayeUrl` (yerleşim `HIKAYE` sabitinde); test yazıların fotoğraf alanına girmediğini denetliyor.
- Doğrulama: üç gerçek ürün fotoğrafıyla görsel kontrol; 754 test, lint, derleme; sunucuda yedek ve imaj etiketi (`onceki-20261128-015627`), derleme 0, konteyner sağlıklı.
- Açık / dikkat: düzeltmeden önce (04:49 TR) panelden "Hemen paylaş" ile bir Tabaklı Kahve Fincanı hikâyesi eski düzende Instagram ve Facebook'a yayınlanmış; Telegram'a giden TikTok bağlantısı da eski düzende. Bu, ilk gerçek Instagram ve Facebook hikâye gönderimi ve ikisi de başarılı. Sıra henüz yeniden kurulmadı (tek ürün).

## 28.11.2026 — Paylaşım fiyat onayları tamamlandı (11/11)
- Neden: canlıda yalnız bir ürün onaylı görünüyordu; kullanıcı gösterilen fiyat tablosunu onaylayıp kalan 10 ürünün onaylanmasını istedi.
- Ne: 10 ürüne `priceTiers` ve `priceTiersSource` yazıldı.
- Nasıl: kademeler canlı açıklamalardan uygulamanın ayrıştırıcısıyla üretildi; sunucuda yalnız onaysız ve açıklaması değişmemiş ürüne, işlem (transaction) içinde yazıldı. `updatedAt` değiştirilmedi (eski otomasyon yeniden denemesin).
- Doğrulama: yazım sonrası 11 aktif ürünün 11'i onaylı. Sıra henüz yeniden kurulmadı.
- Açık: kullanıcı panelde "Sırayı yeniden kur" deyip sırayı kontrol edecek, sonra "Canlıya al". Tabaklı Kahve Fincanı'nda 45+ kademesi yok (açıklamada da yok).

## 28.11.2026 — Paylaşım paneli: sıra yenileme ve fiyat etiketi düzeltmesi (PR #51)
- Neden: canlıda ilk fiyat onayından sonra sıra yalnız o ürünle doldu; sonraki onaylar dolu saatlerin arkasında bekleyecekti. Fiyat satırında "(1 adet)" öncesi çift iki nokta görünüyordu.
- Ne: önizleme modunda fiyat onayı, gönderilmemiş sırayı silip yeniden kuruyor; "Sırada" sekmesinde "Sırayı yeniden kur" düğmesi. Etiketlerdeki fazla iki nokta yalnız gösterimde atılıyor (onay bozulmuyor).
- Nasıl: önce test, sonra `yenilenecekler` (plan.ts), `clearPending` (depo.ts), `yenileAction` (actions-paylasim.ts), `etiket` (metin.ts). Canlıda ve durdurulmuşken sıraya dokunulmuyor.
- Doğrulama: 754 test, lint, derleme; sunucuda yedek ve imaj etiketi (`onceki-20261128-013427`), derleme 0, konteyner sağlıklı, ana sayfa 200. Canlı durum: önizleme, 1/11 onaylı, 14 bekleyen, yayınlanan 0. Düğme canlıda tıklanmadı.
- Açık: kalan 10 ürünün fiyat onayı, sonra "Canlıya al" (kullanıcıda). Hikâyede yazının yeri ortada kaldı.

## 28.11.2026 — Paylaşım sistemi aşama 1 uygulandı ve yayına alındı (önizleme)
- Neden: kullanıcı "plana başla" dedi.
- Ne: `/admin/paylasim` paneli; ürün karuselleri ve fiyatlı hikâyeler için otomatik sıra, fiyat onayı, kapak seçimi, erteleme/düzenleme/iptal/hemen paylaşma, platform ve saat ayarı. Sistem önizleme modunda; "Canlıya al" kullanıcıda.
- Nasıl: plan sırasıyla, her adım önce testle. `lib/paylasim/` (saf modüller + depo, yayıncılar, cron turu), cron'a `paylasim` adımı, Facebook sayfa hikâyesi, canlı modda eski ürün otomasyonlarının susması. Denemede bulunan iki şey düzeltildi: hiçbir platforma gitmeyen paylaşım "yayınlandı" sayılmıyor; onay penceresi panel biçiminden ayrıldı. Hikâyede beyaz boşluk yerine fotoğrafın bulanık kopyası.
- Doğrulama: 750 test ve lint geçti. Sahte verili test kopyasında 360 px ve masaüstünde fiyat onayı → sıra oluşması → hemen paylaş akışı denendi (bağlantı olmadığı için hedefler atlandı); hikâye görseli ve beyaz zemin ölçümü gerçek Cloudinary görseliyle çalıştı. Gerçek platforma paylaşım denenmedi. Canlı: sunucuda yedek ve imaj etiketi (`onceki-20261128-011220`) alındı, derleme 0 ile bitti, konteyner sağlıklı; ana sayfa 200, `/admin/paylasim` girişe yönlendiriyor (307), zamanlayıcı adresi anahtarsız 401. `paylasim` cron adımı canlıda henüz çalışmadı (ilk tur sabah).
- Açık: kullanıcı panelde fiyatları onaylayacak, sırayı kontrol edip canlıya alacak; Facebook hikâyesi ve Telegram albümü ilk canlı paylaşımda doğrulanmalı. Aşama 2: izin kutusu ve müşteri paylaşımları.

## 28.11.2026 — Paylaşım sistemi aşama 1 uygulama planı
- Neden: kullanıcı tasarımı onaylayıp plana geçilmesini istedi.
- Ne: `docs/superpowers/plans/2026-11-28-paylasim-asama-1.md` (9 görev: fiyat kademeleri, kapak ve sıra, planlayıcı, metin ve hikâye görseli, depo, yayıncılar ve cron, eski otomasyonun devri, panel, yayın).
- Nasıl: mevcut paylaşım modülleri okundu. Tasarıma göre dört küçük değişiklik planın başında yazılı (fiyat onayı açıklama satırlarının özetiyle; hikâyede 7 kademeye kadar; eski iki panel ekranı bu aşamada kalır; gönderi bağlantıları bu aşamada yok). Facebook hikâye uç noktaları resmi belgeden kontrol edildi.
- Doğrulama: yalnız belge; plandaki kod henüz çalıştırılmadı.
- Açık: uygulama. Sistem "önizleme" modunda yayına alınacak; canlıya almak kullanıcı onayıyla.

## 28.11.2026 — Paylaşım sistemi tasarlandı (yarım: gözden geçirme ve uygulama)
- Neden: kullanıcı, paylaşımların tek panelden yönetilen ve müdahale edilebilen tek bir sistemde toplanmasını istedi.
- Ne: tasarım belgesi `docs/superpowers/specs/2026-11-28-paylasim-sistemi-design.md` (ürün karuselleri, fiyatlı hikâyeler, izinli müşteri paylaşımları, sipariş rehberi, Pinterest fotoğraf akışı, tek panel).
- Nasıl: sorularla sohbette netleştirildi ve onaylandı; mevcut paylaşım modülleri okunarak yazıldı. Canlı ürün sayfalarında 11 ürün, 77 renk sayıldı; ürünlerin çoğunda ana görsel tek, diğer fotoğraflar renklerin altında. Fiyat satırları ürünler arasında farklı biçimde yazılmış.
- Doğrulama: yalnız belge; kod ve canlı ayar değişmedi.
- Açık: kullanıcının belgeyi gözden geçirmesi, uygulama planı, aşama aşama kurulum. Mevcut otomasyon bu sürede olduğu gibi çalışıyor.

## 28.11.2026 — TikTok sandbox ve doğrulama (yarım: hedef kullanıcı, kapsamlar, demo videosu)
- Neden: TikTok incelemesi demo videosu istiyor; onaysız uygulama sandbox'ta gösterilir.
- Ne: alan adı doğrulaması (URL prefix, imza dosyası `public/`) yayında ve doğrulandı. Sandbox oluşturuldu, sunucuya sandbox client key yazıldı (`TIKTOK-KAYDEDILDI`).
- Nasıl: imza dosyası PR #45 ile eklendi ve yayına alındı. Sandbox ilk denemede `non_sandbox_target` hatası verdi: hedef kullanıcı (Target Users) listesi boş; hesap henüz eklenmedi. Sandbox kapsamları da henüz eklenmedi.
- Doğrulama: `/admin/tiktok` 307 (giriş yönlendirmesi, beklenen); konteyner sağlıklı.
- Açık: Target Users'a @kartabaski eklenecek, sandbox'a kapsamlar (`user.info.basic`, `video.upload`) ve ürünler eklenecek, sonra demo kaydı ve Production incelemesi gönderimi.

## 27.11.2026 — TikTok geliştirici kaydı, Kullanım Şartları sayfası yayında (yarım: uygulama incelemesi)
- Neden: TikTok Content Posting API için uygulama kaydı ve incelemede istenen Kullanım Şartları sayfası gerekiyordu.
- Ne: `/kullanim-sartlari` sayfası eklendi ve yayına alındı (PR #43). TikTok'ta "KartaBaski" uygulaması ve "KAR-TA BASKI" kuruluşu oluşturuldu.
- Nasıl: sayfa mevcut gizlilik sayfasının yapısıyla yazıldı; metin taslak, içinde adres ya da dükkân bilgisi yok. Yayın: sunucuda yedek (`kartabaski-yedek-20261127-204413.tgz`) ve eski imaj etiketi (`onceki-20261127-204413`) alındı, `docker compose up -d --build` çalıştırıldı.
- Doğrulama: testler 722/722 geçti; canlıda `/kullanim-sartlari` 200, ana sayfa 200, konteyner healthy.
- Açık: TikTok'ta gizlilik adresi doğrulaması (URL özellikleri, doğrulama metni bekleniyor), Web URL alanı, demo video (zorunlu), sonra Client Secret'ın sunucuya girilmesi ve `/admin/tiktok` ile bağlama.

## 27.11.2026 — Pinterest yönlendirme adresi eklendi, durum belgelendi (yarım: Trial onayı)
- Neden: kullanıcı "şimdi yapılacakların hepsini yapalım" dedi; anahtar Trial onayına kadar görünmediği için yapılabilen tek adım yönlendirme adresiydi.
- Ne: uygulamaya `https://www.kartabaski.com/api/pinterest/callback` eklendi. Gizli anahtar hâlâ "trial erişimi bekliyor" durumunda kullanılamıyor.
- Nasıl: uygulama ayarları sayfası, "Yeniden yönlendirme URI'leri" alanı.
- Doğrulama: uygulama sayfasında adresin listede olduğu görüldü.
- Açık: Pinterest onay maili (kullanıcı haber verecek). Sonra anahtar sunucuya yazılacak, `/admin/pinterest` ile bağlanacak, otomatik paylaşım için onay alınacak. Mail gelmeden devam edilemez.

## 27.11.2026 — Pinterest geliştirici uygulaması oluşturuldu (yarım: anahtar ve bağlama)
- Neden: Pinterest API ile otomatik pin paylaşımı için uygulama kaydı gerekiyordu.
- Ne: "KartaBaski Paylasim" uygulaması oluşturuldu; durum "Trial erişimi bekliyor". Uygulama simgesi (logo) yüklendi.
- Nasıl: developers.pinterest.com/apps/connect formu. Site ve gizlilik adresi (`/gizlilik`), amaç metni, kullanım "pin oluşturma", hedef kitle "işletmeler", veri erişimi "Evet, benim" (kendi pano ve pinlerini okumak için, panolar otomasyonda bulunmalı). reCAPTCHA kullanıcı tarafından işaretlendi.
- Doğrulama: uygulamalar sayfasında uygulama listelendi, "Trial erişimi bekliyor" görüldü.
- Açık: uygulama gizli anahtarı kullanıcıda, sunucuya kullanıcı girecek. Yönlendirme `/api/pinterest/callback` uygulama ayarlarına girilecek; `/admin/pinterest` üzerinden bağlama ve otomatik paylaşım onayı yapılacak. Trial onayı gelene kadar pinler yalnız hesap sahibine görünür.

## 27.11.2026 — Pinterest işletme hesabına geçildi (yarım: geliştirici uygulaması)
- Neden: geliştirici uygulaması işletme hesabı istiyor; kullanıcı dönüştürmenin yapılmasını istedi.
- Ne: hesap işletme hesabı oldu. İşletme adı "KAR-TA BASKI", ülke Türkiye, site adresi girildi; tür "çevrimiçi satıcı veya pazaryeri", hedefler çevrimiçi satış ve site trafiği, odak "kendin yap ve el işleri", reklam "planlamıyorum".
- Nasıl: Pinterest işletme kurulum soruları (tarayıcıda). Reklam ya da ödeme adımı açılmadı.
- Doğrulama: kurulum sonrası başlangıç önerileri ekranı geldi; profil sayfasında ad, hakkında ve site bağlantısı duruyor, sayfa verisi işletme (partner) hesabı gösteriyor.
- Açık: geliştirici uygulaması (developers.pinterest.com/apps, yönlendirme `/api/pinterest/callback`), anahtarların sunucuya girilmesi, panelden bağlama, otomatik paylaşım için kullanıcı onayı. Web sitesi sahiplenme (claim) yapılmadı; paylaşım için gerekmiyor. Sonra TikTok.

## 27.11.2026 — Pinterest profili dolduruldu (yarım: işletme hesabı ve uygulama)
- Neden: kullanıcı hesabı açtı (`kartabaski`) ve profilin doldurulmasını istedi.
- Ne: ad "KAR-TA BASKI", hakkında metni (tanım, teslimat, WhatsApp), logo yüklendi; web sitesi alanında site adresi var.
- Nasıl: Pinterest ayarları tarayıcıda. Sekme arka plandayken ayar sayfaları boş kalıyor; profil sayfasındaki kalem simgesi ve dosya alanı ile yüklendi.
- Doğrulama: profil sayfasında ad, hakkında ve logo görüldü. Site adresi `http://` biçiminde görünebiliyor (site https'e yönlendirir).
- Açık: hesap kişisel görünüyor; geliştirici uygulaması için işletme hesabına dönüştürülmeli (koşul kabulü, kullanıcı onayı). Panolar bilerek açılmadı: otomasyon ihtiyaç oldukça kendi açar.

## 27.11.2026 — Pinterest kurulumu başladı
- Neden: sosyal medya sırasındaki sıradaki platform.
- Ne: tarayıcıda Pinterest oturumu yok; işletme hesabı oluşturma formu açıldı.
- Nasıl: pinterest.com/business/create. E-posta ve parola kullanıcıda.
- Doğrulama: yok (henüz hesap açılmadı).
- Açık: işletme hesabı (açılacak ya da giriş); sonra geliştirici uygulaması, yönlendirme `/api/pinterest/callback`, anahtarlar sunucuda, panelden "Pinterest'e bağlan". Deneme erişiminde pinleri yalnız hesap sahibi görür; herkese açık için Standard başvurusu gerekir (docs/SOSYAL_MEDYA_KURULUM_2.md).

## 27.11.2026 — Threads profili tamamlandı, ilk gönderi yayında
- Neden: kullanıcı Threads profilinin uygun şekilde doldurulmasını istedi.
- Ne: biyografi (tanım + WhatsApp numarası), "Online mağaza" (site) ve "Telegram kanalı" bağlantıları eklendi. Ad ve logo hazırdı; adres yazılmadı.
- Nasıl: threads.com profil düzenleme penceresi (tarayıcıda). Ekran görüntüsü sık sık zaman aşımına uğradı; erişilebilirlik ağacıyla tıklandı.
- Doğrulama: sayfa yenilendikten sonra biyografi ve bağlantılar profilde görüldü. İlk model gönderisi 22:17'de profilde (saat aralığı dışında olduğu için elle "şimdi paylaş" ile atılmış görünüyor).
- Açık: "10 profili takip et" ve ilgi alanları bilerek yapılmadı.

## 27.11.2026 — Threads bağlandı
- Neden: sosyal medya sırasındaki sıradaki platform.
- Ne: "KartaBaski Paylasim" uygulamasına "Access the Threads API" kullanım durumu ve `threads_content_publish`, `threads_manage_replies` izinleri eklendi (`threads_basic` hazırdı).
- Nasıl: Meta geliştirici panelinden. @kartabaskii için Threads Tester daveti denendi.
- Doğrulama: davet rol listesinde görünmüyor; threads.com/@kartabaskii "Threads hesabını nasıl oluşturmak istediğini seç" ekranına yönleniyor, yani hesabın Threads profili yok görünüyor.
- Deneme: kullanıcı onayladı (ad tercihi `kartabaski`, olmazsa `kartabaskii`). Web kaydı "Instagram ile devam et" ile giriş formu arasında dönüyor; profil açılamadı, parola gerektiren adım kullanıcıda. Instagram ile açılan Threads profili Instagram kullanıcı adını alır.
- Sonradan: kullanıcı Threads profilini açtı; Threads Tester daveti gönderildi, durum "Pending".
- Tamamlanan: kullanıcı daveti kabul etti, User Token Generator ile belirteç üretip panodan sunucuya `THREADS_ACCESS_TOKEN` olarak kaydetti (belirteç sohbete ve depoya yazılmadı). Canlıda Graph `/me` 200 ve `kartabaskii`; panelde @kartabaskii bağlı, 11 model sırada. Giriş notu: web'deki "Instagram ile devam et" döngüye soktu, kullanıcı adı + Instagram şifresiyle giriş yapıldı.
- Sonradan: kullanıcı onayıyla otomatik paylaşım açıldı (günde 3, 10:00–21:00; sayfa yenilenince "Açık" kaldı).
- Açık: ilk Threads gönderisi henüz atılmadı, ilk tur izlenmeli. Belirteç 60 günlük, kod yeniliyor; ilk 24 saatte yenileme denemesi hata verebilir.

## 27.11.2026 — Facebook sayfa profili tamamlandı, ilk gönderi yayında
- Neden: düzeltme sonrası gönderi yayınlandı; kullanıcı sayfa profilinin tamamlanmasını istedi.
- Ne: profil fotoğrafı (logo), kapak görseli (sitedeki gerçek kupa fotoğraflarıyla), telefon, e-posta (sitedeki iletişim adresi), site ve Telegram kanalı bağlantıları, Instagram hesabı, "Daha fazla bilgi al" eylem düğmesi (siteye). Adres ve çalışma saati bilerek girilmedi.
- Nasıl: Facebook arayüzünden tarayıcıda. Kapak, HTML'den Playwright ile üretildi (kobalt zemin, Archivo). Meta'nın pazarlama e-postaları kapatıldı.
- Doğrulama: logo, kapak, telefon, e-posta, bağlantılar ve Instagram sayfada görüldü; eylem düğmesi menüde "düzenle" olarak görünüyor (ziyaretçi görünümü ayrıca denenmedi).
- Sonradan (aynı akşam): kullanıcı parolasını girdi, `facebook.com/kartabaski` açılıyor. Kullanıcı onayıyla Facebook otomatik paylaşımı açıldı (günde 3, 10:00–21:00; sayfa yenilenince "Açık" kaldı). Açıldığında saat aralığı dışındaydı; ilk otomatik tur henüz izlenmedi.
- Açık: WhatsApp bağlantısı numaraya gelen onay koduyla yapılır (kullanıcıda). info@kartabaski.com adresinin e-posta aldığı doğrulanmadı.

## 27.11.2026 — Facebook yayın hatası (#200 publish_actions) giderildi
- Neden: ilk otomasyon turu "(#200) publish_actions" hatasıyla gönderi atamadı.
- Ne: sayfaya yazmadan önce sayfanın kendi belirteci alınıyor; env'deki sistem kullanıcısı belirteci yeterli, yeni belirteç gerekmedi.
- Nasıl: `lib/facebook-page.ts` içine `withPageToken` eklendi (`/{sayfa}?fields=access_token`); gönderi, bağlantı ve düzenleme çağrıları bunu kullanıyor. İzinler zaten tamdı (`pages_manage_posts` dahil); ilk "izin eksik" tahmini yanlıştı.
- Doğrulama: jest 722/722, `lib` için tsc ve eslint temiz; canlıda salt okunur Graph kontrolünde sayfa belirteci alınabiliyor. Gerçek gönderi henüz atılmadı.
- Açık: Facebook otomatik paylaşımı kullanıcı tarafından kapatıldı; açılmadan önce onaylı bir test gönderisi atılmalı. Hata almış kayıtlar panelden "Tekrar dene" ile yeniden denenebilir.

## 27.11.2026 — Facebook sayfası oluşturuldu ve sistem kullanıcısına bağlandı (yarım: gönderi testi ve otomatik paylaşım kapalı)
- Neden: sosyal medya sırasında Facebook sayfası gerekiyordu; sayfa yoktu.
- Ne: KAR-TA BASKI işletme portföyü altında "Kar-Ta BASKI" Facebook sayfası açıldı (kategori: Butik Mağaza; açıklamada adres ya da çalışma saati yok). Sayfa "KartaBaski Otomasyon" sistem kullanıcısına atandı (İçerik ve Topluluk hareketleri). Sayfa kimliği sunucu `.env` içinde `FACEBOOK_PAGE_ID` olarak tanımlandı; belirteç de `FACEBOOK_PAGE_ACCESS_TOKEN` olarak sunucuda.
- Nasıl: uygulamaya "Manage everything on your Page" kullanım durumu eklendi; belirteç Asla süreli, pages izinleriyle üretildi. İlk denemede Business Settings'te görünen kimlik sayfa kimliği sanıldı; Graph /me/accounts ile gerçek sayfa kimliği bulundu ve düzeltildi.
- Doğrulama: konteyner sağlıklı; Graph ile sayfa adı ve yayında olma durumu okunabiliyor. Gönderi atılmadı (test gönderisi yapılmadı).
- Açık: Facebook otomatik paylaşımı kapalı; açılmadan önce test gönderisi ve kullanıcı onayı gerekir. Belirteç yalnızca sunucuda; sohbet ve depoda yok.

## 27.11.2026 — Instagram doğrulaması graph.facebook.com'a taşındı (yarım: belirteç yapıştırılıp doğrulanacak)
- Neden: Meta'da kurulan Instagram bağlantısı bir sistem kullanıcısı belirteciyle yapıldı; uygulama ise Instagram Login uç noktası (graph.instagram.com) ile doğrulamaya çalıştığı için her denemede "Cannot parse access token (kod 190)" hatası alındı. Belirteç Meta'da geçerliydi (graph.facebook.com üzerinden hesap "kartabaskii" olarak döndü).
- Ne: `lib/instagram.ts` API adresi graph.facebook.com/v26.0 oldu; hesap doğrulaması kullanıcı kimliğiyle yapılır (`/{id}?fields=id,username`); sistem kullanıcısı belirteci yenilenmediği için yenileme atlanır. Çağıran iki yerdeki argüman kaldırıldı.
- Nasıl: belirteç sohbete ya da koda yazılmadı; panelde ve sunucu `.env` dosyasında kullanıcı tarafından girildi. Firestore'daki eski (geçersiz) belirteç panelden yeniden kaydedilerek üzerine yazılmalı; panel önce Firestore değerini kullanır.
- Doğrulama: `npx jest` 720/720 geçti; `lib` için `tsc` ve eslint temiz (kalan tsc hataları eski `.next` çıktısı ve önceden var olan test tipleri). Canlıda `.env` ve konteyner belirteci görüyor (uzunluk kontrolü); Graph çağrısı 200 ve kartabaskii döndürdü.
- Açık: panelde "Kaydet ve doğrula" ile yeni belirteç kaydedilmeli; sonra Instagram otomatik paylaşım açılabilir (şu an kapalı).

## 27.11.2026 — Telegram kanalı açıldı ve otomatik paylaşım başladı (yarım: Instagram sırada)
- Neden: sosyal medya otomasyonları sırayla kurulacaktı; ilk adım Telegram kanalı.
- Ne: herkese açık kanal "KAR-TA BASKI" (@kartabaski) açıldı, logo ve açıklama girildi. Yönetici botu yalnızca "Gönderi gönder" ve "Gönderileri düzenle" yetkileriyle kanal yöneticisi yapıldı. Test gönderisi (tabaklı kahve fincanı, "Satışta") kanala gitti. Otomatik paylaşım açıldı: günde 3 gönderi, 10:00–21:00.
- Nasıl: sunucu `.env` dosyasına `TELEGRAM_CHANNEL_ID=@kartabaski` eklendi, konteyner `--force-recreate` ile yeniden başlatıldı. Bot tokenı ve yönetici paneli girişi kullanıcı tarafından yapıldı; sohbete yazılmadı. Kanal ayarları Telegram arayüzünden tarayıcıda yapıldı.
- Doğrulama: konteyner sağlıklı (healthy); test gönderisi panelde "Satışta" olarak göründü. Otomatik turların zamanlaması canlıda henüz izlenmedi.
- Açık: Instagram (@kartabaskii) kurulumu başlamadı. Kanaldaki ilk otomatik gönderilerin saatleri bir gün sonra kontrol edilmeli.

## 27.11.2026 — Fiyatlar fiyat listesine göre güncellendi
- Neden: sitede çelişen fiyatlar vardı; kullanıcı güncel fiyat listesini (PDF) verdi.
- Ne: Büyük Beyaz Kupa tek adet 200 → 250 TL; Kahve Fincanı 245 → 250 TL (ürün ve tasarım aracı); Seramik Kahve Fincanı 6'lı tasarımsız 1120 → 120 TL; Sihirli Kupa'dan yanlış “85 TL” satırı kaldırıldı, 2'li set 325 TL eklendi, görsel sayısı 1+2 yapıldı; Porselen Motto Fincan kategorisi Kahve Fincanı; fiyat geçen 23 blog yazısı ve Hakkımızda metni.
- Nasıl: ürün ve yazı kayıtları Firestore'da doğrudan güncellendi (önce yedek, sonra kuru deneme, metin bulunamazsa hiç yazmayan betik). Yayın durumu ve planlar değişmedi. Karşılaştırma cümleleri ve türetilen tutarlar yeni fiyata göre yeniden hesaplandı.
- Doğrulama: yayındaki 11 ürünün fiyat satırları listeyle birebir; tasarım aracında 7 bardak doğru; yazılarda eski tek adet değeri kalmadı; 720 test ve build geçti; canlıda ürün, Hakkımızda ve blog sayfaları denendi (geri dönüş imajı onceki-20261127e), 14 sayfa IndexNow ile bildirildi.
- Açık: listedeki dört ürün sitede yok (İkili Kaşıklı Fincan Seti, Halka Kulplu Kupa, Türk Kahvesi Fincanı ve Seti). Motto kategorisi kullanıcıya sorulmadan benzer porselenlerle aynı yapıldı.

## 27.11.2026 — IndexNow düzeltmesi ve blog sonrası kontrol
- Neden: blog işi bittikten sonra yapılan kontrolde yeni yazıların çoğunun IndexNow'a hiç bildirilmediği görüldü.
- Ne: bildirim artık zamana göre değil, daha önce bildirilen sayfa sürümlerine göre.
- Nasıl: ilk bildirim sırasında yazı listesi önbellekten eski geliyordu; sonradan haritaya düşen yazıların tarihi “son bildirim”den eski olduğu için atlanıyordu. `pendingUrls` (`lib/indexnow-utils.ts`) adres + tarih kaydı tutar (`seo_state/indexnow.sent`). Eski kayıtta bu alan olmadığı için ilk turda bütün adresler yeniden gider.
- Blog kontrolü (canlı): 51 yazının hepsi açılıyor; liste, 2. sayfa ve örnek yazılar 360 px ve masaüstünde taşma, kırık görsel ve sayfa hatası vermedi. Yarım saatlik sunucu zamanlayıcısı sabahtan beri HTTP 200.
- Doğrulama: 720 test ve ayrı kopyada build; canlıya alındı (geri dönüş imajı onceki-20261127d), ilk turda 69 adres kabul edildi.
- Açık: ilk planlı yayın 28.11 10:00'da; henüz görülmedi. `docs/YAPAY_ZEKA_GORUNURLUGU.md` içindeki site içi çelişkiler kullanıcı kararını bekliyor.

## 27.11.2026 — 50 blog yazısı, 30 günlük yayın planı ve öneri raporu
- Neden: yapay zekâ aramalarında görünürlük (kullanıcı isteği).
- Ne: 50 yazı yayında; 28.11–27.12 arası her gün 10:00 ve 18:00 (TSİ) birer yazı planlı (60). Blog 24'lük sayfalara bölündü, ilgili yazılar, stok kapaklarda kaynak satırı.
- Nasıl: `lib/blog-cadence.ts` günde 2, en az 4 saat; cron taslak üretimi yalnız `BLOG_AUTO_GENERATE=1`. Yazılar Admin SDK ile `posts` koleksiyonuna yazıldı (`batch: blog-2026-11-27`; toplu geri alma bu alanla). Eski otomatik planlı taslak silinmedi, takvimden çıkarıldı. Kapaklar `karta-baski/blog/` altında kopya: `docs/BLOG_GORSELLERI.md`. Öneriler: `docs/YAPAY_ZEKA_GORUNURLUGU.md`.
- Doğrulama: 715 test, lint, ayrı kopyada build; yazılar betikle (uzunluk, bağlantı, tekrar, tutar) denetlendi, kapaklar gözle kontrol edildi. İlk planlı yayın henüz gerçekleşmedi (simülasyon testi var).
- Açık: plan sürerken panelde "Şimdi taslak üret" kullanmayın. Ürün açıklamalarındaki çelişkiler (rapor bölüm 2) düzeltilmedi.

## 27.11.2026 — Teknik SEO ve yapay zekâ görünürlüğü
- Neden: sitenin arama motorlarında ve yapay zekâ yanıtlarında daha doğru ve hızlı tanınması (kullanıcı onayladı).
- Ne: `llms.txt`, blog RSS (`feed.xml`), görsel site haritası, IndexNow bildirimi, ana sayfa canonical, temiz ürün arama açıklaması, işletme verisinde iletişim noktası.
- Nasıl: yeni içerik üretmeden var olan veriden. `lib/seo-text.ts` ürün açıklamasındaki süs imlerini ve satır kırıklarını temizleyip özellik + fiyatla 158 karakterlik açıklama kurar. IndexNow ayrı cron adımıdır (`lib/indexnow.ts`, durum `seo_state/indexnow`): blog koduna dokunmadan, site haritasında değişen ürün ve yazıları bildirir. Marka online mağaza olarak anlatılır; adres eklenmez.
- Düzeltme: önceki denetimde “ürün sayfasında arama açıklaması yok” denmişti; yanlıştı (açıklama çok satırlı olduğu için denetim görmemişti). Açıklama vardı ama ✔ imleri ve satır kırıklarıyla uzundu.
- Doğrulama: 696 test, tür kontrolü, ayrı kopyada build ve yerel deneme; canlıya alındı (geri dönüş imajı onceki-20261127b), yeni adresler 200, ilk IndexNow bildiriminde 19 adres kabul edildi.
- Açık: Google/Bing sonuçlarına yansıma günler alır. Fiyat tablosu, karşılaştırma ve soru-cevap sayfaları ayrı iş.

## 27.11.2026 — Bing Webmaster Tools kuruldu
- Neden: Bing dizini bazı yapay zekâ aramalarını da besliyor (kullanıcı isteği).
- Ne: yalnız `https://www.kartabaski.com/` ve site haritası eklendi; Bing durumu “Success”, 19 adres.
- Nasıl: sitenin sahibinin Google hesabıyla giriş (kullanıcı onayladı) ve **Google Search Console'dan içe aktarma** (Bing'in yalnız okuma izni var). Bu yüzden Search Console mülkü ya da izni kaldırılırsa Bing doğrulaması da etkilenir.
- Not: panelde **AI Performance (beta)** raporu var; sitenin yapay zekâ yanıtlarında alıntılanmasını izlemek için kullanılabilir. **IndexNow** menüsü teknik maddeler uygulanırken kullanılacak.

## 27.11.2026 — Google Search Console kuruldu, site haritası gönderildi
- Neden: arama motorları ve onlardan beslenen yapay zekâ aramaları siteyi daha hızlı ve eksiksiz tanısın (kullanıcı isteği).
- Ne: `https://www.kartabaski.com/` URL ön eki mülkü eklendi, sahiplik doğrulandı, `sitemap.xml` gönderildi.
- Nasıl: HTML etiketi yöntemi; kod admin panelinde **SEO Ayarları → Doğrulama kodları → Google** alanına kaydedildi (kod ya da dağıtım gerekmedi). **Bu alan silinirse doğrulama düşer.** Mülk, sitenin sahibinin Google hesabındadır.
- Doğrulama: etiket canlı ana sayfada görüldü; Google sahipliği ve site haritasını kabul etti. Dizine ekleme sonuçları birkaç gün sonra görülür.
- Açık: Google İşletme Profili açılmadı: Google yalnız online hizmet veren markalara profil vermiyor. Pazaryeri ve sosyal profiller, firma rehberleri ve haber siteleri sırada; her yerde aynı ad, telefon ve web adresi kullanılacak, uydurma adres yazılmayacak.

## 27.11.2026 — Çalışma günlüğü kuruldu
- Neden: kullanıcı, yapılan her işin diğer asistan ve modellerin anlayacağı biçimde not edilmesini istedi.
- Ne: bu dosya; `CLAUDE.md` ve `AGENTS.md` içine kayıt kuralı; `docs/DEVAM_NOTLARI.md` başına güncel durum.
- Nasıl: 26-27 Kasım işleri commit ve PR geçmişinden geriye dönük yazıldı. #4-#7 için `docs/DEVAM_NOTLARI.md` geçerlidir.

## 27.11.2026 — Yapay zekâda görünürlük: blog ve teknik SEO (devam ediyor)
- Neden: kullanıcının birinci önceliği sitenin sohbet botlarında ve yapay zekâ aramalarında öne çıkması.
- Ne: ayrı bir oturum 50 blog yazısı yayınlama ve sonraki 30 güne günde 2 yazı planlama işini yürütüyor (sonucunu kendi kaydıyla ekler). Teknik maddeler onaylandı, henüz uygulanmadı; blog işi bitince yapılacak.
- Canlı denetim (salt okuma): botlar siteye erişebiliyor (`robots.txt` açık); eksikler: `llms.txt`, RSS, site haritasında görsel, ana sayfada canonical, bakılan ürün sayfasında arama açıklaması, işletme verisinde adres.
- Uygulanacaklar: ürün açıklamaları, canonical, işletme yapılandırılmış verisi, site haritası görselleri, RSS, IndexNow, `llms.txt`.
- Karar (kullanıcı): marka **online mağaza** olarak anlatılır. Siteye ve içeriğe fiziksel adres, ziyaret ya da çalışma saati eklenmez; her platformda ad ve telefon aynı tutulur.
- Açık: diğer sosyal hesaplar ve kupa ölçüleri kullanıcıdan istendi; gelmeden uydurulmayacak. Search Console ve Bing'e site haritası gönderimi, pazaryeri / sosyal profiller, firma rehberleri ve haber siteleri için kullanıcı onay verdi.

## 27.11.2026 — Telegram yönetim botunun gerçek kurulumu
- Neden: kullanıcı kurulumu kendi tarayıcısından yapmamı istedi.
- Ne: yönetim grubu kuruldu, mevcut site botu bağlandı (`/kur`), botun ve grubun profil resmi site logosu yapıldı.
- Nasıl: bot anahtarını kullanıcı `tools/sunucu/telegram-kur.sh` ile kendisi girdi. Bot resmi Bot API `setMyProfilePhoto` ile; grup resmi grup sahibinin tarayıcısından (bot yönetici olmadığı için `setChatPhoto` reddedildi).
- Açık: diğer yöneticilerin `/katil` yazıp onaylanması gerekiyor. İşletmenin resmi numarası Telegram'da bulunamadı; kullanıcı eklenmesini istemedi.

## 27.11.2026 — Telegram yönetim botu ve sunucu zamanlayıcısı (PR #20)
- Neden: sipariş bildirimi hiç gitmiyordu (sunucuda anahtar yoktu); yöneticiler işleri Telegram'dan yürütmek istedi. GitHub'ın yarım saatlik zamanlanmış işi iki günde yalnız birkaç kez çalışmıştı.
- Ne: bildirimler (yeni sipariş, önizleme cevabı, yorum, otomasyon hatası), düğmeler (sahiplenme, üretime aktarma, aşama, kargo, yorum onayı), komutlar, sabah özeti, hatırlatmalar; site ve disk nöbeti.
- Nasıl: `app/api/telegram` webhook (gizli başlık anahtardan türetilir, ek env yok); `lib/bot.ts` + saf ve testli `lib/bot-utils.ts`; grup ve yöneticiler Firestore `bot/ayar`; panel ile bot aynı sunucu işlevlerini kullanır (`lib/siparis-uretim.ts`). Zamanlayıcı `tools/sunucu/zamanlayici.sh` (ubuntu crontab). Ayrıntı: `docs/TELEGRAM_BOTU.md`.
- Kararlar: grup mesajlarında açık adres, müşteri notu ve fotoğraf yok (KVKK); silme ve fiyat değişikliği yalnız panelde; “teslim edildi” ikinci onaylı.
- Doğrulama: birim testleri, sahte Telegram ile test kopyasında uçtan uca, canlıda grup bağlama.
- Dikkat: `.sh` dosyaları LF kalmalı (`.gitattributes`). Bir bot aynı anda tek webhook'a bağlanır.

## 26.11.2026 — Ayrıntılı adres ve yeni sipariş yönetimi (PR #19)
- Neden: siparişte eksiksiz teslimat adresi istendi; sipariş ve baskı bilgisi ekranının telefonda açık ve işlevsel olması istendi.
- Ne: il / ilçe / mahalle seçmeli adres, posta kodu, başka alıcı, kurumsal fatura; panelde “sıradaki adım” kartı, Baskı / Süreç / Müşteri sekmeleri, indirilebilir (aynalanabilir) baskı şablonu, listede arama.
- Nasıl: `components/address/`, `lib/address.ts`; listeler `tools/adres-verisi.mjs` ile turkiye-api (MIT) 2025 verisinden `public/adres/` altına üretilir, elle düzenlenmez. Baskı şablonu `drawPrint` ile 2400 px.
- Açık: baskı alanı ölçüleri ürün fotoğrafından tahmin; gerçek cm değerleri gelirse düzeltilecek.

## 26.11.2026 — Sipariş kodu ve kodla takip (PR #18)
- Neden: müşteri sipariş numarasıyla durum sorgulayabilsin; silme düğmesi kaldırılsın; yönetici WhatsApp'tan takip bağlantısı gönderebilsin.
- Nasıl: `KB` + 11 karakterlik kod (karışan 0/O, 1/I/L yok); `/siparis-takip` yalnız durum, kargo ve ürün özeti gösterir (kullanıcı kararı: fotoğraf, ad, telefon görünmez); sorgu hız sınırlı; müşteri silme ucu kaldırıldı.

## 26.11.2026 — Yönetim paneli telefona uyarlandı (PR #17)
- Neden: yöneticiler paneli telefondan kullanıyor.
- Nasıl: `app/admin/mobile.css` (≤860px): alt sekme çubuğu, yapışkan kaydet çubuğu, alttan pencereler; 360px taşma yok, dokunma hedefi ≥44px.

## 26.11.2026 — Ürün kaydetme hatası (PR #16)
- Neden: aynı slug'a sahip iki ürün yüzünden kategori güncellenemiyordu.
- Nasıl: benzersizlik yalnız slug değişince denetlenir; hata metni panele döner; sitede aktif ürün gösterilir.

## 26.11.2026 — 3D kupa ve iki yüze baskı (PR #15)
- Neden: müşteri sipariş verirken kupayı döndürerek görsün; bazıları iki yüze ayrı fotoğraf istiyor.
- Nasıl: `components/mug3d/`, `lib/mug3d.ts` (11 model, ürün fotoğraflarından ölçülü, ürün adının başından eşleşir); arka yüz sipariş satırında `back` alanında. Karar: iki yüz aynı fiyat.

## 26.11.2026 — Vitrin, tek sepet, takip, konfigüratör (PR #8-#14)
- Neden: site “yapay zekâ elinden çıkmış” görünmesin; siparişler tek sepetten ve tek panelden yürüsün; WhatsApp'a yalnız sipariş bağlantısı gitsin.
- #8 “Tabela” tasarım sistemi (`app/site.css`). #9 fotoğraf düzenleme, tarayıcıda arka plan silme, galeri. #10 tek sepet; fotoğraflar sipariş anına kadar cihazda, Cloudinary'de kapalı. #11 durum çizelgesi, önizleme onayı, kargo. #12-#13 konfigüratör sepete bağlandı ve yeniden tasarlandı. #14 örnek görseller ürüne bağlandı, sipariş akışındaki üç hata.
- Dikkat: tasarımda degrade, krem zemin, hap rozet, emoji, “01/02/03” yok (bkz. `CLAUDE.md` Styling).

## Sunucu bakımı (26.11.2026)
- Neden: eski yedek ve imajlar diski dolduruyordu; kullanıcı düzenli temizlik istedi.
- Ne: sunucuda haftalık temizlik betiği (son 2 geri dönüş imajı ve son 2 yedek kalır; 7 günden eski ortak derleme önbelleği silinir). Daha fazlasını silmek için kullanıcı onayı gerekir; sunucu başka projelerle ortaktır.

---

## Her sürümde izlenen yol
1. Test, tür kontrolü, lint; kullanıcının geliştirme sunucusu `.next` klasörünü bozmamak için build **ayrı bir kopyada**.
2. Sunucudaki kod yayındaki sürümle karşılaştırılır; yedek alınır, çalışan imaj `onceki-…` adıyla etiketlenir.
3. `git archive` paketi gönderilip özeti (sha256) doğrulanır; derleme arka planda, bitince sağlık durumu denetlenir.
4. Push, PR, birleştirme. PR'daki kırmızı “Vercel” denetimi önemsizdir.
5. Canlı denemede yalnız “QA Test” adlı kayıt açılır ve doğrulanarak silinir; kullanıcının kayıtlarına dokunulmaz.

Girişsiz admin denemesi: proje geçici bir klasöre kopyalanır; Firebase, oturum ve Telegram sahteleriyle değiştirilir; gerçek anahtar kopyalanmaz.
