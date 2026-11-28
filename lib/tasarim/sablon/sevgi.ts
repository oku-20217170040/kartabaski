// Sevgili ve çiftler, nişan ve düğün, arkadaşlık.
import { C, Template, desen, e, foto, group, i, k, t, yaziDesen } from './araclar';
import { afis, balon, bant, cerceve, desenliSoz, fotoYan, ikiSatir, liste, muhur, odul, tanim, ustCizim, uyari, yanCizim, yayli, yukleniyor, kutular } from './kalip';

const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const gre = (color: string) => ({ font: 'great-vibes', color });
const pac = (color: string) => ({ font: 'pacifico', color });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const cor = (color: string) => ({ font: 'cormorant-garamond', color, bold: true });
const cift: [string, string] = ['Ayşe', 'Can'];

export const sevgili: Template[] = group('Sevgili ve çift', 'svg', [
  { ad: 'İki isim bir kalp', ornek: cift, make: () => [t('{ad}', 'great-vibes', 0.22, 0.45, 0.26, C.bordo, { mw: 0.34 }), e('red-heart', 0.5, 0.46, 0.24), t('{es}', 'great-vibes', 0.78, 0.45, 0.26, C.bordo, { mw: 0.34 }), t('14.02.2021', 'cormorant-garamond', 0.5, 0.82, 0.13, C.siyah, { bold: true })] },
  { ad: 'Dev baş harfler', ornek: cift, make: () => [t('{h}', 'abril-fatface', 0.24, 0.46, 0.7, C.bordo), t('{eh}', 'abril-fatface', 0.76, 0.46, 0.7, C.lacivert), e('sparkling-heart', 0.5, 0.45, 0.3), t('{ad} & {es}', 'montserrat', 0.5, 0.9, 0.09, C.siyah, { bold: true })] },
  { ad: 'Kalp içinde harfler', ornek: cift, make: () => [k('heart', 0.5, 0.5, 0.92, C.kirmizi, 1.12), t('{h} + {eh}', 'pacifico', 0.5, 0.42, 0.24, C.beyaz, { mw: 0.46 }), t('sonsuza dek', 'caveat', 0.5, 0.65, 0.12, C.beyaz, { bold: true }), e('love-letter', 0.1, 0.2, 0.24, -12), e('kiss-mark', 0.9, 0.78, 0.24, 14)] },
  { ad: 'Seni çok seviyorum', make: () => ikiSatir('seni', 'ÇOK SEVİYORUM', gre(C.kirmizi), { font: 'bebas-neue', color: C.siyah }, ['red-heart', 'two-hearts']) },
  { ad: 'Kalpli desen', make: () => [desen('ph', 'heart', C.toz, 0.55), t('Bir ömür', 'allura', 0.5, 0.5, 0.36, C.bordo, { fx: 'outline', fxColor: C.toz })] },
  { ad: 'Kahvemin yarısı', make: () => yanCizim('hot-beverage', [['sen benim', cav(C.siyah), 0.17], ['kahvemin', pac(C.kahve), 0.22], ['yarısısın', pac(C.kirmizi), 0.22]]) },
  { ad: 'Yapboz', ornek: cift, make: () => [e('puzzle-piece', 0.16, 0.5, 0.42, -18), t('eksik parçam', 'caveat', 0.57, 0.28, 0.17, C.siyah, { bold: true, mw: 0.46 }), t('{es}', 'lobster', 0.62, 0.55, 0.26, C.mor, { mw: 0.54 }), t('sensin', 'caveat', 0.62, 0.81, 0.16, C.siyah, { bold: true }), e('puzzle-piece', 0.92, 0.2, 0.24, 160)] },
  { ad: 'Yükleniyor: aşk', make: () => yukleniyor('AŞK SEVİYESİ', 100, 'sistem kalp doldu hatası veriyor', C.kirmizi, 'smiling-face-with-heart-eyes') },
  { ad: 'Aşk sözlüğü', ornek: cift, make: () => tanim('{ad}', '(isim) kalbin sahibi', ['1. Gününü güzelleştiren.', '2. Eve dönmek için sebep.', '3. Bkz: her şeyim.'], C.bordo, 'sparkling-heart') },
  { ad: 'Aşk reçetesi', make: () => liste('Mutluluk tarifi', [['İki kupa kahve', true], ['Bir battaniye', true], ['Sen ve ben', true], ['Kavga', false]], C.pembe, 'revolving-hearts') },
  { ad: 'Dikkat aşık', make: () => uyari('DİKKAT', ['BU KİŞİ', 'FENA HALDE', 'AŞIK'], 'smiling-face-with-heart-eyes', C.kirmizi, C.beyaz) },
  { ad: 'Aşk tabelası', ornek: cift, make: () => bant(C.kirmizi, '{ad} & {es}', 'AŞK DURAĞI', 'son durak: sen', cav(C.siyah), 'oswald', 'band', 'red-heart') },
  { ad: 'Sonsuzluk', ornek: cift, make: () => [e('infinity', 0.5, 0.46, 0.5), t('{ad}', 'sacramento', 0.2, 0.2, 0.2, C.lacivert, { mw: 0.34 }), t('{es}', 'sacramento', 0.8, 0.74, 0.2, C.bordo, { mw: 0.34 }), t('seninle sonsuza', 'cormorant-garamond', 0.5, 0.9, 0.1, C.siyah, { bold: true, italic: true })] },
  { ad: 'Takvimde o gün', ornek: cift, make: () => [k('rounded', 0.26, 0.5, 0.86, C.kirmizi, 0.9), k('band', 0.26, 0.62, 0.52, C.beyaz, 1.36), t('ŞUBAT', 'oswald', 0.26, 0.23, 0.12, C.beyaz, { bold: true }), t('14', 'anton', 0.26, 0.62, 0.34, C.siyah), t('{ad}', 'dancing-script', 0.73, 0.3, 0.22, C.bordo, { bold: true, mw: 0.42 }), e('red-heart', 0.73, 0.52, 0.18), t('{es}', 'dancing-script', 0.73, 0.76, 0.22, C.bordo, { bold: true, mw: 0.42 })] },
  { ad: 'Yıldız haritam', ornek: cift, make: () => [k('circle', 0.21, 0.5, 0.58, C.lacivert), i('star-four', 0.15, 0.4, 0.09, C.beyaz), i('star-four', 0.27, 0.57, 0.07, C.limon), i('star-four', 0.18, 0.65, 0.05, C.beyaz), i('moon', 0.26, 0.36, 0.12, C.limon), t('o gece', 'caveat', 0.7, 0.2, 0.15, C.gri, { bold: true }), t('{ad} & {es}', 'cinzel', 0.7, 0.45, 0.14, C.lacivert, { bold: true, mw: 0.52 }), t('yıldızlar şahit', 'great-vibes', 0.7, 0.72, 0.18, C.altin, { mw: 0.52 })] },
  { ad: 'El ele', ornek: cift, make: () => ustCizim('revolving-hearts', '{ad} ve {es}', dan(C.mor), 'birlikte her yere', cav(C.siyah)) },
  { ad: 'Kilit ve anahtar', ornek: cift, make: () => [e('locked', 0.15, 0.46, 0.4), e('old-key', 0.85, 0.54, 0.4, -20), t('kalbimin anahtarı', 'sacramento', 0.5, 0.35, 0.2, C.bordo, { mw: 0.46 }), t('{es}', 'playfair-display', 0.5, 0.64, 0.22, C.siyah, { bold: true, mw: 0.44 })] },
  { ad: 'Penguen aşkı', make: () => [e('penguin', 0.17, 0.55, 0.5, -8), e('penguin', 0.83, 0.55, 0.5, 8), e('red-heart', 0.5, 0.24, 0.24), t('sen benim', 'caveat', 0.5, 0.55, 0.15, C.siyah, { bold: true }), t('penguenimsin', 'pacifico', 0.5, 0.78, 0.16, C.gok, { mw: 0.44 })] },
  { ad: 'Kedi çift', make: () => [e('smiling-cat-with-heart-eyes', 0.16, 0.5, 0.46), e('grinning-cat-with-smiling-eyes', 0.84, 0.5, 0.46), t('miyav', 'pacifico', 0.5, 0.34, 0.22, C.turuncu), t('seni seviyorum', 'caveat', 0.5, 0.66, 0.15, C.siyah, { bold: true, mw: 0.42 })] },
  { ad: 'Ben + Sen', make: () => [t('BEN', 'anton', 0.17, 0.5, 0.34, C.lacivert), t('+', 'anton', 0.37, 0.5, 0.3, C.gri), t('SEN', 'anton', 0.57, 0.5, 0.34, C.kirmizi), t('=', 'anton', 0.75, 0.5, 0.28, C.gri), e('house', 0.89, 0.48, 0.3), t('yuva', 'caveat', 0.89, 0.76, 0.13, C.siyah, { bold: true })] },
  { ad: 'Aşk bileti', ornek: cift, make: () => [k('ticket', 0.5, 0.5, 0.74, C.bordo, 2), k('dashed-line', 0.5, 0.62, 0.05, C.beyaz, 22), t('ÖMÜRLÜK BİLET', 'bebas-neue', 0.5, 0.31, 0.18, C.beyaz), t('{ad} → {es}', 'dancing-script', 0.5, 0.5, 0.14, C.seker, { bold: true, mw: 0.66 }), t('dönüşü yoktur', 'courier-prime', 0.5, 0.74, 0.08, C.beyaz, { bold: true })] },
  { ad: 'İlk günkü gibi', make: () => cerceve('corners', C.altin, [['ilk günkü gibi', gre(C.bordo), 0.24], ['hâlâ kalbim', cor(C.siyah), 0.13], ['hızlı atıyor', cor(C.siyah), 0.13]], 'beating-heart') },
  { ad: 'Aşkın şampiyonu', ornek: cift, make: () => odul('DÜNYANIN EN İYİ', '{es}', 'SEVGİLİSİ', C.kirmizi, 'red-heart') },
  { ad: 'Günaydın aşkım', make: () => yanCizim('sun-with-face', [['günaydın', pac(C.turuncu), 0.24], ['aşkım', pac(C.kirmizi), 0.26], ['kahven hazır', cav(C.kahve), 0.14]], true) },
  { ad: 'Kalp ritmi', ornek: cift, make: () => [i('heartbeat', 0.5, 0.38, 0.56, C.kirmizi), t('{ad} & {es}', 'montserrat', 0.5, 0.76, 0.14, C.siyah, { bold: true }), t('aynı ritimde', 'sacramento', 0.5, 0.91, 0.13, C.bordo)] },
  { ad: 'Harf kutulu aşk', make: (n) => [...kutular('AŞKIM', [C.kirmizi, C.pembe, C.bordo, C.mor, C.toz], 0.46, 0.34), t(n.ad, 'sacramento', 0.5, 0.82, 0.19, C.bordo), e('red-heart', 0.5, 0.13, 0.2)], ornek: ['sensin'] },
  { ad: 'Fotoğraflı kalp', make: () => [foto(0, 0.5, 0.4, 0.74, { shape: 'heart', border: C.kirmizi }), t('Seni çok seviyorum', 'sacramento', 0.5, 0.87, 0.2, C.kirmizi), e('two-hearts', 0.12, 0.32, 0.22, -10), e('sparkling-heart', 0.88, 0.5, 0.2, 10)] },
  { ad: 'İki fotoğraf iki kalp', ornek: cift, make: () => [foto(0, 0.22, 0.42, 0.66, { shape: 'heart' }), foto(1, 0.78, 0.42, 0.66, { shape: 'heart' }), e('red-heart', 0.5, 0.4, 0.16), t('{ad} & {es}', 'great-vibes', 0.5, 0.86, 0.22, C.bordo)] },
  { ad: 'Yuvarlak anı', ornek: cift, make: () => fotoYan('circle', C.toz, [['{ad} & {es}', dan(C.bordo), 0.18], ['bizim hikâyemiz', cor(C.siyah), 0.11], ['2021’den beri', cav(C.gri), 0.12]], 'love-letter') },
  { ad: 'Film şeridi', make: () => [k('band', 0.5, 0.45, 0.72, C.siyah, 2.05), foto(0, 0.2, 0.45, 0.56), foto(1, 0.5, 0.45, 0.56), foto(2, 0.8, 0.45, 0.56), t('bizim filmimiz', 'caveat-brush', 0.5, 0.91, 0.15, C.kirmizi)] },
  { ad: 'Aşk poster', make: () => desenliSoz('heart', C.seker, 'AŞK', { font: 'rubik-bubbles', color: C.kirmizi }, 'en güzel hâli sensin') },
  { ad: 'Yanımda kal', make: () => yayli('nereye gidersen', 'people-hugging', 'yanımda kal', dan(C.mor), dan(C.pembe)) },
  { ad: 'Sen yeter', make: () => afis(['Wi-Fi yok', { font: 'vt323', color: C.gri }, 0.2], ['SEN VARSIN', { font: 'bungee', color: C.kirmizi }, 0.2], ['bağlantı tam', cav(C.siyah), 0.17], [['smiling-face-with-hearts', 0.11, 0.5, 0.3], ['red-heart', 0.89, 0.5, 0.26]]) },
]);

export const dugun: Template[] = group('Nişan ve düğün', 'dgn', [
  { ad: 'Nişanlandık', ornek: cift, make: () => [e('ring', 0.5, 0.2, 0.3), t('Nişanlandık', 'great-vibes', 0.5, 0.52, 0.27, C.bordo), t('{ad} & {es}', 'cinzel', 0.5, 0.82, 0.13, C.siyah, { bold: true }), e('sparkles', 0.1, 0.4, 0.26), e('sparkles', 0.9, 0.6, 0.26)] },
  { ad: 'Evet dedi', make: () => ikiSatir('ve o', 'EVET DEDİ!', dan(C.pembe), { font: 'anton', color: C.siyah }, ['ring', 'party-popper', 'sparkling-heart']) },
  { ad: 'Evlendik', ornek: cift, make: () => [k('laurel', 0.5, 0.5, 1, C.koyu, 1.45), t('evlendik', 'sacramento', 0.5, 0.25, 0.19, C.koyu), t('{h} & {eh}', 'cinzel-decorative', 0.5, 0.5, 0.24, C.siyah, { bold: true, mw: 0.48 }), t('14 · 06 · 2027', 'cormorant-garamond', 0.5, 0.75, 0.1, C.siyah, { bold: true })] },
  { ad: 'Nikâh şahidi', ornek: ['Selin'], make: () => ikiSatir('nikâh şahidim', '{AD}', dan(C.lila), { font: 'playfair-display', color: C.siyah, bold: true }, ['bouquet', 'ring']) },
  { ad: 'Damat', ornek: ['Emre'], make: () => muhur(C.lacivert, 'MUTLU SON', 'DAMAT', '{AD}', 'oswald', 'crown') },
  { ad: 'Gelin', ornek: ['Duygu'], make: () => [e('bouquet', 0.15, 0.55, 0.45, -12), t('Gelin', 'corinthia', 0.62, 0.35, 0.42, C.pembe, { bold: true, mw: 0.54 }), t('{AD}', 'cinzel', 0.62, 0.7, 0.15, C.siyah, { bold: true, mw: 0.52 }), e('crown', 0.88, 0.14, 0.22, 14)] },
  { ad: 'Gelin ekibi', make: () => desenliSoz('flower', C.seker, 'Gelin Ekibi', { font: 'parisienne', color: C.bordo }, 'son bekâr gecesi') },
  { ad: 'Damat ekibi', make: () => afis(['DAMADIN', { font: 'oswald', color: C.gri, bold: true }, 0.13], ['EKİBİ', { font: 'black-ops-one', color: C.lacivert }, 0.32], ['moral destek', cav(C.siyah), 0.15], [['smiling-face-with-sunglasses', 0.12, 0.5, 0.32], ['trophy', 0.88, 0.5, 0.3]]) },
  { ad: 'Kayınvalide', make: () => yanCizim('hibiscus', [['dünyanın en tatlı', cav(C.siyah), 0.14], ['kayınvalidesi', pac(C.pembe), 0.19]]) },
  { ad: 'Kayınpeder', make: () => odul('EN KRAL', 'kayınpeder', 'RESMİ ONAYLIDIR', C.lacivert, 'crown') },
  { ad: 'Kına gecesi', ornek: ['Merve'], make: () => cerceve('double-frame', C.bordo, [['kına gecesi', dan(C.bordo), 0.2], ['{AD}', { font: 'cinzel-decorative', color: C.altin, bold: true }, 0.22], ['hatırası', cor(C.siyah), 0.12]], 'rose') },
  { ad: 'Söz hatırası', ornek: cift, make: () => yayli('söz verdik', 'ring', '{ad} & {es}', gre(C.altin), { font: 'cinzel', color: C.siyah }) },
  { ad: 'Yıl dönümü', ornek: cift, make: () => [t('5', 'abril-fatface', 0.2, 0.5, 0.62, C.kirmizi), t('. yılımız', 'dancing-script', 0.62, 0.3, 0.2, C.siyah, { bold: true, mw: 0.5 }), t('{ad} & {es}', 'great-vibes', 0.62, 0.56, 0.22, C.bordo, { mw: 0.52 }), t('iyi ki', 'caveat', 0.62, 0.8, 0.15, C.gri, { bold: true }), e('clinking-glasses', 0.9, 0.82, 0.22)] },
  { ad: 'Mr & Mrs', ornek: ['Yılmaz'], make: () => [t('Bay & Bayan', 'sacramento', 0.5, 0.26, 0.2, C.altin), t('{AD}', 'cinzel', 0.5, 0.55, 0.28, C.siyah, { bold: true }), k('double-line', 0.5, 0.76, 0.07, C.altin, 10), t('kuruluş 2027', 'cormorant-garamond', 0.5, 0.89, 0.09, C.gri, { bold: true })] },
  { ad: 'Düğün fotoğrafı', ornek: cift, make: () => [foto(0, 0.5, 0.4, 0.72, { shape: 'rounded', crop: 1.5, border: C.altin }), t('{ad} & {es}', 'great-vibes', 0.5, 0.87, 0.2, C.altin), e('ring', 0.07, 0.86, 0.2)] },
  { ad: 'Davet: kupa hatırası', ornek: cift, make: () => [desen('ph', 'heart', C.altin, 0.2), k('circle', 0.5, 0.5, 0.88, C.beyaz), k('double-ring', 0.5, 0.5, 0.88, C.altin), t('{h}', 'pinyon-script', 0.41, 0.4, 0.34, C.altin), t('{eh}', 'pinyon-script', 0.59, 0.56, 0.34, C.bordo), t('düğün hatırası', 'cormorant-garamond', 0.5, 0.77, 0.075, C.siyah, { bold: true })] },
]);

export const arkadas: Template[] = group('Arkadaşlık', 'ark', [
  { ad: 'En iyi arkadaşım', make: () => [foto(0, 0.74, 0.5, 0.78, { shape: 'hexagon', crop: 0.9 }), t('En iyi\narkadaşım', 'caveat-brush', 0.28, 0.46, 0.2, C.mor), e('sparkles', 0.08, 0.14, 0.2), e('four-leaf-clover', 0.28, 0.85, 0.18)] },
  { ad: 'Kanka', ornek: ['Mert'], make: () => ikiSatir('canım', 'KANKAM', cav(C.turuncu), { font: 'bangers', color: C.lacivert, fx: 'shadow', fxColor: C.buz }, ['people-hugging', 'oncoming-fist', 'glowing-star']) },
  { ad: 'Kanka tanımı', make: () => tanim('kanka', '(isim) aileden sayılan', ['1. Saat 3’te aranabilen.', '2. Sırrını saklayan.', '3. Son dilimi sana veren.'], C.mavi, 'people-hugging') },
  { ad: 'Suç ortağım', make: () => [e('detective', 0.14, 0.5, 0.42), t('SUÇ ORTAĞIM', 'black-ops-one', 0.62, 0.34, 0.15, C.siyah, { mw: 0.58 }), t('her saçmalıkta yanımda', 'caveat', 0.62, 0.62, 0.15, C.kirmizi, { bold: true, mw: 0.58 }), e('magnifying-glass-tilted-right', 0.9, 0.84, 0.22)] },
  { ad: 'Dostluk kahvesi', make: () => [e('hot-beverage', 0.15, 0.5, 0.42, -10), e('hot-beverage', 0.85, 0.5, 0.42, 10), t('bir kahvenin', 'caveat', 0.5, 0.28, 0.16, C.kahve, { bold: true }), t('kırk yıl', 'lobster', 0.5, 0.52, 0.25, C.kahve), t('hatırı var', 'caveat', 0.5, 0.76, 0.16, C.kahve, { bold: true })] },
  { ad: 'Aynı kafa', make: () => balon(C.turkuaz, 'Aynı kafadayız!', 'kankalar', pac(C.siyah), 'zany-face') },
  { ad: 'Delilik ortağı', make: () => afis(['normal olsak', cav(C.siyah), 0.17], ['SIKILIRDIK', { font: 'bungee', color: C.pembe }, 0.22], ['iyi ki manyaksın', cav(C.mor), 0.16], [['zany-face', 0.1, 0.5, 0.3], ['face-with-tongue', 0.9, 0.5, 0.3]]) },
  { ad: 'Uzak yakın', ornek: ['Ankara', 'İzmir'], make: () => [e('round-pushpin', 0.14, 0.34, 0.3), t('{ad}', 'oswald', 0.14, 0.65, 0.13, C.siyah, { bold: true, mw: 0.28 }), k('dashed-line', 0.5, 0.42, 0.07, C.kirmizi, 8), e('red-heart', 0.5, 0.42, 0.2), e('round-pushpin', 0.86, 0.34, 0.3), t('{es}', 'oswald', 0.86, 0.65, 0.13, C.siyah, { bold: true, mw: 0.28 }), t('mesafe hikâye', 'pacifico', 0.5, 0.87, 0.16, C.lacivert)] },
  { ad: 'Kız kardeşlik', make: () => desenliSoz('flower-tulip', C.toz, 'Kız gücü', { font: 'shrikhand', color: C.pembe, fx: 'shadow', fxColor: C.seker }, 'birlikte daha güzeliz') },
  { ad: 'Ekip ruhu', ornek: ['Dörtlü'], make: () => muhur(C.turuncu, 'EKİP RUHU', '{AD}', 'KURULUŞ 2020', 'oswald', 'handshake') },
  { ad: 'Arkadaş bileti', make: () => liste('Arkadaşlık sözleşmesi', [['Dedikodu', true], ['Destek', true], ['Atıştırmalık', true], ['Satmak', false]], C.mor, 'handshake') },
  { ad: 'Fotoğraflı kankalar', make: () => [foto(0, 0.27, 0.43, 0.7, { shape: 'rounded', r: -5, border: C.sari }), foto(1, 0.73, 0.43, 0.7, { shape: 'rounded', r: 5, border: C.gok }), t('kankalar', 'caveat-brush', 0.5, 0.88, 0.2, C.siyah)] },
  { ad: 'Dörtlü anı', make: () => [foto(0, 0.13, 0.38, 0.37, { shape: 'circle' }), foto(1, 0.38, 0.38, 0.37, { shape: 'circle' }), foto(2, 0.62, 0.38, 0.37, { shape: 'circle' }), foto(3, 0.87, 0.38, 0.37, { shape: 'circle' }), t('biz bir bütünüz', 'pacifico', 0.5, 0.83, 0.18, C.mor), e('sparkles', 0.08, 0.84, 0.18), e('sparkles', 0.92, 0.84, 0.18)] },
  { ad: 'İyi ki tanışmışız', ornek: ['Buse'], make: () => yanCizim('four-leaf-clover', [['iyi ki', cav(C.koyu), 0.18], ['tanışmışız', pac(C.yesil), 0.21], ['{ad}', { font: 'montserrat', color: C.siyah, bold: true }, 0.12]], true) },
  { ad: 'Sır küpü', make: () => ustCizim('shushing-face', 'Sır küpüm', { font: 'berkshire-swash', color: C.mor }, 'anlattıklarım burada kalır', cav(C.siyah)) },
  { ad: 'Desenli kanka', ornek: ['Naz'], make: () => [yaziDesen('{ad}', 'gloria-hallelujah', C.turkuaz, 0.25), k('blob', 0.5, 0.5, 0.78, C.turkuaz, 1.7), t('canım', 'caveat', 0.5, 0.36, 0.15, C.beyaz, { bold: true }), t('{ad}', 'pacifico', 0.5, 0.6, 0.25, C.beyaz, { mw: 0.6 })] },
  { ad: 'Geyik kulübü', make: () => muhur(C.koyu, 'RESMİ ÜYE', 'GEYİK', 'KULÜBÜ', 'alfa-slab-one', 'deer') },
  { ad: 'Sen olmasan', make: () => afis(['sen olmasan', cav(C.siyah), 0.18], ['kime anlatırdım?', pac(C.turuncu), 0.2], undefined, [['rolling-on-the-floor-laughing', 0.1, 0.52, 0.28], ['speech-balloon', 0.9, 0.5, 0.28]]) },
]);

export const SEVGI = [...sevgili, ...dugun, ...arkadas];
