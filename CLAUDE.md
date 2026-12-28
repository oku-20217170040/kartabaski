# CLAUDE.md

This file provides guidance to AI coding assistants when working with code in this repository.

## Commands

```bash
npm run dev           # Start development server (localhost:3000)
npm run build         # Production build
npm run lint          # Run ESLint
npm run start         # Start production server
npm test              # Run Jest unit tests
npm run test:watch    # Jest in watch mode
npm run test:coverage # Jest with coverage report
```

## Güncel durum ve devir (ÖNCE OKU)

- Yapılan işlerin kaydı (ne, nasıl, neden): `docs/CALISMA_GUNLUGU.md`
- Yarım kalan iş ve sıradaki adımlar: `docs/DEVAM_NOTLARI.md`
- Admin paneli modülleri, otomasyon (`/api/cron/main`) ve env listesi: `docs/ADMIN_PANEL.md`
- Telegram yönetim botu ve sunucu zamanlayıcısı: `docs/TELEGRAM_BOTU.md`
- Canlıya alma (Oracle Docker): `docs/YAYIN.md` ve `docs/DEVAM_NOTLARI.md` bölüm 5
- Veritabanı yedeği ve geri yükleme: `docs/YAYIN.md` (`tools/sunucu/yedek.js`, `geri-yukle.js`)

- Firestore okuma kotası: hangi koleksiyonun okuduğu sunucu günlüğündeki `[okuma]` satırlarında (`lib/okuma-sayaci.ts`)

## Kurallar

- **Her işi not alın.** İş bitince (kod, sunucu, dış hizmet ya da araştırma; yarım kalsa da) `docs/CALISMA_GUNLUGU.md` dosyasının en üstüne neden / ne / nasıl / doğrulama / açık kalanlar kaydı ekleyin. Kayıt aynı iş dalında commit edilir. Depo herkese açık: anahtar, giriş bilgisi, müşteri ya da kişi bilgisi yazılmaz.
- **Commit mesajları her zaman Türkçe yazılmalıdır.** Örnek: `git commit -m "Ürün detay sayfasına zoom özelliği eklendi"`

## Architecture

**KAR-TA BASKI** is an online mug printing (kupa baskı) catalog and order site (Next.js 14 App Router + Firebase + Cloudinary).
There is a cart (`/sepet`) that creates an order, but no online payment: the final price is confirmed over WhatsApp. Prices follow the owner's price list: each product description lists single, set and 45+ tiers, `priceMax` (or `priceMin`) holds the single-unit price, and `configurator_cups.price` must match it. Blog posts quote prices too: update them together.
Blank-mug stock (`/admin/stok`, pure rules `lib/stok.ts`, server `lib/stok-sunucu.ts`, Admin-SDK collections `stok` / `stok_hareket`): kept per product and colour; a colour with no count is untracked (shown "Stokta", never deducted). A Makine job deducts once when it first reaches `baski` or later (returned if moved back before printing, not on cancel). "Tükendi" = on hand minus jobs waiting for print ≤ 0; only the sold-out colour keys reach the client (`components/StokProvider.tsx`), never counts. Storefront labels are exactly "Stokta" / "Tükendi". `STOK_DENEME=1` (local) writes to `stok_deneme*`, adds no expense.
Quantity discount (`lib/indirim.ts`, supersedes the set / 45+ tiers of the old list): default 5+ 10%, 10+ 18%, 15+ 25%, 20+ 30%, 30+ 37%, 45+ 45%; product field `discountTiers` overrides (absent = default, `[]` = none). Counted per product across cart lines; the server recalculates (`unitPrice` discounted, `listPrice` original). The default is edited in `/admin/indirim` (`settings/indirim`, read via `lib/indirim-ayar.ts`; pages must fill `discountTiers` with `tiersFor(p, standard)` before handing a product to the client). Unit costs live in `settings/maliyet`, never on product documents. Static copy must not state tier quantities or percentages.
Gift section (`/hediyelik`, ready-made items without printing; collection `hediyelikler`, closed until `settings/hediyelik.open`; while closed, neither customers nor the admin menu show it: it is reached only through the secret link `/deneme/giris/<settings/hediyelik.anahtar>` (`/deneme`, panel `/deneme/panel`, cookie in `lib/hediyelik-deneme.ts`); never commit the key): product ids are `hed_<id>`, slugs `hed-<id>`, kept out of `products` so they never reach mug pages; stock uses the mug stock system, costs `settings/maliyet`. The gift admin lives inside the panel at `/admin/hediyelik` (menu link only in a trial browser, page also guarded by `isTrial()`; `components/admin/Hediyelik*.tsx`, pure rules `lib/hediyelik-panel.ts`, styles `app/admin/hediyelik.css`; old `/deneme/panel` redirects there). In a trial browser the home hero is replaced by a 3D "choose a scene" hero (`components/hero/DenemeHero*.tsx`, snow globe / candle / plush are photoreal Blender Cycles turntables, 32 frames each, `tools/hediye-model/render.py` → `public/hediye/<kind>/NN.webp`; the player `components/hero/HediyeSahne.tsx` scrubs frames on drag and draws the flame glow and falling snow itself from `components/hero/hediye-meta.ts`; regenerate frames and meta with the header commands of `render.py` after any change); swapped in the browser by the marker cookie so the page stays cached and identical for everyone. In the storefront gifts are part of the product list, not a side strip: `/` mixes them in after every third mug (`lib/hediyelik-liste.ts`, `?tur=kupa|hediyelik`), `/kategoriler` has a tile, mug pages offer "Yanına ekleyin" (`components/hediyelik/YaninaEkle.tsx`), all loaded in the browser via `useHediyeler` so cached pages stay identical. The cart asks for a gift note (`giftNote`, goes to the order, machine job and bot) and, only when switched on in `/admin/indirim` (`settings/paket`), free gift wrap (`giftWrap`). Free shipping: only for carts containing a gift item, goods total (mugs included, after discounts) at or above the threshold on 1–9 pieces ships free (`lib/kargo.ts`, default 1500₺, edited in `/admin/indirim`, `settings/kargo` via `lib/kargo-ayar.ts`, 0 = off); the order stores `freeShipping: true`, which `amountDue` needs. Static copy must not state the threshold.

### Data Flow

- `app/page.tsx` (Server Component) calls `lib/products.ts` → Firestore, wrapped with `unstable_cache` (tags: `['products']`)
- Pages read products only through `lib/products-cache.ts`: cached functions must throw on a read error, never return empty / null (that caches an outage as 404); the last good list on disk (`lib/son-urunler.ts`) is the fallback
- When a product is created/updated/deleted, `revalidateTag('products')` is called via Server Actions in `lib/actions.ts`
- Product images are hosted on Cloudinary; use `cloudinaryUrl()` and `cloudinaryThumb()` helpers from `lib/products.ts`
- Pure helpers (`cloudinaryUrl`, `cloudinaryThumb`, `formatPriceRange`, `whatsappLink`) live in `lib/format.ts` (re-exported from `lib/products.ts`); site URL in `lib/site.ts` (`SITE_URL`)
- Sitemap uses `getProductsServer()` (Admin SDK) because Firestore rules deny public reads
- Client-side filtering/sorting/pagination (12 items/page) is handled in `app/ProductsClient.tsx`

### Data Validation

- All Firestore documents are validated at runtime using **Zod** schemas defined in `lib/schemas.ts`
- Legacy category names (`LEGACY_CATEGORIES` in `types/index.ts`) are mapped to the new ones; unknown categories fall back to `Özel Tasarım` with a `console.warn`
- `ProductSchema` uses `.passthrough()` to allow alias fields and `.catch()/.default()` to tolerate missing/invalid values
- `safeParse()` is used throughout — invalid documents are logged with `console.warn` and skipped
- Never use `as any` to read product fields — use the typed helpers from `lib/product-utils.ts`

### Auth & Admin

- `lib/auth-context.tsx` provides `AuthProvider` + `useAuth()` hook — wraps the entire app in `app/layout.tsx`
- On login, Firebase ID token is stored in an HttpOnly cookie via `POST /api/auth/session`
- `middleware.ts` protects all `/admin/*` routes server-side (redirects to `/admin/login` if no `__session` cookie)
- Admin role is stored in Firestore `users/{uid}` collection — `role: 'admin'`
- Admin routes live under `app/admin/`

### Server Actions

- All product mutations go through `lib/actions.ts` (`'use server'`)
- Each action calls the underlying Firebase function then `revalidateTag('products')`
- Available actions: `createProductAction`, `updateProductAction`, `deleteProductAction`, `toggleFeaturedAction`

### Image Uploads & Deletion

- File uploads go through `POST /api/upload` (server-side, signed Cloudinary upload)
- Image deletion goes through `POST /api/cloudinary-delete` (server-side)
- Images are stored in Cloudinary folder: `karta-baski/urunler/`
- `lib/products-admin.ts` (`'server-only'`) contains admin-specific Firestore operations

### Error Handling

- `components/ErrorBoundary.tsx` — React class component, wraps the app
- `app/error.tsx` — Next.js global error page
- `app/not-found.tsx` — Custom 404 page
- Sentry is configured in `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`

### Firestore Collections

| Collection | Purpose |
|---|---|
| `products` | All product listings |
| `users` | Admin role assignments (`role: 'admin'`) |
| `siparis_talepleri` | Cart orders (Admin SDK only, `lib/siparis.ts`); images are Cloudinary `authenticated` |

### Firestore Security Rules

Rules are defined in `firestore.rules`. The `isAdmin()` helper checks `users/{uid}.role == 'admin'`.
These rules must be deployed via Firebase Console (Firestore → Rules tab).

### Styling

- Storefront design system ("Tabela") lives in `app/site.css` (plain CSS, loaded from `app/layout.tsx`): white background, near-black ink, flat colours taken from mug handles (`--brand` cobalt, `--sun`, `--red`, `--navy`, …). No gradients, paper textures, cream backgrounds, pill badges, mono "eyebrow" labels, 01/02/03 index numbers or italic accent words. Reuse its classes (`.btn`, `.section`, `.page-head`, `.product-grid`, `.pdp-*`, …) instead of inline styles; never add hardcoded hex colours in components (the hero palette lives in `lib/vitrin.ts`)
- One UI font family via fontsource: Archivo variable (`--sans`; `--serif` is a legacy alias). Print fonts never style the UI. Hierarchy comes from the width axis: headings expanded (`font-stretch` 112–125%), prices and the phone number condensed (62–72%). Shantell Sans (`--hand`) only for the handwriting option in the hero
- Copy is plain, concrete Turkish addressing the visitor as "siz"; no invented workshop jargon ("kalıp", "atölye seçkisi", "prova")
- Homepage hero is chosen in `/admin/vitrin` ("Ana Sayfa Hero", `settings/hero`, read by `lib/hero-ayar.ts`; preview at `/hero-onizleme/[id]`). Four choices (`lib/hero.ts`): `raf` sliding shelf (default), `boy` true-size lineup, `hepsi` one name on every mug, `latte` the classic hero described below (`components/HeroSection.tsx`, keep it). The three new ones (`components/hero/`) show every active product with a 3D model (`lib/hero-kupalar.ts`), render with one shared offscreen renderer (`components/mug3d/raf-render.ts`, SVG silhouettes `lib/siluet.ts` until three.js loads) and share the mug builder with the designer (`components/mug3d/kupa.ts`). The saucer cup settles when it arrives; the magic mug warms while pressed. The phone one-screen rule holds for them too. Their default mug colour is a coloured one, never white (`colouredFirst`), and a photo opens the same editor as the classic hero (`components/VitrinPanel.tsx`, takes the mug model and a live 3D renderer).
- Classic (`latte`) hero: the Latte Fincanı (`HERO_MUGS`, `HERO_PRODUCT_SLUG`) as a real-time three.js model (`components/mug3d/HeroMug3D.tsx` + `vitrin-scene.ts`, loaded lazily over a pre-rendered still; with data saving on, only after the first touch). It turns by itself while untouched (slower with reduced motion), and the visitor turns, tilts and zooms it by touch / mouse: no buttons, no guide lines. The body is lathed from the same profile as the Blender model; only the handle is a file (`public/vitrin/latte/latte-kulp.glb`, `model.py --glb`). The stills (`<colour>.webp`, `model.py` then `webp.py`) use the same framing, with the canvas print preview (`components/MugPreview.tsx`, mirrored) as fallback. As in the designer, the front face is the one seen with the handle on the left. The Lüks Kupa photos (`VITRIN_MUGS`) now serve only the template showcase. Handle colour changes the whole hero colour. Adding a photo opens `components/VitrinPanel.tsx` (lazy): the designer's flat board (`Tahta`) for front and back beside a live 3D mug; photo and text layers only, state in `lib/vitrin-tasarim.ts` (no font or template catalog), and the hero text field is replaced by edit / remove buttons. Backgrounds are removed in the browser (`lib/remove-background.ts`, U-2-Net `public/models/u2netp.onnx`; `public/ort/` is copied by `tools/copy-ort.mjs` before dev/build). Photos leave the browser only when the order is created on `/sepet`. The print-sample mosaic (`components/PrintWall.tsx`) uses the `b-*` images there
- Hero on phones (≤560px) must fit one screen: mug, text, choices and the main button (check 360×640). No hero adds to the cart (owner's choice): the single button opens the designer, which, once the visitor types or adds a photo, receives text and font, or both sides' layers and photos, through `lib/tasarim/devir.ts` (undo returns the old draft). Counted as the `hero` analytics event (`HERO_ACTIONS`)
- Under every hero a dark "products below" band (`.vitrin-asagi`, in `components/hero/Hero.tsx`); on the home page the product list follows the hero directly, before `PrintWall`
- Hero text styles (`lib/vitrin-stil.ts`): plain and handwriting are legacy text; the decorated ones are ordinary layers (catalog font ids, canvas shapes), offered only without a photo, and must not import the template or font catalog (shared loader `lib/tasarim/yazi-dosya.ts`). The winter style (`lib/kis-satiri.ts`) shows from November to February; no hero has a winter link band (owner's choice). No New Year content anywhere (owner's choice)
- 3D mug preview (`components/mug3d/`, specs in `lib/mug3d.ts`, three.js loaded lazily via `Mug3DLazy`), used in `/tasarla`. Every catalogue shape has a model (cups sold with a saucer or coloured handle use finish `set`; Seramik Termos has no handle: silicone sleeve is the matte `band`, the lid is the `kapak` object in its GLB, `lid` = lid height, and its 25.5 cm print wraps the whole cup) traced from the product photo, then stretched to the real height / diameter and print area in `REAL_SIZES` (cm, supplier Teknofinal or our catalog; `fitToSize`, print width is split over the two sides) and matched by the start of the product title (`mugModelFor`); unknown titles fall back to the product photo. The flat print template (`lib/mug-print.ts`) is shared by 2D and 3D. The thermos body is three parts (ceramic with a step, `kilif` sleeve, lid group); on the homepage heroes they join when it comes to the centre or is tapped (`lib/termos-birlesme.ts`). Body, lip, foot, inside, band and saucer are lathed in the browser from `components/mug3d/profiller.ts`; handles are Blender models (`public/mug3d/<id>.glb`, parts `boyun` body colour / `tutamak` handle / `alt` band; Latte reuses the hero handle), rebuilt after changing a handle path in `lib/mug3d.ts` with `blender -b --factory-startup -P tools/kupa-model/model.py -- public/mug3d [ids]` (no render). Light and glaze are in `studyo.ts` (a copy of the hero studio; models with `studio: 'porcelain'` use a softer room matched to white product photos). Handles whose width changes (`set`, `tabakli`) are not tubes: outer / inner edge points are traced from the photo with `trace().outline()` (`Tube.half`, optional colour limit `cut`). `taper` (Elegance) makes the print surface follow a narrowing wall. `__tests__/mug3d.test.ts` pins every print area: stored designs depend on it The glass mug (`cam`, finish `glass`) is drawn by `components/mug3d/cam.ts`; `printGround` is the colour behind its flat board. Sold-out mugs come last in every product list (`soldOutLast` in `lib/stok.ts`; the `boy` hero keeps size order).
- Browsers without WebGL (graphics acceleration off) get the same 3D scene from a CPU renderer (`components/mug3d/yazilim.ts`): used by the designer and the video studio through `makeRenderer()`; the homepage heroes keep their still images; new materials or lights must be handled there too. The designer and the video studio then show how to turn acceleration on
- Design editor (`/tasarla`): layered model in `lib/tasarim/` — `model.ts` (text / photo / shape / pattern, zod), `ciz.ts` (measure + draw; text and shapes can never leave the print area), `hareket.ts`, `sablonlar.ts`, `kolaj.ts`. All values are fractions of the print area, so editor, 3D mug, cart preview and the admin 2400px file render identically via `drawPrint({ layers, assets })`. A side without `layers` is legacy (text/font/placement) and must keep rendering; `donustur.ts` converts it when edited. UI in `components/tasarim/`
- Templates ("Şablonlar"): `lib/tasarim/sablonlar.ts` is the index (groups, search, `applyTemplate`); content lives in `lib/tasarim/sablon/` (`araclar.ts` helpers and `{ad} {AD} {es} {ES} {h} {eh}` name tokens, `kalip.ts` layout archetypes, one file per theme). Recolorable canvas shapes are set `kt` (`lib/tasarim/sekiller.ts`); stored orders reference them by name, never rename or drop one. Unfilled photo places are `Side.slots` (dashed "+" boxes on the board, never printed). Admin items (`configurator_designs`, panel "Hazır Tasarımlar" at `/admin/konfigurator`, read by `lib/hazir-tasarimlar.ts`, shared types in `lib/hazir-tasarim-turleri.ts`) appear as the first template group in three parts by `kind`: `gorsel` (image, becomes `Side.ready`), `sablon` (layers saved by an admin with the "Şablon olarak kaydet" button in `/tasarla`, applied like a catalog template, customer photos become slots) and `foto` (ready photo added as a customer photo). Groups include `Taraftar` (own shield drawings, no club logo files) and `Dini` (Arabic calligraphy, ayet / hadis cards with sources, latifeler). `/sablonlar/[grup]` must not use `dynamicParams = false` (gave 404 in the standalone Docker build). The old `/konfigurator` ("Kendin Tasarla") page is removed and redirects to `/`; `konfig-` products and `configurator_cups` stay readable only for earlier carts and orders. New templates must pass `__tests__/lib/tasarim-sablon.test.ts` (fonts, stickers, tokens, photo numbering) and be looked at on screen with real fonts
- Calendar (`lib/tasarim/takvim.ts`): a single `kt` shape whose name holds month/year, mark and marked days (`takvim-2027-02-kalp-14`, `takvimyil-2027-kalp-0214`), drawn by `drawCalendar` in `sekiller.ts` and edited with the "Takvim" tool (`components/tasarim/panel/TakvimPaneli.tsx`). Stored orders depend on this name format: never change it. Famous cartoon characters (names, looks, logos) are never used in templates; real photos only with a CC0 or similar free licence, added as admin `sablon` items
- Template showcase: `/sablonlar`, `/sablonlar/[grup]`, `/kis`, plus strips on the home and product pages. `/sablonlar` has no mug images: groups sit on coloured shelves (`SHELVES` in `lib/vitrin-sablon.ts`, every group on exactly one shelf) as icon tiles (`components/sablon/BaslikKarolari.tsx`, designer icons from `public/suslar`). Template previews show the flat design, never on a mug (owner's choice). The showcase pages use these pre-rendered images (`public/sablonlar/*.webp` + `lib/vitrin-sablon.json`) and never import the template catalog; regenerate with `tools/vitrin-uret/` (see its header) after adding or changing templates in a showcased group, or `__tests__/lib/sablon-vitrin.test.ts` fails. Deep links: `/tasarla/[slug]?sablon=<id>` or `?grup=<group-slug>`. Picks and cart adds are counted (`tpl`, `tplc` in daily analytics) and feed the "Popüler" group (`lib/sablon-populer.ts`)
- Daily template post (`lib/paylasim/sablon.ts`, kind `sablon`, off by default): square images `public/sosyal/*.jpg` + `lib/sosyal-sablon.json`, regenerated with `window.__sosyal()` of the same generator; `Kış` templates are posted only from November to February
- Turkish dotted i: some print fonts draw lowercase "i" as a dotless capital. `printedText` (`lib/tasarim/noktali-i.ts`) detects this from the glyph pixels and draws "İ"; every canvas text path in `ciz.ts` must go through it
- Studio UI (`/tasarla`, reached from each product's "Tasarla ve sepete ekle" button): full screen, no Navbar/Footer, Canva-like and picture-first (`.std-*` in `components/tasarim/studyo.css`; icons from `components/tasarim/ikonlar.tsx`). Show choices as thumbnails, swatches or icons, not text lists. Mobile: bottom icon bar + bottom sheet; desktop (≥900px): icon rail, panel, context toolbar. The board must stay visible while a panel is open; `Mug3D compact` fills its area
- Video studio (`components/video/`, pure logic in `lib/video/`): turns a mug design into a beat-synced MP4 in the browser (three.js + WebCodecs via `mediabunny`, MediaRecorder fallback); opened from `/admin/video`, the admin order `PrintCard` and the "Video" button in `/tasarla`, always lazily (`VideoLazy`). Preview, thumbnails and export share the deterministic `engine.render(canvas, cut, t)`; never add time- or random-dependent drawing. Every template opens with a hook scene (`scenes[0].hook`, `lib/video/hook.ts`) and ends with the KAR-TA signature (`lib/video/imza.ts`: two mugs clink, two notes, kartabaski.com); the look and the two notes are the brand signature, do not vary them. Customers always get the watermark and signature (forced in `VideoStudyosu`), admins can turn each off. Auto mode is `lib/video/oto.ts` (rules, no AI service). Music-driven plan is `lib/video/ritim-kurgu.ts` (rebuilt when music, start or length changes). `/admin/video` picks designs from customer orders (`YeniVideo.tsx`, `useOrderDesign`: drawn layers, else the PDF rendered in the browser). No audio is ever taken from YouTube links. Bundled music must be CC0 with its source in `lib/video/muzikler.json` (`tools/muzik-hazirla.mjs`). Saved videos: `videolar/{token}` + Cloudinary, shared at `/video/[token]` (noindex); library in `settings/video`
- Religious video content (video studio, "Dini" tab, admin only; the `din-*` looks are also in the template list): sayings in `lib/video/dini-icerik.json` (verse / hadith / dua / zikir / esmâ / message, plus `gunluk` = "Hayattan", warm everyday scenes that never joke about worship, make no religious claim and carry no source), looks, search and auto mode in `lib/video/dini.ts`, holy days in `lib/video/dini-gunler.ts` (Diyanet 2027; add 2028 when published). Every verse and hadith needs a source and number checked against the text; Arabic is cut from the mushaf by script, never typed, and locked by a hash in `__tests__/lib/video-dini.test.ts`. These looks never shake, flash or follow the beat, and captions under verses, hadith, illness and condolence texts carry no sales line. Nature sounds: `tools/tabiat-sesi.mjs` The panel is a visual feed: every tile is the finished video (`lookOf`, `wearSoz`), grouped by photo tiles (`BASLIKLAR`). `hal-*` looks (white caption box) are only for `gunluk`, `din-*` only for the rest. Photo grounds are `PHOTOS` in `lib/video/model.ts` (`public/video-zemin/*.webp`, our own generated images or CC0 photos, without people; loaded by `components/video/resim.ts`). Instrument recordings (mood `manevi`): `tools/manevi-ses.mjs`, CC0 only; copyrighted ilahi recordings are never put on the site, `SEVILEN_ILAHILER` only lists names to add inside Instagram / TikTok
- Nasheed drafts (`lib/video/ilahiler.ts`, admin only): popular songs by name, artist and measured tempo, each with a calm and a rhythmic draft. The recordings are copyrighted: never host, download or embed them, and never quote lyrics; screen texts are our own lines. A plan with `tempo` keeps its scenes (cuts sit on bar lines, `isDini` is true: no shake, flash, sign or sound-derived rebuild) and is silent until the owner adds the song in the app or from their own file
- Admin studio on phones opens with a swipeable feed of ready drafts (`components/video/Akis.tsx`, items in `lib/video/akis.ts`), then an editor with four tools and "Daha fazla". The live canvas moves into the slide on screen; customers (`mod="musteri"`) never see the feed or the nasheeds. Picture and sound start together (`usePlayer.restart` holds the first frame); the feed downloads only the played part of a nasheed (`ilahiPart`, `lib/video/mp3-kes.ts`) and prepares the next drafts' sound
- Story templates (`lib/video/hikayeler.ts`, studio tab "Hikâyeler", admin and customers): 262 short stories shot like a product launch film with the customer's own mug (dark studio light, few words, wordless close-up, a hand, colour parade, product line by `kime`, KAR-TA signature), picked by "Kime?" then feeling. The text lives only in `docs/DINI_HIKAYELER.md`; the two lines shown on screen and song overrides are picked in `tools/hikaye/lansman.txt`; `node tools/hikaye/cevir.mjs` writes `lib/video/hikayeler.json`, the song list and `docs/HIKAYE_SARKILARI.md` (never edit those by hand). A plan with `hikaye` counts as `isDini`, and heavy ones (`agir`: grief, illness, Palestine) stay calm with no product line, colour parade or signature. Table camera and contact shadow apply only on a photo ground. Songs are links for the admin only, never files, never shown to customers. CC0 photo sources: `tools/hikaye/fotograflar.json`
- Story templates open with a hand putting the mug on the table and close with it lifting the mug (moves `elbirak` / `elal` in `lib/video/hareket.ts`, model `public/video-esya/el.glb`, `components/video/el.ts`; it sets the timing in seconds and never follows the beat; saucer cups show no hand)
- Kurgu masası (`components/video/kurgu/`, pure rules `lib/video/kurgu/`, admin only): CapCut-like timeline editor on `/admin/video` (hub `Merkez.tsx`, editor `Masa.tsx`, always lazy). A `Project` has clips in sequence, layers and sounds; every edit goes through the pure functions in `proje.ts`. Preview and export share `cizim.ts` and must stay time-deterministic. Projects and media live in the device's IndexedDB. The auto builder (`oto-kurgu.ts`) counts what it used (`fresh`) so results never repeat: call `fresh` once per choice. It never picks a copyrighted song by itself. Any MP3 in the server folder `data/ilahi-ses` appears in the music library without a code change. New filters, effects and transitions need an entry in both `katalog.ts` and `gl.ts`
- "Bir kupa, bir hikâye" Instagram series, fully 3D (Blender Cycles): `tools/seri/` (steps in the `kupa-hikayesi` skill); rendered videos are not committed
- Adding music by link (admin): rules and the host allowlist in `lib/video/ses-baglanti.ts`, fetched by `/api/video-ses` (admin session, every redirect re-checked, 25 MB). Do not add YouTube or ripper sites
- Print fonts: `lib/tasarim/yazi-tipleri.json` (generated by `tools/yazi-tipi-katalogu.mjs`, only families with full Turkish glyphs) is served by `/api/yazi-tipi`; families in `ARABIC_FONTS` (`lib/tasarim/yazi-dosya.ts`) also load the `arabic` subset and cached in the `yazi-tipleri` Docker volume. Import the catalog only in editor / admin order code (homepage must stay light). Stickers: `tools/sus-hazirla.mjs` writes `public/suslar` (gitignored) from MIT icon packages; stored orders reference them by name, so never drop a set
- Share panel (`/admin/paylasim`, `lib/paylasim/`): one calendar for carousels, stories and template posts from in-stock products, run by the cron step `paylasim`. Mode `canli` silences the older product / story / campaign automations (`yeniSistemAktif()`). A send with no answer is `belirsiz` and never retried (`hedef.ts`); past-due items are dropped on go-live, resume and re-enable so nothing posts in a burst. Story images are Cloudinary layer URLs (`hikaye.ts`, needs the uploaded `karta-baski/ornek-baski/*` samples). Video pool (tab "Videolar"): rendered in the admin's browser with the studio engine and CC0 tracks only (`components/admin/paylasim/video-uret.ts`), stored in `paylasim_havuz`, queued as kind `video`; the planner never creates video items
- Back navigation: `components/ScrollHafizasi.tsx` restores the scroll on browser back and on `.adm-back-link` / `.breadcrumb` / `[data-geri]` links to the previous page; keep list filters with `useHatirla` and give every full-screen overlay `useGeriKapat` (`lib/geri.ts`). Pool music: `lib/paylasim/muzik.ts` (auto pick includes copyrighted trend songs by the owner's choice, never nasheeds)
- Social accounts: `SOCIAL_LINKS` in `lib/site.ts` is the single list (footer, contact blocks, JSON-LD, llms.txt)
- Several designs of one mug (`components/tasarim/TasarimSeti.tsx`): each design is its own cart line (max `MAX_CART_ITEMS` = 60); while a line is open the editor saves it automatically. Copies share IndexedDB files
- Urgency is only real information (`lib/kargo-tarihi.ts`: ship date, gift days within 30 days, never New Year). No fake countdowns, stock or viewer counts. The owner wants a hurry feeling, so real data is shown prominently: the strip above the header (`components/AceleSeridi.tsx`, countdown only in the last 8 hours before the 17:00 cutoff) and on product pages "N people are looking" / weekly views (`components/Ilgi.tsx`, `/api/izleyici`, in-memory presence `lib/izleyici.ts`, weekly figure only from 10)
- Statistics: a device that ever logged into admin is never counted (`lib/admin-device.ts`, cookie `karta-haric` set at login; `/api/track` and `/api/izleyici` check it, GA is disabled for it). Do not add a way to re-enable counting. Panel charts are library-free (`components/admin/analytics/`, views take data as props)
- Two-sided printing: a cart line / order line keeps the front side in its own fields and the back side in `back` (absent = single side). Side ids and labels in `lib/design-sides.ts`; server rules (`lineSides`, `lineFiles`, `uploadsComplete`) in `lib/siparis-types.ts`; upload kinds are `photo` (front), `back`, `preview`; 8 photos per line across both sides
- Delivery address on `/sepet`: `components/address/` (searchable il / ilçe / mahalle pickers, manual entry fallback, postal code, other recipient, corporate invoice), rules in `lib/address.ts` and `contactShape` (`lib/siparis-types.ts`). The lists in `public/adres/` are generated by `tools/adres-verisi.mjs` from turkiye-api (MIT) data; never hand-edit them. Address parts, recipient and invoice are removed in `customerView`
- Admin order detail (`app/admin/siparisler/[token]/`): a "next step" card driven by the pure `nextStep()` (`lib/siparis-takip.ts`), then one `PrintCard` per line with large quantity, copyable text, photo downloads, optional 3D, and per side a 2400px print template drawn with `drawPrint` using the customer's placement (background removed when requested), downloadable as PNG, optionally mirrored
- Telegram bot: `lib/bot.ts` + pure `lib/bot-utils.ts`; all messages go through `lib/notify.ts`. Group messages must never include the street address, customer notes or photos. Bot actions reuse the panel's server functions (`sendToMachine` in `lib/siparis-uretim.ts`, `setOrderStatus`, `setReviewStatus`); keep one source of truth. Shell scripts in `tools/sunucu/` must stay LF
- Admin styles live in `app/admin/admin.css`, scoped under `.admin-layout` / `.adm-login`
- Admin on phones (`app/admin/mobile.css`, ≤860px): bottom tab bar (`.adm-tabbar`), fixed `.adm-savebar` on long forms (`.is-solo` / `.is-pair`), bottom-sheet modals, order detail tabs "Baskı / Süreç / Müşteri" and action bar (`.sip-tabs`, `.sip-bar`), statistics tables turn into cards via `td[data-label]`. New admin pages must not overflow at 360px and need 44px tap targets
- Icons: inline SVG components in `components/icons.tsx` (storefront) and `components/admin/icons.tsx` — no emoji in UI
- Product names are shown through `displayTitle()` (`lib/format.ts`), which strips the "— Kişiye Özel Baskı" suffix and fixes ALL-CAPS titles
- Mobile is a hard requirement: no horizontal overflow at 360px, tap targets ≥ 44px, inputs 16px
- Use `cn()` from `lib/utils.ts` for conditional class merging

### Product Data Fields

| Field | Type | Description |
|---|---|---|
| `title` | string | Ürün adı |
| `slug` | string | URL slug |
| `priceMin` | number | Minimum fiyat (TL) |
| `priceMax` | number | Maksimum fiyat (TL) |
| `category` | Category | Kupa kategorisi |
| `active` | boolean | Sitede görünür mü? |
| `featured` | boolean? | Öne çıkan ürün |
| `shortDesc` | string | Kısa açıklama |
| `description` | string | Detaylı açıklama |
| `images` | string[] | Cloudinary public_id listesi |
| `deliveryDays` | number | Kargo süresi (iş günü, varsayılan: 3) |
| `seoTags` | string[]? | Gizli SEO etiketleri |

Valid categories (source of truth: `lib/schemas.ts`): `Seramik Kahve Fincanı`, `Süblimasyon Lüks Kupa`, `Süblimasyon Kahve Fincan Takımı`, `Latte Fincanı`, `Pro Kupa`, `Büyük Kupa`, `Sihirli Kupa`, `Özel Tasarım`, `Kurumsal`

### Price Helpers

- `formatPriceRange(priceMin, priceMax)` — "150₺'den başlayan" veya "150₺ – 350₺" formatında döndürür
- `getPriceMin(p)` / `getPriceMax(p)` — alias-tolerant helpers from `lib/product-utils.ts`

### WhatsApp

- `whatsappLink(productTitle?)` — ürüne özel veya genel sipariş mesajı linki oluşturur
- `DEFAULT_WA_TEXT` ve `PHONE` constants `lib/constants.ts`'de tanımlı
- Telefon: `905458266508`

### Constants

Phone number and WhatsApp base URL live in `lib/constants.ts` (reads from `NEXT_PUBLIC_PHONE` env var).
Never hardcode `905458266508` anywhere (outside `lib/constants.ts` fallback) in the codebase.

### Environment Variables

Copy `.env.local.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_FIREBASE_*` — Firebase web SDK config
- `NEXT_PUBLIC_PHONE` — Contact phone number (`905458266508`)
- `NEXT_PUBLIC_PHONE_DISPLAY` — Human-readable display (`0545 826 65 08`)
- `NEXT_PUBLIC_SITE_NAME` — Site name (`KAR-TA BASKI`)
- `NEXT_PUBLIC_SITE_URL` — Production URL (`https://www.kartabaski.com`)
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name (`dwulzfmlu`)
- `CLOUDINARY_API_KEY` — Cloudinary API key (server-side)
- `CLOUDINARY_API_SECRET` — Cloudinary API secret (server-side)
- `NEXT_PUBLIC_SENTRY_DSN` — Sentry DSN for error tracking (optional)

### Public Pages

| Route | Purpose |
|---|---|
| `/` | Home — product listing with filters/pagination |
| `/urun/[slug]` | Product detail page (SSR, slug is Firestore doc ID) |
| `/kategoriler` | Category index page |
| `/nasil-siparis-verilir` | 3-step order guide page |
| `/hakkimizda` | About page |
| `/sepet` | Cart → creates the order. Shows shipping (`lib/kargo.ts`: 1–9 pcs 89₺, 10–20 120₺, 21–45 190₺, above 45 decided on WhatsApp; stored as order `shippingFee`), optional PDF print files per line (Cloudinary `raw`, downloaded via `/api/siparis/[token]/belge`) and "Kaliteyi artır" for low-res photos (`lib/foto-kalite.ts`) |
| `/sablonlar`, `/sablonlar/[grup]`, `/kis` | Template showcase (flat designs); opens the designer with the template |
| `/blog`, `/blog/sayfa/[n]`, `/blog/[slug]` | Blog (24 posts per page). Publishing rule: `lib/blog-cadence.ts` (2 per day); cover sources in `docs/BLOG_GORSELLERI.md`; cron drafts only with `BLOG_AUTO_GENERATE=1` |
| `/yorum/[token]` | Customer review form (invite link) |
| `/tasarla/[slug]` | Design editor; adds a designed line to the cart (photos stay in IndexedDB) |
| `/siparis/[token]` | Order page; WhatsApp message carries only this link. Havale / EFT card (`OdemeKart`): IBAN from server env `PAYMENT_IBAN`/`PAYMENT_NAME`/`PAYMENT_BANK` (never in the repo), required receipt checked on the server (`lib/odeme.ts` rules, `lib/odeme-sunucu.ts`; reuse blocked via `odeme_dekontlari`), Telegram notice without sender name, admin confirms in the panel or with the bot button. A logged-in admin is redirected to `/admin/siparisler/[token]` (`?musteri=1` shows the customer view) |
| `/siparis-takip` | Order lookup by code (`KB` + 11 chars): status, cargo and item summary only — no name, phone, texts or photos (`publicOrder`). Photos and proof approval stay on `/siparis/[token]`; customers cannot delete orders themselves |
| `/video/[token]` | A saved mug video the admin sends to a customer (noindex, never tracked). Videos made from an order carry `order` and are deleted with its photos (`deleteOrderVideos`) |
| `/gizlilik` | KVKK notice |

`app/sitemap.ts` and `app/robots.ts` auto-generate SEO sitemap and robots.txt. Also for search and AI crawlers: `app/llms.txt` (site summary built from real data; shared FAQ in `lib/faq.ts`), `app/feed.xml` (blog RSS), `app/sitemap-gorseller.xml` (image sitemap), IndexNow (`lib/indexnow.ts`, cron step; the key file in `public/` is public by design). Product meta descriptions come from `lib/seo-text.ts`. Never add a street address or opening hours: the brand is presented as an online store only.

### Admin Panel

| Route | Purpose |
|---|---|
| `/admin` | Dashboard with stats |
| `/admin/products` | Product list & management |
| `/admin/products/new` | Add new product |
| `/admin/products/[id]` | Edit existing product |
| `/admin/login` | Admin login |

Full module list (İstatistikler, Muhasebe, Makine, Ürün Fotoğrafları, Siparişler, Yorumlar, Sosyal Medya + 6 platform, Blog, SEO): see `docs/ADMIN_PANEL.md`. Menu config: `lib/admin-nav.ts`.

### Image Optimization

`next.config.js` allows remote images from `res.cloudinary.com/${NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/**`.
Cloudinary cloud name is read from env variable, with fallback to `dwulzfmlu`.

### Deployment

| Platform | Purpose |
|---|---|
| **Oracle Cloud (Docker)** | Production hosting since Nov 2026 (`kartabaski.com`), see `docs/YAYIN.md` |
| **Vercel** | Former hosting (Hobby plan paused 11 Nov 2026); git deployments are off (`vercel.json`): each build read the live database |
| **Railway** | Unused alternative (`railway.toml`) |
| **Firebase** | Auth + Firestore database (project: `kartabaski-fcf0e`) |
| **Cloudinary** | Image hosting & optimization (cloud: `dwulzfmlu`) |
| **Porkbun** | Domain registrar (`kartabaski.com`) |
| **GitHub** | Source code (`oku-20217170040/kartabaski`) |
