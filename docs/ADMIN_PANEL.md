# Yönetim paneli ve otomasyonlar (Kasım 2026)

Ümit Spot panelinin mimarisi KAR-TA BASKI'ya uyarlandı. Menü: `lib/admin-nav.ts`.

| Rota | Modül | Ana dosyalar |
|---|---|---|
| `/admin` | Genel Bakış | `app/admin/page.tsx` (tüm modüllerin özet action'ları) |
| `/admin/istatistik` | Site analitiği + Search Console | `lib/analytics-*`, `app/api/track`, `components/SiteTracker.tsx` |
| `/admin/muhasebe` | Satış defteri, giderler, tekrarlayan giderler | `lib/finance*`, `lib/expenses.ts`, `lib/recurring.ts` |
| `/admin/makine` | Üretim hattı: yeni → tasarım → baskı → paketleme → kargoda → teslim | `lib/orders*`, `lib/machine*` |
| `/admin/stok` | Boş kupa stoğu (ürün + renk): ekle / azalt / sayım, uyarı sınırı, hareketler; Makine’de baskıya geçince otomatik düşer; alış tutarı yazılırsa gider olur; bot: `/stok`, `/stokekle`, `/stokazalt` | `lib/stok.ts`, `lib/stok-sunucu.ts`, `lib/actions-stok.ts` |
| `/admin/studio` | Ürün Fotoğrafları: ürün eklenince 1+ fotoğraftan stüdyo çekimleri üretir (onaylı veya doğrudan ekleme) | `lib/photo-auto*`, `lib/image-gen/**` (sağlayıcı adaptörleri) |
| `/admin/video` | Video Stüdyosu: kupa tasarımından müzikli lansman videosu (oto mod, hook, imza, filigran seçimi), herhangi bir sesten video türetme, Hızlı Paylaşım’a gönderme, kayıtlı videolar, müzik ve şablon kitaplığı, “Trend Müzikler” (sosyal medyada en çok kullanılan 24 yerli ve global trend şarkı için BPM kilitli “Viral akım” ve “Estetik lansman” kurguları, kategori süzgeci, kurgu ipucu ve hazır paylaşım metni; ses dosyası yok), “Dini” sekmesi (kaynaklı 218 söz ve 57 “Hayattan” sahne, fotoğraf zeminli 33 görünüm, yaklaşan mübarek günler, hazır paylaşım metni), 28 ilahi için sakin ve ritimli taslaklar, nakarat dakikasıyla (ses dosyası yok), telefonda kaydırılan taslak akışı, bağlantıyla müzik ekleme; video tarayıcıda üretilir; “Kurgu masası”: çizelgeli düzenleme (kes, taşı, katman, geçiş, efekt, yazı, ses), tek dokunuşla otomatik kurma, kupanın bütün renklerine toplu video, kapak, cihazda saklanan taslaklar | `components/video/`, `components/video/kurgu/`, `lib/video/`, `lib/video-admin.ts`, `lib/actions-video.ts` |
| `/admin/sepet-talepleri` | Sepetten WhatsApp'a gelen talepler, "Makineye aktar" | `lib/cart*`, `app/sepet` |
| `/admin/yorumlar` | Davet bağlantılı müşteri yorumları | `lib/reviews*`, `app/yorum/[token]` |
| `/admin/sosyal-medya` + 6 platform | Instagram, Facebook, Threads, Telegram, Pinterest, TikTok | `lib/social-run.ts`, `lib/*-auto.ts` |
| `/admin/paylasim` | Paylaşım Paneli: stoğa dayalı ürün karuseli (günde 1; tek renk ↔ farklı renkler, bütün ürünler dönmeden tekrar yok), hikâye (günde 3; düz beyaz olmayan fotoğraf; `hikaye.ts` şablonu, baskılı örnekler Cloudinary `karta-baski/ornek-baski/`; TikTok'a tek fotoğraflı taslak) ve isteğe bağlı günlük şablon paylaşımı; kapak, saat ve platform ayarı. Yalnız stokta olan ürün ve renk paylaşılır; fiyat üründen okunur (tekli fiyat + çoklu alım notu). Önizlemede sıra oluşur, kendiliğinden yayın olmaz (“Hemen paylaş” gerçekten yayınlar); canlıya alınca eski ürün, hikâye ve kampanya otomasyonu susar | `lib/paylasim/`, `lib/actions-paylasim.ts` |
| `/admin/sosyal-medya/paylas` | Hızlı Paylaşım & Gönderi Havuzu: fotoğraf ya da video (MP4/MOV, 100 MB, 3 sn – 5 dk; tarayıcıdan doğrudan Cloudinary’ye; kapak karesi seçilir, TikTok video metni Telegram’dan gönderilir) yükleyip (müşteri siparişi, ürün, atölye, kampanya) otomatik metinle bağlı tüm platformlarda anında veya sırayla yayınlama (+ isteğe bağlı ücretsiz stüdyo arka planı) | `lib/social-broadcast*`, `lib/social-video*`, `lib/actions-social-broadcast.ts` |
| `/admin/blog` | Blog + planlı yayın, isteğe bağlı otomatik taslak | `lib/posts.ts`, `lib/blog-*` |
| `/admin/seo` | Varsayılan meta, anahtar kelimeler, doğrulama kodları | `lib/seo-*` |

## Otomasyon
- Tek kapı: `GET /api/cron/main` (blog → makine → ürün fotoğrafları → hızlı paylaşım → paylaşım sistemi → 6 sosyal platform). `CRON_SECRET` zorunlu (`Authorization: Bearer …`), yoksa 401.
- Tetikleyici: sunucu crontab'ı (`tools/sunucu/zamanlayici.sh`, 30 dakikada bir, TSİ 07:00–00:30). GitHub iş akışı yalnız elle çalıştırma içindir.
- Yönetim botu: `docs/TELEGRAM_BOTU.md`.
- Sosyal platformlar varsayılan **kapalı**; token girildikten sonra Merkez'den açılır.
- Blog yayını (`lib/blog-cadence.ts`): günde en fazla 2 yazı, iki yayın arası en az 4 saat, planlı saatten en çok 5 dakika önce; TSİ 07:00'den önce yayın yok. Geciken yazılar eskiden yeniye aynı sınırlarla çıkar. Zamanlayıcı bir gün içinde sıradaki tarihi gördükten sonra aynı güne daha erken bir yazı planlanırsa o yazı gecikebilir.
- Blog taslağı: cron yalnız `BLOG_AUTO_GENERATE=1` ise üretir (varsayılan kapalı). `/admin/blog` içindeki "Şimdi taslak üret" her zaman çalışır; üretilen taslak takvime eklenir (`BLOG_AUTO_PUBLISH=0` ise eklenmez). Yaklaşan özel gün konusu hemen sıraya girer ve o günün iki yayın hakkından birini kullanır.
- Blog listesi 6 saat önbellekte tutulur; cron yayını ve panel işlemleri anında yeniler. Firestore'a panel dışından yazılan yazılar listede en geç 6 saatte görünür (panelden bir yazıyı kaydetmek hemen yeniler). Liste sayfaları: `/blog`, `/blog/sayfa/2` … (sayfa başına 24).
- Stok fotoğraflı kapakların kaynağı yazı belgesindeki `coverCredit` alanındadır (`author?`, `source`, `url`, `license`); panelden kapak değişir ya da kaldırılırsa silinir.

## Ortam değişkenleri (sunucu `.env`)
Hepsi isteğe bağlı; eksik olan modül "bağlı değil" gösterip atlanır.
- Genel: `CRON_SECRET`, `TELEGRAM_BOT_TOKEN` (yönetim botu; hedef grup `/kur` ile bağlanır, `TELEGRAM_CHAT_ID` yalnız yedek hedef)
- Blog: `GEMINI_API_KEY` (yoksa şablonla üretir), `GEMINI_MODEL`, `BLOG_AUTO_GENERATE=1` (cron taslak üretsin; varsayılan kapalı), `BLOG_AUTO_PUBLISH=0`
- Ürün Fotoğrafları (biri yeter; panelden seçilir):
  - **Ücretsiz / kredi kartsız:** `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (Cloudflare Workers AI günlük 10.000 ücretsiz neuron, varsayılan `@cf/black-forest-labs/flux-2-klein-4b`, isteğe bağlı `CLOUDFLARE_IMAGE_MODEL`), `HF_TOKEN` veya anahtarsız `HF_FREE_ANON=1` (Hugging Face ZeroGPU Space, varsayılan `black-forest-labs/FLUX.1-Kontext-Dev`, isteğe bağlı `HF_IMAGE_SPACE`).
  - **Ücretli / faturalandırmalı:** `GEMINI_API_KEY` (`GEMINI_IMAGE_MODEL`), `FAL_KEY` (Seedream/Flux, `FAL_IMAGE_MODEL`), `OPENAI_API_KEY` (`OPENAI_IMAGE_MODEL`), `REPLICATE_API_TOKEN` (`REPLICATE_IMAGE_MODEL`).
  - Yeni API eklemek: `lib/image-gen/providers/` altına bir adaptör + `registry.ts`'e bir satır.
- Instagram: `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID`
- Facebook: `FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_ACCESS_TOKEN`
- Threads: `THREADS_ACCESS_TOKEN`, `THREADS_USER_ID`
- Havale / EFT ödemesi: `PAYMENT_IBAN`, `PAYMENT_NAME` (alıcı adı), isteğe bağlı `PAYMENT_BANK`. Yoksa sipariş sayfasında ödeme kartı çıkmaz. Kurallar `lib/odeme.ts`, sunucu `lib/odeme-sunucu.ts`.
- Telegram kanalı: `TELEGRAM_CHANNEL_ID`
- Pinterest: `PINTEREST_APP_ID`, `PINTEREST_APP_SECRET` (OAuth: `/api/pinterest/connect`)
- TikTok: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` (OAuth: `/api/tiktok/connect`)
- Search Console: mevcut `FIREBASE_ADMIN_*` hizmet hesabı Search Console'a kullanıcı olarak eklenmeli.

Kurulum ayrıntıları: `docs/SOSYAL_MEDYA_KURULUM.md` (Meta), `docs/SOSYAL_MEDYA_KURULUM_2.md` (Telegram/Pinterest/TikTok).

## Firestore
Yeni koleksiyonların hepsi yalnızca Admin SDK ile erişilir; `firestore.rules` varsayılan "deny" ile kapalı kalır, kural eklemeye gerek yok.

## Siparişler (`/admin/siparisler`)

- Akış: "Tasarla ve sepete ekle" → `/tasarla/[slug]` → `/sepet` (ad, telefon, KVKK onayı) → fotoğraflar yüklenir → `/siparis/<anahtar>` → WhatsApp'a yalnız bağlantı.
- Sipariş `yeni` olunca rozet çıkar, Telegram yapılandırılmışsa bildirim gider. "Üretime aktar" Makine'de iş açar.
- Bağlantıya oturumu açık yönetici tıklarsa panele gider; müşteri görünümü için `?musteri=1`.
- Görseller Cloudinary `karta-baski/siparisler` içinde kapalı (`authenticated`) tutulur, yalnız `/api/siparis/<anahtar>/gorsel` üzerinden açılır.
- Cron (`orders` adımı): yarım yüklemeler 1 gün, tamamlanan/iptal siparişlerin fotoğrafları 30 gün sonra silinir.
- Takip: müşteri sayfasındaki çizelge üretim hattındaki aşamadan gelir (aşama sipariş ayrıntısından da ilerletilir). Baskı önizlemesi "Onaya gönder" ile eklenir; müşteri onaylar ya da düzeltme ister, rozet çıkar. Kargo firması / takip no / isteğe bağlı https bağlantı.
- Cron (`orderSync`): üretim hattında teslim/iptal olan siparişler kapanır; 30 günlük saklama süresi buradan başlar.
- Kod: `lib/siparis*.ts`, `lib/actions-siparis.ts`, `lib/cloudinary-private.ts`, `app/api/siparis/**`. Tasarım: `docs/superpowers/specs/2026-11-26-tek-sepet-design.md`.
