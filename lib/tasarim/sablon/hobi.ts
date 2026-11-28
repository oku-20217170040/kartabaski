// Spor, hobiler, oyun, evcil dostlar, doğa ve gezi.
import { C, Template, desen, e, foto, group, i, k, t } from './araclar';
import { balon, bant, cerceve, dev, muhur, odul, ustCizim, uyari, yanCizim, yayli, yukleniyor } from './kalip';

const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const mon = (color: string) => ({ font: 'montserrat', color, bold: true });
const osw = (color: string) => ({ font: 'oswald', color, bold: true });

export const spor: Template[] = group('Spor', 'spr', [
  { ad: 'Skor tabelası', ornek: ['Mert', 'Rakip'], make: () => [k('rounded', 0.5, 0.5, 0.9, C.siyah, 1.58), t('{AD}', 'oswald', 0.27, 0.24, 0.13, C.beyaz, { bold: true, mw: 0.34 }), t('{ES}', 'oswald', 0.73, 0.24, 0.13, C.beyaz, { bold: true, mw: 0.34 }), t('7', 'anton', 0.27, 0.55, 0.38, C.limon), t(':', 'anton', 0.5, 0.52, 0.3, C.beyaz), t('0', 'anton', 0.73, 0.55, 0.38, C.kirmizi), t('maç sonucu', 'caveat', 0.5, 0.84, 0.12, C.beyaz, { bold: true })] },
  { ad: 'Forma numarası', ornek: ['Arda'], make: () => [t('{AD}', 'black-ops-one', 0.5, 0.18, 0.19, C.lacivert, { curve: 22 }), t('10', 'black-ops-one', 0.5, 0.62, 0.52, C.kirmizi, { fx: 'outline', fxColor: C.lacivert }), e('soccer-ball', 0.1, 0.72, 0.28), e('soccer-ball', 0.9, 0.72, 0.28)] },
  { ad: 'Taraftar atkısı', ornek: ['Bizim Takım'], make: () => [k('band', 0.5, 0.32, 0.24, C.kirmizi, 6), k('band', 0.5, 0.68, 0.24, C.lacivert, 6), t('{AD}', 'anton', 0.5, 0.32, 0.17, C.beyaz, { mw: 0.86 }), t('HEP DESTEK TAM DESTEK', 'oswald', 0.5, 0.68, 0.11, C.beyaz, { bold: true, mw: 0.86 })] },
  { ad: 'Basketbol', make: () => yanCizim('basketball', [['pota', cav(C.siyah), 0.18], ['SMAÇ', { font: 'bungee', color: C.turuncu }, 0.3], ['zamanı', cav(C.siyah), 0.17]]) },
  { ad: 'Voleybol', make: () => muhur(C.sari, 'FİLENİN', 'SULTANI', 'SERVİS BENDE', 'oswald', 'volleyball') },
  { ad: 'Salon canavarı', make: () => [e('flexed-biceps', 0.14, 0.5, 0.42), t('NO PAIN', 'anton', 0.62, 0.34, 0.24, C.siyah, { mw: 0.56 }), t('NO GAIN', 'anton', 0.62, 0.64, 0.24, C.kirmizi, { mw: 0.56 }), t('bir set daha', 'caveat', 0.62, 0.87, 0.12, C.gri, { bold: true }), i('barbell', 0.9, 0.14, 0.22, C.siyah)] },
  { ad: 'Koşucu', make: () => [e('person-running', 0.15, 0.52, 0.48), t('KOŞ', 'righteous', 0.62, 0.3, 0.3, C.turuncu), t('kahve için bile olsa', 'caveat', 0.62, 0.62, 0.14, C.siyah, { bold: true, mw: 0.56 }), k('zigzag', 0.62, 0.83, 0.09, C.turkuaz, 5)] },
  { ad: '42K', ornek: ['Cem'], make: () => dev('42K', { font: 'anton', color: C.mavi }, '{AD}', 'MARATON BİTİRİCİ', osw(C.siyah), ['sports-medal', 'running-shoe']) },
  { ad: 'Yoga', make: () => yayli('nefes al', 'person-in-lotus-position', 'akışta kal', { font: 'sacramento', color: C.mor }, { font: 'sacramento', color: C.turkuaz }) },
  { ad: 'Pilates', make: () => yanCizim('woman-cartwheeling', [['merkez', cav(C.pembe), 0.18], ['PİLATES', { font: 'josefin-sans', color: C.mor, bold: true }, 0.22], ['dik dur', pac(C.pembe), 0.18]], true) },
  { ad: 'Bisiklet', make: () => [e('person-biking', 0.5, 0.36, 0.56), t('pedala devam', 'kaushan-script', 0.5, 0.78, 0.2, C.koyu), k('dashed-line', 0.5, 0.93, 0.05, C.gri, 20)] },
  { ad: 'Yüzme', make: () => [k('wave', 0.5, 0.74, 0.14, C.gok, 9), k('wave', 0.5, 0.9, 0.11, C.mavi, 11), e('person-swimming', 0.5, 0.52, 0.34), t('kulaç kulaç', 'pacifico', 0.5, 0.2, 0.23, C.lacivert)] },
  { ad: 'Dalış', make: () => [desen('kt', 'wave', C.buz, 0.5, 0.2), e('diving-mask', 0.15, 0.5, 0.4), t('DERİNDE', 'bebas-neue', 0.63, 0.38, 0.28, C.lacivert, { mw: 0.56 }), t('huzur var', 'sacramento', 0.63, 0.66, 0.2, C.turkuaz), e('tropical-fish', 0.9, 0.84, 0.22)] },
  { ad: 'Tenis', make: () => muhur(C.yesil, 'TENİS KULÜBÜ', 'ACE', 'SERVİS ATAN', 'oswald', 'tennis') },
  { ad: 'Boks', make: () => [e('boxing-glove', 0.14, 0.5, 0.42, -18), e('boxing-glove', 0.86, 0.5, 0.42, 18), t('SON', 'anton', 0.5, 0.32, 0.22, C.siyah), t('RAUNT', 'anton', 0.5, 0.62, 0.26, C.kirmizi, { mw: 0.44 }), t('pes yok', 'caveat-brush', 0.5, 0.87, 0.12, C.siyah)] },
  { ad: 'Kayak', make: () => yanCizim('skier', [['karın', cav(C.gok), 0.18], ['tadını', pac(C.lacivert), 0.24], ['çıkar', pac(C.gok), 0.24]]) },
  { ad: 'Masa tenisi', make: () => balon(C.kirmizi, 'Revanş istiyorum!', 'masa tenisçi', { font: 'bangers', color: C.siyah }, 'ping-pong') },
  { ad: 'Şampiyon kupası', ornek: ['Efe'], make: () => odul('ŞAMPİYON', '{ad}', 'LİG BİRİNCİSİ', C.altin) },
  { ad: 'Karate', ornek: ['Kuzey'], make: () => bant(C.siyah, '{ad}', 'SİYAH KUŞAK', 'disiplin ve saygı', cav(C.siyah), 'oswald', 'band', 'martial-arts-uniform') },
  { ad: 'Satranç', make: () => [desen('kt', 'diamond', C.gri, 0.16, 0.2), e('chess-pawn', 0.15, 0.5, 0.45), t('ŞAH', 'cinzel', 0.62, 0.32, 0.28, C.siyah, { bold: true }), t('MAT', 'cinzel', 0.62, 0.66, 0.28, C.bordo, { bold: true }), e('crown', 0.9, 0.16, 0.22)] },
]);

export const hobi: Template[] = group('Hobiler', 'hbi', [
  { ad: 'Oyun modu', ornek: ['Efe'], make: () => [k('rounded', 0.5, 0.5, 0.94, C.siyah, 1.55), t('PLAYER 1', 'press-start-2p', 0.5, 0.2, 0.09, C.limon), t('{AD}', 'press-start-2p', 0.5, 0.48, 0.18, C.beyaz, { mw: 0.76 }), t('HAZIR', 'press-start-2p', 0.5, 0.72, 0.09, C.cimen), e('video-game', 0.15, 0.84, 0.2), e('joystick', 0.85, 0.84, 0.2)] },
  { ad: 'Oyun yükleniyor', make: () => yukleniyor('SEVİYE ATLANIYOR', 88, 'kaydetmeden kapatma', C.mor, 'video-game') },
  { ad: 'Game over', make: () => [t('GAME', 'rubik-glitch', 0.5, 0.3, 0.3, C.kirmizi), t('OVER', 'rubik-glitch', 0.5, 0.62, 0.3, C.siyah), t('devam? kahve at', 'press-start-2p', 0.5, 0.87, 0.07, C.mor, { mw: 0.8 }), e('alien-monster', 0.09, 0.5, 0.26), e('alien-monster', 0.91, 0.5, 0.26)] },
  { ad: 'Kitap kurdu', make: () => yanCizim('books', [['bir sayfa', cav(C.kahve), 0.18], ['KİTAP', { font: 'alfa-slab-one', color: C.bordo }, 0.28], ['kurdu', pac(C.koyu), 0.2]]) },
  { ad: 'Okuma saati', make: () => cerceve('double-frame', C.kahve, [['sessizlik lütfen', cav(C.siyah), 0.14], ['bölüm sonu', { font: 'playfair-display', color: C.kahve, italic: true }, 0.2], ['yaklaşıyor', { font: 'playfair-display', color: C.kahve, italic: true }, 0.2]], 'open-book') },
  { ad: 'Müzik hayattır', make: () => [e('headphone', 0.15, 0.5, 0.45), t('müzik', 'sacramento', 0.62, 0.28, 0.3, C.mor), t('HAYATTIR', 'bebas-neue', 0.62, 0.62, 0.28, C.siyah, { mw: 0.54 }), e('musical-notes', 0.9, 0.84, 0.24)] },
  { ad: 'Gitarist', ornek: ['Can'], make: () => yanCizim('guitar', [['{ad}', { font: 'yellowtail', color: C.turuncu }, 0.3], ['ROCK RUHU', osw(C.siyah), 0.17], ['sesi sonuna kadar', cav(C.gri), 0.13]]) },
  { ad: 'Piyano', make: () => [e('musical-keyboard', 0.5, 0.66, 0.5), t('tuşların dili', 'great-vibes', 0.5, 0.26, 0.28, C.siyah), e('musical-note', 0.1, 0.4, 0.22, -14), e('musical-note', 0.9, 0.4, 0.22, 14)] },
  { ad: 'Plak sever', make: () => [k('circle', 0.21, 0.5, 0.58, C.siyah), k('ring', 0.21, 0.5, 0.44, C.gri), k('ring', 0.21, 0.5, 0.32, C.gri), k('circle', 0.21, 0.5, 0.19, C.turuncu), t('A yüzü', 'caveat', 0.7, 0.24, 0.17, C.gri, { bold: true }), t('VİNİL', 'monoton', 0.7, 0.52, 0.24, C.turuncu, { mw: 0.52 }), t('çizik değil, karakter', 'caveat', 0.7, 0.82, 0.12, C.siyah, { bold: true, mw: 0.52 })] },
  { ad: 'Fotoğraf tutkusu', make: () => yanCizim('camera-with-flash', [['kıpırdama', cav(C.siyah), 0.18], ['çekiyorum', pac(C.turkuaz), 0.23], ['IŞIK PEŞİNDE', mon(C.lacivert), 0.095]], true) },
  { ad: 'Sinema gecesi', make: () => [e('popcorn', 0.13, 0.55, 0.43), e('clapper-board', 0.87, 0.45, 0.35, 10), t('SİNEMA', 'bungee', 0.5, 0.34, 0.2, C.kirmizi, { mw: 0.46 }), t('gecesi', 'lobster', 0.5, 0.64, 0.24, C.siyah)] },
  { ad: 'Bahçıvan', make: () => [e('potted-plant', 0.14, 0.55, 0.45), e('sunflower', 0.88, 0.55, 0.42), t('toprakla', 'caveat', 0.5, 0.26, 0.18, C.kahve, { bold: true }), t('mutlu', 'pacifico', 0.5, 0.52, 0.28, C.yesil), t('bahçıvan', 'caveat', 0.5, 0.8, 0.17, C.koyu, { bold: true })] },
  { ad: 'Bitki ebeveyni', make: () => yayli('sula, sev', 'potted-plant', 'bitki ebeveyni', cav(C.yesil), { font: 'berkshire-swash', color: C.koyu }) },
  { ad: 'Kamp ateşi', make: () => muhur(C.koyu, 'DOĞAYA KAÇIŞ', 'KAMP', 'YILDIZLAR ALTINDA', 'oswald', 'camping') },
  { ad: 'Kampçı', make: () => [e('camping', 0.5, 0.4, 0.56), t('ev dediğin', 'caveat', 0.17, 0.2, 0.15, C.koyu, { bold: true, r: -8 }), t('kurulur', 'caveat', 0.83, 0.2, 0.15, C.koyu, { bold: true, r: 8 }), t('KAMP MODU', 'alfa-slab-one', 0.5, 0.84, 0.19, C.turuncu), e('evergreen-tree', 0.09, 0.62, 0.36), e('evergreen-tree', 0.91, 0.62, 0.36)] },
  { ad: 'Dağcı', make: () => [e('snow-capped-mountain', 0.5, 0.36, 0.62), t('ZİRVE SENİN', 'bebas-neue', 0.5, 0.8, 0.23, C.lacivert), k('line', 0.5, 0.95, 0.05, C.turuncu, 8)] },
  { ad: 'Balıkçı', make: () => yanCizim('fishing-pole', [['sabret', cav(C.siyah), 0.18], ['RASTGELE', { font: 'alfa-slab-one', color: C.mavi }, 0.22], ['balıkçı', pac(C.turkuaz), 0.2]]) },
  { ad: 'Motorcu', ornek: ['Kaan'], make: () => [e('motorcycle', 0.5, 0.48, 0.5), t('{AD}', 'black-ops-one', 0.5, 0.14, 0.17, C.siyah), t('ÖZGÜRLÜK İKİ TEKERDE', 'oswald', 0.5, 0.84, 0.11, C.kirmizi, { bold: true })] },
  { ad: 'Araba tutkunu', make: () => [e('racing-car', 0.5, 0.5, 0.5), t('benzin kokusu', 'caveat', 0.5, 0.16, 0.18, C.siyah, { bold: true }), t('YOLA AŞIK', 'bungee', 0.5, 0.84, 0.17, C.kirmizi)] },
  { ad: 'Aşçı evde', ornek: ['Ece'], make: () => bant(C.turuncu, '{ad}’nin', 'MUTFAĞI', 'tarif sorma, ye', cav(C.kahve), 'oswald', 'banner', 'cooking') },
  { ad: 'Örgü', make: () => yanCizim('yarn', [['ilmek ilmek', cav(C.mor), 0.17], ['huzur', { font: 'berkshire-swash', color: C.pembe }, 0.3], ['örüyorum', pac(C.mor), 0.17]], true) },
  { ad: 'Resim yapmak', make: () => yayli('hayal gücü', 'artist-palette', 'fırçanın ucunda', { font: 'caveat-brush', color: C.mor }, { font: 'caveat-brush', color: C.turuncu }) },
  { ad: 'Yapbozcu', make: () => [desen('ph', 'puzzle-piece', C.lila, 0.3), k('rounded', 0.5, 0.5, 0.5, C.mor, 2.3), t('son parça', 'caveat', 0.5, 0.4, 0.15, C.beyaz, { bold: true }), t('NEREDE?', 'bungee', 0.5, 0.62, 0.17, C.limon, { mw: 0.68 })] },
  { ad: 'Dans', make: () => [e('woman-dancing', 0.13, 0.5, 0.48), e('man-dancing', 0.87, 0.5, 0.48), t('dans', 'great-vibes', 0.5, 0.36, 0.36, C.kirmizi), t('ET GİTSİN', 'oswald', 0.5, 0.7, 0.15, C.siyah, { bold: true })] },
  { ad: 'Astronomi', make: () => [k('circle', 0.5, 0.5, 0.96, C.lacivert), e('ringed-planet', 0.5, 0.42, 0.34), t('yıldız tozu', 'sacramento', 0.5, 0.72, 0.15, C.beyaz, { mw: 0.42 }), i('star-four', 0.37, 0.24, 0.09, C.limon), i('star-four', 0.64, 0.2, 0.07, C.beyaz), e('telescope', 0.09, 0.66, 0.34), e('comet', 0.91, 0.3, 0.3)] },
]);

export const evcil: Template[] = group('Evcil dost', 'evc', [
  { ad: 'Patili dostum', ornek: ['Pamuk'], make: () => [foto(0, 0.26, 0.5, 0.76, { shape: 'circle', border: C.turuncu }), t('{ad}', 'baloo-2', 0.76, 0.48, 0.2, C.turuncu, { bold: true }), t('evin patronu', 'patrick-hand', 0.76, 0.74, 0.11, C.siyah), e('paw-prints', 0.89, 0.18, 0.24, 15)] },
  { ad: 'Kedi insanı', make: () => yanCizim('cat-face', [['ben bir', cav(C.siyah), 0.17], ['KEDİ', { font: 'luckiest-guy', color: C.turuncu }, 0.32], ['insanıyım', pac(C.mor), 0.19]]) },
  { ad: 'Köpek insanı', make: () => yanCizim('dog-face', [['ben bir', cav(C.siyah), 0.17], ['KÖPEK', { font: 'luckiest-guy', color: C.kahve }, 0.28], ['insanıyım', pac(C.turuncu), 0.19]], true) },
  { ad: 'Kedi hizmetlisi', ornek: ['Boncuk'], make: () => odul('RESMİ HİZMETLİSİ', '{ad}', 'NİN KÖLESİ', C.mor, 'crown') },
  { ad: 'Mama saati', make: () => uyari('MİYAV', ['MAMA', 'SAATİ', 'GELDİ'], 'pouting-cat', C.pembe, C.beyaz) },
  { ad: 'Tüy her yerde', make: () => balon(C.turuncu, 'Tüyüm aksesuarındır', 'kedin', { font: 'patrick-hand', color: C.siyah }, 'smiling-cat-with-heart-eyes') },
  { ad: 'Pati deseni', ornek: ['Zeytin'], make: () => [desen('ph', 'paw-print', C.sutlu, 0.35), k('pill', 0.5, 0.5, 0.42, C.kahve, 2.7), t('{ad}', 'pacifico', 0.5, 0.5, 0.24, C.bej, { mw: 0.64 })] },
  { ad: 'Sadık dost', ornek: ['Karabaş'], make: () => yayli('en sadık dost', 'dog', '{ad}', cav(C.kahve), { font: 'alfa-slab-one', color: C.kahve }) },
  { ad: 'Kuşum', ornek: ['Limon'], make: () => ustCizim('bird', '{ad}', pac(C.turuncu), 'cik cik mutluluk', cav(C.koyu)) },
  { ad: 'Akvaryum', make: () => [desen('kt', 'wave', C.buz, 0.5, 0.2), e('tropical-fish', 0.16, 0.4, 0.4), e('fish', 0.84, 0.68, 0.34), t('balık hafızası', 'caveat', 0.5, 0.36, 0.17, C.lacivert, { bold: true, mw: 0.44 }), t('neydi o?', 'pacifico', 0.5, 0.66, 0.2, C.mavi)] },
  { ad: 'Tavşan', ornek: ['Fındık'], make: () => yanCizim('rabbit-face', [['{ad}', { font: 'grandstander', color: C.pembe, bold: true }, 0.3], ['hop hop', pac(C.turuncu), 0.2]]) },
  { ad: 'Hamster', ornek: ['Leblebi'], make: () => yanCizim('hamster', [['{ad}', { font: 'baloo-2', color: C.kahve, bold: true }, 0.28], ['yanak uzmanı', cav(C.turuncu), 0.16]], true) },
  { ad: 'At sevgisi', ornek: ['Rüzgâr'], make: () => yanCizim('horse', [['{ad}', { font: 'kaushan-script', color: C.kahve }, 0.28], ['dörtnala', cav(C.siyah), 0.18]]) },
  { ad: 'Kedi annesi mühür', ornek: ['Mia'], make: () => muhur(C.turuncu, '{AD} NİN', 'ANNESİ', 'MİYAV KULÜBÜ', 'oswald', 'paw-prints') },
  { ad: 'İki dost', ornek: ['Duman', 'Tarçın'], make: () => [foto(0, 0.25, 0.4, 0.68, { shape: 'circle', border: C.gri }), foto(1, 0.75, 0.4, 0.68, { shape: 'circle', border: C.turuncu }), e('red-heart', 0.5, 0.4, 0.18), t('{ad} & {es}', 'baloo-2', 0.5, 0.87, 0.18, C.siyah, { bold: true })] },
  { ad: 'Aranıyor', ornek: ['Şanslı'], make: () => [t('ARANIYOR', 'sancreek', 0.5, 0.13, 0.17, C.kahve), foto(0, 0.5, 0.52, 0.54, { shape: 'rounded', border: C.kahve }), t('{AD} · suç: tatlılık', 'special-elite', 0.5, 0.91, 0.11, C.siyah), e('paw-prints', 0.14, 0.5, 0.3, -15), e('paw-prints', 0.86, 0.5, 0.3, 15)] },
]);

export const gezi: Template[] = group('Gezi ve doğa', 'gz', [
  { ad: 'Gezgin', make: () => yanCizim('world-map', [['sırada', cav(C.siyah), 0.17], ['NERESİ?', { font: 'bebas-neue', color: C.turkuaz }, 0.32], ['valiz hazır', pac(C.turuncu), 0.17]]) },
  { ad: 'Pasaport damgası', ornek: ['Roma'], make: () => [k('stamp', 0.5, 0.5, 0.8, C.lacivert, 1.6, -6), t('{AD}', 'special-elite', 0.5, 0.44, 0.24, C.beyaz, { r: -6, mw: 0.62 }), t('GİRİŞ ✈ 2027', 'courier-prime', 0.5, 0.68, 0.1, C.beyaz, { bold: true, r: -6 }), e('airplane', 0.88, 0.16, 0.24, 20)] },
  { ad: 'Deniz tatili', make: () => [e('beach-with-umbrella', 0.15, 0.55, 0.46), t('deniz', 'pacifico', 0.62, 0.24, 0.24, C.gok), t('KUM', 'bungee', 0.62, 0.52, 0.2, C.sari), t('güneş', 'pacifico', 0.62, 0.8, 0.22, C.turuncu), e('sun-with-face', 0.91, 0.16, 0.24)] },
  { ad: 'Yaz anısı', ornek: ['Bodrum'], make: () => [foto(0, 0.5, 0.42, 0.74, { shape: 'rounded', crop: 1.7 }), t('{ad} · yaz 2027', 'kaushan-script', 0.5, 0.89, 0.16, C.turkuaz), e('palm-tree', 0.08, 0.7, 0.34), e('sun', 0.92, 0.16, 0.22)] },
  { ad: 'Dağ evi', make: () => cerceve('corners', C.koyu, [['dağlar çağırıyor', dan(C.koyu), 0.2], ['GİTMELİYİM', osw(C.kahve), 0.2]], 'mountain') },
  { ad: 'Uçak bileti', ornek: ['İstanbul', 'Paris'], make: () => [k('ticket', 0.5, 0.5, 0.74, C.gok, 2), k('dashed-line', 0.5, 0.5, 0.05, C.beyaz, 20), t('{AD}', 'oswald', 0.3, 0.34, 0.13, C.beyaz, { bold: true, mw: 0.28 }), e('airplane', 0.5, 0.34, 0.16, 45), t('{ES}', 'oswald', 0.7, 0.34, 0.13, C.beyaz, { bold: true, mw: 0.28 }), t('KOLTUK 1A · BİNİŞ ŞİMDİ', 'courier-prime', 0.5, 0.67, 0.085, C.beyaz, { bold: true, mw: 0.66 })] },
  { ad: 'Sonbahar', make: () => [e('maple-leaf', 0.09, 0.24, 0.3, -20), e('fallen-leaf', 0.91, 0.28, 0.28, 25), e('maple-leaf', 0.88, 0.8, 0.22, 10), e('fallen-leaf', 0.12, 0.78, 0.24, -10), t('sonbahar', 'sacramento', 0.5, 0.36, 0.3, C.kahve), t('keyfi', 'lobster', 0.5, 0.68, 0.24, C.turuncu)] },
  { ad: 'Kış', make: () => [desen('ph', 'snowflake', C.gok, 0.35), k('cloud', 0.5, 0.5, 0.82, C.beyaz, 1.7), t('kış geldi', 'pacifico', 0.5, 0.42, 0.19, C.lacivert, { mw: 0.54 }), e('snowman', 0.5, 0.68, 0.24)] },
  { ad: 'İlkbahar', make: () => [e('cherry-blossom', 0.1, 0.22, 0.28), e('blossom', 0.9, 0.2, 0.24), e('tulip', 0.1, 0.76, 0.34, -10), e('butterfly', 0.9, 0.74, 0.3), t('bahar', 'great-vibes', 0.5, 0.4, 0.38, C.pembe), t('GELDİ', 'josefin-sans', 0.5, 0.72, 0.16, C.yesil, { bold: true })] },
  { ad: 'Yaz', make: () => [k('sunburst', 0.5, 0.5, 1.3, C.limon, 1.5), e('watermelon', 0.14, 0.7, 0.34), e('soft-ice-cream', 0.87, 0.65, 0.4), t('HOŞ GELDİN', 'bungee', 0.5, 0.28, 0.15, C.turuncu), t('yaz', 'pacifico', 0.5, 0.6, 0.38, C.kirmizi)] },
  { ad: 'Orman', make: () => [e('evergreen-tree', 0.1, 0.56, 0.5), e('evergreen-tree', 0.25, 0.68, 0.4), e('deciduous-tree', 0.9, 0.56, 0.5), e('deciduous-tree', 0.75, 0.7, 0.36), t('ağaçları', 'caveat', 0.5, 0.28, 0.17, C.koyu, { bold: true }), t('dinle', 'sacramento', 0.5, 0.52, 0.28, C.yesil)] },
  { ad: 'Güneşin batışı', make: () => [k('half-circle', 0.5, 0.42, 0.5, C.turuncu, 2), k('line', 0.5, 0.7, 0.05, C.mercan, 14), k('line', 0.5, 0.79, 0.04, C.sari, 11), k('line', 0.5, 0.87, 0.03, C.mercan, 9), t('gün batımı', 'kaushan-script', 0.5, 0.13, 0.17, C.bordo)] },
]);

export const HOBI = [...spor, ...hobi, ...evcil, ...gezi];
