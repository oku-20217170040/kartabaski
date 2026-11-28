// Doğum günü, yaş günü ve kutlamalar.
import { C, Template, desen, e, foto, group, i, k, t, yaziDesen } from './araclar';
import { afis, balon, bant, cerceve, desenliSoz, dev, etiket, fotoOrta, fotoYan, ikiSatir, kutular, liste, muhur, odul, tanim, ustCizim, uyari, yanCizim, yayli, yukleniyor } from './kalip';

const pac = (color: string) => ({ font: 'pacifico', color });
const lob = (color: string) => ({ font: 'lobster', color });
const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const beb = (color: string) => ({ font: 'bebas-neue', color });
const mon = (color: string) => ({ font: 'montserrat', color, bold: true });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });

export const dogumGunu: Template[] = group('Doğum günü', 'dg', [
  { ad: 'Balonlu kutlama', ornek: ['Elif'], make: () => ikiSatir('İyi ki doğdun', '{AD}', pac(C.kirmizi), beb(C.lacivert), ['balloon', 'birthday-cake', 'party-popper']) },
  { ad: 'Harf kutuları', ornek: ['Zeynep'], make: (n) => [t('İyi ki doğdun', 'pacifico', 0.5, 0.18, 0.2, C.pembe), ...kutular(n.ad, [C.kirmizi, C.sari, C.mavi, C.yesil, C.mor], 0.52, 0.28), t('nice mutlu yıllara', 'caveat', 0.5, 0.85, 0.16, C.lacivert, { bold: true }), e('party-popper', 0.07, 0.84, 0.22), e('confetti-ball', 0.93, 0.18, 0.22)] },
  { ad: 'Konfeti yağmuru', ornek: ['Mert'], make: () => [k('confetti', 0.5, 0.5, 1, C.kirmizi, 1.5), t('İyi ki', 'caveat-brush', 0.5, 0.33, 0.2, C.turuncu), t('{ad}', 'shrikhand', 0.5, 0.65, 0.32, C.mor, { mw: 0.8 })] },
  { ad: 'Pasta tepeliği', ornek: ['Defne'], make: () => ustCizim('birthday-cake', 'Mutlu yıllar {ad}', lob(C.bordo), 'dileklerin gerçek olsun', cav(C.turuncu)) },
  { ad: 'Yaylı neşe', ornek: ['Can'], make: () => yayli('İYİ Kİ DOĞDUN', 'partying-face', '{AD}', { font: 'bungee', color: C.mavi }, { font: 'bungee', color: C.kirmizi }) },
  { ad: 'Parti mührü', ornek: ['Ali'], make: () => muhur(C.pembe, 'İYİ Kİ DOĞDUN', '{AD}', 'MUTLU YILLAR', 'oswald', 'balloon') },
  { ad: 'Gece partisi', ornek: ['Selin'], make: () => [k('rounded', 0.5, 0.5, 0.94, C.lacivert, 1.55), t('PARTİ ZAMANI', 'monoton', 0.5, 0.27, 0.14, C.limon, { mw: 0.82 }), t('{AD}', 'bungee', 0.5, 0.58, 0.24, C.beyaz, { mw: 0.76 }), t('iyi ki doğdun', 'sacramento', 0.5, 0.82, 0.16, C.seker), e('mirror-ball', 0.12, 0.6, 0.2), e('musical-notes', 0.88, 0.8, 0.2)] },
  { ad: 'Hediye kutusu', ornek: ['Ece'], make: () => yanCizim('wrapped-gift', [['En güzel', cav(C.turuncu), 0.17], ['hediye', pac(C.kirmizi), 0.24], ['sensin {ad}', cav(C.lacivert), 0.17]]) },
  { ad: 'Dilek tut', ornek: ['Naz'], make: () => [e('shooting-star', 0.17, 0.25, 0.32), t('Bir dilek tut', 'great-vibes', 0.55, 0.36, 0.24, C.mor, { mw: 0.7 }), t('{AD}', 'cinzel', 0.5, 0.66, 0.22, C.altin, { bold: true }), t('· mumları üfle ·', 'montserrat', 0.5, 0.86, 0.09, C.gri, { bold: true }), e('birthday-cake', 0.86, 0.72, 0.3)] },
  { ad: 'Retro dalga', ornek: ['Kaan'], make: () => [k('sunburst', 0.5, 0.5, 1.4, C.limon, 1.4), k('banner', 0.5, 0.6, 0.34, C.turuncu, 3.8), t('{AD}', 'shrikhand', 0.5, 0.57, 0.2, C.beyaz, { mw: 0.66 }), t('İYİ Kİ DOĞDUN', 'alfa-slab-one', 0.5, 0.22, 0.14, C.bordo, { mw: 0.88 })] },
  { ad: 'Neon parti', ornek: ['Deniz'], make: () => [t('HAPPY', 'monoton', 0.5, 0.2, 0.18, C.pembe), t('{AD}', 'righteous', 0.5, 0.52, 0.3, C.gok, { fx: 'shadow', fxColor: C.toz }), t('DAY', 'monoton', 0.5, 0.84, 0.18, C.mor), i('sparkle', 0.1, 0.25, 0.22, C.sari), i('star-four', 0.9, 0.7, 0.24, C.pembe)] },
  { ad: 'Yaş değil tecrübe', make: () => afis(['Yaş değil', cav(C.turuncu), 0.18], ['TECRÜBE', { font: 'anton', color: C.lacivert }, 0.34], ['aldım diyelim', cav(C.turuncu), 0.17], [['smiling-face-with-sunglasses', 0.12, 0.5, 0.3], ['sparkles', 0.88, 0.5, 0.28]]) },
  { ad: 'Doğum günü yükleniyor', ornek: ['Efe'], make: () => yukleniyor('{AD} YAŞ ALIYOR', 99, 'lütfen pastayı hazırlayın', C.pembe, 'birthday-cake') },
  { ad: 'Kullanım kılavuzu', ornek: ['Ada'], make: () => liste('{ad} için doğum günü', [['Pasta', true], ['Hediye', true], ['Sarılmak', true], ['Yaşlanmak', false]], C.mor, 'partying-face') },
  { ad: 'Doğum günü uyarısı', make: () => uyari('DİKKAT', ['BUGÜN', 'DOĞUM GÜNÜM', 'ŞIMARTIN'], 'birthday-cake') },
  { ad: 'Prenses günü', ornek: ['Lina'], make: () => [e('crown', 0.5, 0.18, 0.3), t('Prenses {ad}', 'berkshire-swash', 0.5, 0.52, 0.24, C.pembe, { mw: 0.62 }), t('bugün senin günün', 'sacramento', 0.5, 0.8, 0.17, C.mor), e('sparkling-heart', 0.07, 0.55, 0.24, -12), e('unicorn', 0.9, 0.6, 0.34)] },
  { ad: 'Süper kahraman', ornek: ['Poyraz'], make: () => [k('burst', 0.5, 0.5, 1.02, C.sari, 1.4), t('SÜPER', 'bangers', 0.5, 0.3, 0.22, C.kirmizi, { fx: 'outline', fxColor: C.beyaz }), t('{AD}', 'bangers', 0.5, 0.55, 0.3, C.lacivert, { mw: 0.6, fx: 'outline', fxColor: C.beyaz }), t('İYİ Kİ DOĞDUN!', 'bangers', 0.5, 0.78, 0.13, C.siyah), e('rocket', 0.08, 0.2, 0.28), e('high-voltage', 0.92, 0.8, 0.28)] },
  { ad: 'Uzay görevi', ornek: ['Atlas'], make: () => [e('rocket', 0.16, 0.5, 0.46, -8), t('GÖREV:', 'audiowide', 0.64, 0.22, 0.12, C.turuncu), t('{AD}', 'audiowide', 0.64, 0.48, 0.2, C.lacivert, { mw: 0.56 }), t('bir yaş daha büyüdü', 'quicksand', 0.64, 0.73, 0.09, C.siyah, { bold: true, mw: 0.56 }), e('ringed-planet', 0.92, 0.16, 0.22), e('glowing-star', 0.9, 0.86, 0.16)] },
  { ad: 'Dinozor partisi', ornek: ['Aras'], make: () => ikiSatir('Rooaar!', '{AD}', { font: 'luckiest-guy', color: C.yesil }, { font: 'luckiest-guy', color: C.turuncu, fx: 'shadow', fxColor: C.koyu }, ['t-rex', 'sauropod', 'balloon']) },
  { ad: 'Çiçekli yaş', ornek: ['Melis'], make: () => [t('Nice senelere', 'allura', 0.5, 0.3, 0.24, C.koyu, { mw: 0.64 }), t('{ad}', 'playfair-display', 0.5, 0.63, 0.26, C.bordo, { italic: true, mw: 0.62 }), e('bouquet', 0.09, 0.6, 0.4, -14), e('cherry-blossom', 0.9, 0.22, 0.24), e('tulip', 0.9, 0.74, 0.34, 14)] },
  { ad: 'Desenli isim', ornek: ['Sude'], make: () => [yaziDesen('{ad}', 'caveat', C.pembe, 0.28), k('rounded', 0.5, 0.5, 0.52, C.pembe, 2.4), t('İyi ki doğdun', 'pacifico', 0.5, 0.42, 0.18, C.beyaz, { mw: 0.7 }), t('{AD}', 'montserrat', 0.5, 0.64, 0.12, C.beyaz, { bold: true })] },
  { ad: 'Bilet: parti girişi', ornek: ['Bora'], make: () => [k('ticket', 0.5, 0.5, 0.72, C.sari, 2.05), k('dashed-line', 0.5, 0.65, 0.05, C.siyah, 22), t('PARTİ BİLETİ', 'bebas-neue', 0.5, 0.3, 0.19, C.siyah), t('{AD} · 1 KİŞİLİK', 'oswald', 0.5, 0.52, 0.12, C.bordo, { bold: true, mw: 0.7 }), t('geçerlilik: ömür boyu', 'courier-prime', 0.5, 0.76, 0.075, C.siyah, { bold: true }), e('party-popper', 0.1, 0.12, 0.22), e('confetti-ball', 0.9, 0.9, 0.2)] },
  { ad: 'Tanımı', ornek: ['Derya'], make: () => tanim('{ad}', '(isim) doğum günü çocuğu', ['1. Pastayı en çok hak eden.', '2. İyi ki var olan kişi.', '3. Bugün herkesin gözdesi.'], C.bordo, 'birthday-cake') },
  { ad: 'Şampiyon', ornek: ['Emir'], make: () => odul('YILIN DOĞUM GÜNÜ', '{ad}', 'BİRİNCİLİK ÖDÜLÜ', C.altin) },
  { ad: 'Balon balonu', ornek: ['Mira'], make: () => balon(C.pembe, 'Bugün benim günüm!', '{ad}', cav(C.bordo), 'partying-face') },
  { ad: 'Tatlı yaş', make: () => etiket('fl', 'doughnut', C.pembe, C.beyaz, [['tatlı bir', cav(C.kahve), 0.15], ['yaş daha', pac(C.pembe), 0.22]], 'cloud') },
  { ad: 'Renkli tabela', ornek: ['Rüzgar'], make: () => bant(C.mavi, 'iyi ki geldin dünyaya', '{AD}', 'mutlu yıllar', cav(C.lacivert), 'bungee', 'tape', 'balloon') },
  { ad: 'Fotoğraflı kutlama', ornek: ['Yağmur'], make: () => fotoYan('circle', C.sari, [['İyi ki', dan(C.bordo), 0.2], ['varsın', dan(C.bordo), 0.2], ['{ad}', mon(C.siyah), 0.12]], 'sparkles') },
  { ad: 'Polaroid anı', ornek: ['Ömer'], make: () => [k('rounded', 0.34, 0.49, 0.94, C.bej, 0.92, -5), foto(0, 0.34, 0.45, 0.72, { r: -5 }), t('{ad} · bugün', 'caveat', 0.34, 0.85, 0.11, C.siyah, { r: -5, bold: true, mw: 0.44 }), t('İyi ki', 'caveat-brush', 0.78, 0.36, 0.17, C.kirmizi, { mw: 0.34 }), t('doğdun', 'caveat-brush', 0.78, 0.6, 0.17, C.lacivert, { mw: 0.34 }), e('birthday-cake', 0.8, 0.86, 0.24)] },
  { ad: 'Kalpli fotoğraf', ornek: ['Hira'], make: () => fotoOrta('heart', C.pembe, 'İyi ki doğdun {ad}', pac(C.pembe), ['balloon', 'wrapped-gift']) },
  { ad: 'Üçlü anı', ornek: ['Asya'], make: () => [foto(0, 0.18, 0.4, 0.6, { shape: 'rounded', r: -6 }), foto(1, 0.5, 0.4, 0.6, { shape: 'rounded' }), foto(2, 0.82, 0.4, 0.6, { shape: 'rounded', r: 6 }), t('İyi ki doğdun {ad}', 'lobster', 0.5, 0.86, 0.19, C.kirmizi, { mw: 0.72 }), e('sparkles', 0.07, 0.86, 0.15)] },
  { ad: 'Yaşasın sen', make: () => desenliSoz('confetti', C.turuncu, 'Yaşasın sen!', { font: 'shrikhand', color: C.mor, fx: 'shadow', fxColor: C.limon }, 'iyi ki doğdun') },
  { ad: 'Sade ve şık', ornek: ['İrem'], make: () => cerceve('double-frame', C.altin, [['iyi ki doğdun', { font: 'cormorant-garamond', color: C.siyah, bold: true }, 0.13], ['{ad}', { font: 'great-vibes', color: C.altin }, 0.32], ['nice mutlu yıllara', { font: 'cinzel', color: C.siyah }, 0.09]]) },
  { ad: 'Kupa dolusu dilek', make: () => [t('SAĞLIK', 'oswald', 0.2, 0.2, 0.15, C.yesil, { r: -8, bold: true }), t('mutluluk', 'pacifico', 0.72, 0.18, 0.17, C.pembe, { r: 6 }), t('HUZUR', 'bungee', 0.5, 0.45, 0.19, C.mavi), t('bol kahkaha', 'caveat', 0.24, 0.7, 0.17, C.turuncu, { r: 8, bold: true }), t('şans', 'lobster', 0.8, 0.66, 0.22, C.yesil, { r: -10 }), t('hepsi sana', 'sacramento', 0.55, 0.88, 0.17, C.bordo), e('four-leaf-clover', 0.93, 0.88, 0.18)] },
]);

const yas = (n: number, ad: string, make: Template['make']): Omit<Template, 'grup' | 'id'> => ({ ad, etiket: n ? `${n} yaş` : 'doğum yılı', ornek: ['Mert'], make });
const bigNumber = (n: number, color: string, shadow: string, font: string, sus: [string, string]) => () =>
  dev(String(n), { font, color, fx: 'shadow', fxColor: shadow }, '{ad}', 'yaşın kutlu olsun', cav(C.siyah), sus);

export const yasGunu: Template[] = group('Yaş günü', 'yas', [
  yas(1, 'İlk yaşım', () => [e('baby', 0.15, 0.55, 0.4), t('1', 'modak', 0.52, 0.45, 0.66, C.gok), t('{ad}', 'pacifico', 0.82, 0.38, 0.19, C.pembe, { mw: 0.34 }), t('ilk yaşım', 'caveat', 0.82, 0.62, 0.15, C.siyah, { bold: true }), e('balloon', 0.34, 0.2, 0.24), e('teddy-bear', 0.86, 0.84, 0.24)]),
  yas(2, 'İki yaş canavarı', () => ikiSatir('2 yaş canavarı', '{AD}', { font: 'luckiest-guy', color: C.yesil }, { font: 'luckiest-guy', color: C.mor }, ['alien-monster', 'balloon'])),
  yas(3, 'Üç yaş', bigNumber(3, C.pembe, C.seker, 'modak', ['unicorn', 'rainbow'])),
  yas(4, 'Dört yaş', bigNumber(4, C.yesil, C.limon, 'luckiest-guy', ['sauropod', 't-rex'])),
  yas(5, 'Beş yaş', bigNumber(5, C.turuncu, C.limon, 'modak', ['rocket', 'glowing-star'])),
  yas(6, 'Okullu oldum', () => [e('backpack', 0.14, 0.5, 0.45), t('6', 'modak', 0.5, 0.5, 0.64, C.mavi), t('{ad}', 'baloo-2', 0.82, 0.34, 0.19, C.kirmizi, { bold: true, mw: 0.32 }), t('okullu oldu', 'patrick-hand', 0.82, 0.62, 0.14, C.siyah), e('pencil', 0.84, 0.84, 0.2)]),
  yas(7, 'Yedi yaş', bigNumber(7, C.mor, C.lavanta, 'luckiest-guy', ['butterfly', 'balloon'])),
  yas(10, 'Çift haneler', () => [t('ARTIK', 'bungee', 0.5, 0.13, 0.13, C.lacivert), t('10', 'bungee', 0.5, 0.5, 0.52, C.kirmizi, { fx: 'outline', fxColor: C.limon }), t('çift haneliyim', 'caveat', 0.5, 0.88, 0.17, C.lacivert, { bold: true }), e('video-game', 0.1, 0.5, 0.34, -12), e('soccer-ball', 0.9, 0.5, 0.3)]),
  yas(13, 'Genç oldum', () => [k('rounded', 0.5, 0.5, 0.9, C.siyah, 1.55), t('LEVEL', 'press-start-2p', 0.5, 0.22, 0.11, C.limon), t('13', 'press-start-2p', 0.5, 0.52, 0.34, C.beyaz), t('{AD} KİLİDİ AÇTI', 'vt323', 0.5, 0.83, 0.15, C.cimen, { mw: 0.76 }), e('video-game', 0.12, 0.52, 0.24)]),
  yas(15, 'On beş', bigNumber(15, C.turkuaz, C.nane, 'righteous', ['headphone', 'sparkles'])),
  yas(18, 'Resmen büyüdüm', () => [t('resmen', 'caveat', 0.5, 0.13, 0.16, C.gri, { bold: true }), t('18', 'anton', 0.5, 0.5, 0.55, C.kirmizi), t('BÜYÜDÜM', 'anton', 0.5, 0.89, 0.15, C.siyah), e('key', 0.1, 0.5, 0.36, -30), e('automobile', 0.9, 0.5, 0.36)]),
  yas(18, 'Ehliyet vakti', () => [k('plate', 0.5, 0.5, 0.42, C.siyah, 3.2), t('{AD} 18', 'oswald', 0.56, 0.5, 0.2, C.siyah, { bold: true, mw: 0.56 }), t('yollar artık benim', 'caveat', 0.5, 0.15, 0.17, C.kirmizi, { bold: true }), t('lütfen kenara çekilin', 'caveat', 0.5, 0.85, 0.15, C.lacivert, { bold: true }), e('racing-car', 0.9, 0.18, 0.2)]),
  yas(20, 'Yirmilik', bigNumber(20, C.mor, C.toz, 'shrikhand', ['party-popper', 'confetti-ball'])),
  yas(25, 'Çeyrek asır', () => [k('laurel', 0.5, 0.52, 1, C.altin, 1.45), t('25', 'abril-fatface', 0.5, 0.46, 0.4, C.siyah), t('ÇEYREK ASIR', 'cinzel', 0.5, 0.75, 0.1, C.altin, { bold: true }), t('{ad}', 'great-vibes', 0.5, 0.16, 0.19, C.bordo)]),
  yas(30, 'Otuzluk klasik', () => [t('EST.', 'cinzel', 0.2, 0.5, 0.13, C.gri), t('30', 'abril-fatface', 0.5, 0.45, 0.5, C.lacivert), t('YIL', 'cinzel', 0.8, 0.5, 0.13, C.gri), t('{ad} · yıllanmış kalite', 'cormorant-garamond', 0.5, 0.86, 0.12, C.siyah, { bold: true, italic: true }), k('double-line', 0.5, 0.13, 0.08, C.altin, 8)]),
  yas(30, 'Otuz oldum şakası', () => balon(C.mor, '30 mu? Hayır, 29+1', '{ad}', cav(C.siyah), 'grinning-face-with-sweat')),
  yas(35, 'Yolun yarısı', () => afis(['Yaş 35', { font: 'playfair-display', color: C.bordo, bold: true }, 0.3], ['yolun yarısı eder', { font: 'cormorant-garamond', color: C.siyah, bold: true }, 0.14], ['ama keyfi tam', cav(C.turuncu), 0.15], [['maple-leaf', 0.1, 0.5, 0.3], ['fallen-leaf', 0.9, 0.5, 0.3]])),
  yas(40, 'Kırk kere maşallah', () => [t('40', 'alfa-slab-one', 0.5, 0.44, 0.48, C.turkuaz, { fx: 'shadow', fxColor: C.nane }), t('kırk kere maşallah', 'pacifico', 0.5, 0.82, 0.17, C.bordo), e('nazar-amulet', 0.12, 0.42, 0.34), e('nazar-amulet', 0.88, 0.42, 0.34), t('{ad}', 'montserrat', 0.5, 0.1, 0.1, C.siyah, { bold: true })]),
  yas(45, 'Kırk beşlik plak', () => [k('circle', 0.21, 0.5, 0.58, C.siyah), k('ring', 0.21, 0.5, 0.43, C.gri), k('circle', 0.21, 0.5, 0.23, C.kirmizi), t('45', 'righteous', 0.21, 0.5, 0.11, C.beyaz), t('kırk beşlik', 'lobster', 0.7, 0.34, 0.2, C.siyah, { mw: 0.52 }), t('{AD}', 'bebas-neue', 0.7, 0.62, 0.22, C.kirmizi, { mw: 0.52 }), e('musical-notes', 0.9, 0.84, 0.18)]),
  yas(50, 'Altın yaş', () => [k('seal', 0.5, 0.5, 0.96, C.altin), t('50', 'cinzel-decorative', 0.5, 0.46, 0.34, C.beyaz, { bold: true }), t('ALTIN YAŞ', 'cinzel', 0.5, 0.72, 0.09, C.beyaz, { bold: true }), t('{ad}', 'great-vibes', 0.5, 0.23, 0.14, C.beyaz), e('sparkles', 0.1, 0.2, 0.24), e('sparkles', 0.9, 0.8, 0.24)]),
  yas(60, 'Altmışlık delikanlı', () => dev('60', { font: 'rubik-bubbles', color: C.turuncu }, 'yaşasın', '{ad} hâlâ genç', cav(C.siyah), ['flexed-biceps', 'sparkles'])),
  yas(70, 'Çınar', () => yanCizim('deciduous-tree', [['70 yıllık', cav(C.kahve), 0.18], ['koca çınar', lob(C.koyu), 0.23], ['{ad}', mon(C.siyah), 0.13]])),
  yas(0, 'Doğum yılı rozeti', () => muhur(C.lacivert, '{AD}', '1995', 'ORİJİNAL MODEL', 'oswald')),
  yas(0, 'Sınırlı üretim', () => [k('double-frame', 0.5, 0.5, 0.92, C.siyah, 1.55), t('SINIRLI ÜRETİM', 'bebas-neue', 0.5, 0.2, 0.15, C.siyah), t('1990', 'anton', 0.5, 0.5, 0.34, C.kirmizi), t('{AD} · TEK ADET', 'oswald', 0.5, 0.8, 0.11, C.siyah, { bold: true, mw: 0.74 })]),
  yas(0, 'Yaşım gizli', () => etiket('ph', 'star', C.sari, C.siyah, [['YAŞ', { font: 'anton', color: C.sari }, 0.17], ['??', { font: 'anton', color: C.beyaz }, 0.3], ['sorulmaz', cav(C.beyaz), 0.13]], 'circle')),
]);

export const tebrik: Template[] = group('Tebrik ve dilek', 'tbr', [
  { ad: 'Tebrikler', ornek: ['Seda'], make: () => ikiSatir('Tebrikler', '{AD}', pac(C.yesil), beb(C.lacivert), ['party-popper', 'trophy', 'sparkles']) },
  { ad: 'Başardın', make: () => desenliSoz('star', C.sari, 'BAŞARDIN!', { font: 'bangers', color: C.mavi, fx: 'outline', fxColor: C.limon }, 'seninle gurur duyuyoruz') },
  { ad: 'Teşekkür ederim', make: () => yayli('iyi ki varsın', 'folded-hands', 'teşekkür ederim', dan(C.mor), dan(C.pembe)) },
  { ad: 'Minnettarım', ornek: ['Ayla'], make: () => yanCizim('sunflower', [['Sevgili {ad},', cav(C.kahve), 0.16], ['her şey için', pac(C.turuncu), 0.19], ['teşekkürler', pac(C.turuncu), 0.19]]) },
  { ad: 'Geçmiş olsun', make: () => ustCizim('face-with-thermometer', 'Geçmiş olsun', pac(C.turkuaz), 'en kısa zamanda ayağa kalk', cav(C.siyah)) },
  { ad: 'Şifa kupası', make: () => liste('Şifa reçetesi', [['Sıcak çay', true], ['Bol uyku', true], ['Sevgi', true], ['İş', false]], C.turkuaz, 'teacup-without-handle') },
  { ad: 'Yeni ev', ornek: ['Yıldız'], make: () => yanCizim('house-with-garden', [['Yeni yuvanız', cav(C.koyu), 0.17], ['hayırlı olsun', pac(C.turuncu), 0.2], ['{ad} ailesi', mon(C.siyah), 0.11]], true) },
  { ad: 'Ev sıcaklığı', ornek: ['Kaya'], make: () => cerceve('dashed-frame', C.kahve, [['{AD} EVİ', { font: 'oswald', color: C.kahve, bold: true }, 0.17], ['kapımız açık', dan(C.turuncu), 0.2], ['kahve hazır', cav(C.siyah), 0.14]], 'key') },
  { ad: 'Yeni iş', ornek: ['Onur'], make: () => ikiSatir('yeni işin hayırlı olsun', '{AD}', cav(C.lacivert), { font: 'anton', color: C.turuncu }, ['briefcase', 'rocket']) },
  { ad: 'Terfi', make: () => odul('TERFİ EDEN', 'sen', 'HAK EDİLMİŞTİR', C.mavi, 'chart-increasing') },
  { ad: 'Güle güle', make: () => yayli('seni özleyeceğiz', 'waving-hand', 'yolun açık olsun', cav(C.mor), cav(C.mor)) },
  { ad: 'Veda: kaçma', make: () => balon(C.turuncu, 'Gidiyorsun ama kupan burada!', 'ekip', cav(C.siyah), 'loudly-crying-face') },
  { ad: 'Emeklilik', make: () => [e('beach-with-umbrella', 0.17, 0.52, 0.53), t('EMEKLİ', 'alfa-slab-one', 0.65, 0.3, 0.22, C.turkuaz, { mw: 0.56 }), t('artık acelem yok', 'pacifico', 0.65, 0.58, 0.15, C.turuncu, { mw: 0.56 }), t('mesai: 0 saat', 'courier-prime', 0.65, 0.8, 0.085, C.siyah, { bold: true }), e('sun-with-face', 0.92, 0.14, 0.2)] },
  { ad: 'Emeklilik tabelası', ornek: ['Hasan'], make: () => bant(C.koyu, 'yıllarca emek verdin', '{AD} EMEKLİ', 'şimdi keyif zamanı', cav(C.koyu), 'oswald', 'banner', 'palm-tree') },
  { ad: 'Asker uğurlama', ornek: ['Yiğit'], make: () => muhur(C.koyu, 'HAYIRLI TEZKERELER', '{AD}', 'EN BÜYÜK ASKER', 'oswald', 'sports-medal') },
  { ad: 'Şafak sayıyor', ornek: ['Burak'], make: () => dev('180', { font: 'black-ops-one', color: C.koyu }, '{AD} · ŞAFAK', 'gün sayılır, yol biter', { font: 'oswald', color: C.siyah, bold: true }, ['military-helmet', 'spiral-calendar'], 0.56) },
  { ad: 'İyi yolculuklar', make: () => [desen('ph', 'airplane', C.gok, 0.25, 0.25), t('İyi yolculuklar', 'kaushan-script', 0.5, 0.45, 0.24, C.lacivert), t('dönüşte anlat', 'caveat', 0.5, 0.75, 0.15, C.turuncu, { bold: true }), e('luggage', 0.1, 0.8, 0.26)] },
  { ad: 'Hayırlı olsun', make: () => ustCizim('clapping-hands', 'Hayırlı olsun', lob(C.bordo), 'bol kazançlar', mon(C.siyah)) },
  { ad: 'Moral kupası', make: () => afis(['Sen', cav(C.gri), 0.16], ['YAPARSIN', { font: 'anton', color: C.turuncu }, 0.34], ['biz inanıyoruz', pac(C.lacivert), 0.15], [['flexed-biceps', 0.1, 0.5, 0.32], ['glowing-star', 0.9, 0.5, 0.28]]) },
  { ad: 'İyi ki varsın', make: () => etiket('fl', 'red-heart', C.pembe, C.beyaz, [['iyi ki', cav(C.siyah), 0.17], ['varsın', pac(C.kirmizi), 0.26]], 'blob') },
  { ad: 'Fotoğraflı teşekkür', make: () => fotoYan('rounded', undefined, [['Her şey için', cav(C.siyah), 0.14], ['teşekkürler', dan(C.turkuaz), 0.19]], 'folded-hands', true) },
  { ad: 'Fotoğraflı tebrik', ornek: ['Ceren'], make: () => fotoOrta('circle', C.altin, 'Tebrikler {ad}!', pac(C.altin), ['party-popper', 'trophy']) },
  { ad: 'Özür dilerim', make: () => balon(C.gok, 'Barışalım mı? Kahve benden', 'özür dilerim', cav(C.siyah), 'pleading-face') },
  { ad: 'Hoş geldin', ornek: ['Nehir'], make: () => ikiSatir('hoş geldin', '{AD}', dan(C.turkuaz), { font: 'righteous', color: C.mor }, ['waving-hand', 'sparkles']) },
  { ad: 'Seni özledim', make: () => yanCizim('teddy-bear', [['uzakta olsan da', cav(C.siyah), 0.16], ['aklımdasın', dan(C.bordo), 0.23], ['seni özledim', mon(C.pembe), 0.1]]) },
]);

export const KUTLAMA = [...dogumGunu, ...yasGunu, ...tebrik];
