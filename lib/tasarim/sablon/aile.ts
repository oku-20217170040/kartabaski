// Anne, baba, aile büyükleri, kardeş, bebek ve çocuk.
import { C, Template, desen, e, foto, group, i, k, t, yaziDesen } from './araclar';
import { afis, balon, cerceve, desenliSoz, fotoOrta, fotoYan, ikiSatir, liste, muhur, odul, tanim, ustCizim, uyari, yanCizim, yayli, yukleniyor, kutular } from './kalip';

const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const cor = (color: string) => ({ font: 'cormorant-garamond', color, bold: true });
const mon = (color: string) => ({ font: 'montserrat', color, bold: true });

export const anne: Template[] = group('Anneler', 'anne', [
  { ad: 'Dünyanın en güzel annesi', make: () => [t('Dünyanın en güzel', 'cormorant-garamond', 0.5, 0.24, 0.13, C.siyah, { bold: true }), t('Annesi', 'parisienne', 0.5, 0.55, 0.34, C.pembe, { mw: 0.6 }), t('seni seviyoruz', 'montserrat', 0.5, 0.85, 0.09, C.gri, { bold: true }), e('bouquet', 0.1, 0.62, 0.36, -10), e('tulip', 0.91, 0.6, 0.32, 12)] },
  { ad: 'Anne tanımı', make: () => tanim('anne', '(isim) evin kalbi', ['1. Her şeyin yerini bilen.', '2. “Üşürsün” diyen.', '3. Karşılıksız seven.'], C.pembe, 'red-heart') },
  { ad: 'Süper anne', make: () => [k('shield', 0.18, 0.5, 0.8, C.kirmizi, 0.88), t('A', 'bangers', 0.18, 0.46, 0.46, C.limon), t('SÜPER', 'bangers', 0.66, 0.33, 0.28, C.kirmizi), t('ANNE', 'bangers', 0.66, 0.66, 0.34, C.lacivert), e('sparkles', 0.92, 0.15, 0.2)] },
  { ad: 'Çiçek bahçesi', make: () => [e('cherry-blossom', 0.08, 0.2, 0.26), e('sunflower', 0.09, 0.78, 0.3), e('tulip', 0.92, 0.22, 0.28), e('hibiscus', 0.91, 0.78, 0.28), e('blossom', 0.3, 0.9, 0.18), e('rose', 0.72, 0.1, 0.18), t('Annem', 'great-vibes', 0.5, 0.46, 0.4, C.bordo, { mw: 0.58 }), t('bahçemin en güzel çiçeği', 'caveat', 0.5, 0.72, 0.12, C.koyu, { bold: true, mw: 0.58 })] },
  { ad: 'Annemin kupası', make: () => uyari('DİKKAT', ['BU KUPA', 'ANNEMİN', 'DOKUNMA'], 'face-with-monocle', C.pembe, C.beyaz) },
  { ad: 'Anne yükleniyor', make: () => yukleniyor('ANNE SABRI', 3, 'lütfen odanı topla', C.kirmizi, 'face-with-steam-from-nose') },
  { ad: 'Annelik görev listesi', make: () => liste('Anne mesaisi', [['Kahvaltı', true], ['Çanta bulma', true], ['Sarılma', true], ['Dinlenme', false]], C.mor, 'woman-superhero') },
  { ad: 'İyi ki annemsin', make: () => ikiSatir('iyi ki', 'ANNEMSİN', dan(C.pembe), { font: 'bebas-neue', color: C.bordo }, ['sparkling-heart', 'cherry-blossom', 'two-hearts']) },
  { ad: 'Anne kalp', make: () => [k('heart', 0.5, 0.5, 0.94, C.toz, 1.15), t('anne', 'pacifico', 0.5, 0.42, 0.28, C.beyaz, { mw: 0.46 }), t('yuvam', 'caveat', 0.5, 0.66, 0.15, C.beyaz, { bold: true }), e('rose', 0.1, 0.6, 0.34, -14), e('rose', 0.9, 0.6, 0.34, 14)] },
  { ad: 'En iyi anne ödülü', make: () => odul('YILIN ANNESİ', 'annem', 'OY BİRLİĞİYLE', C.pembe) },
  { ad: 'Kraliçe anne', make: () => [e('crown', 0.5, 0.18, 0.3), t('Kraliçe', 'berkshire-swash', 0.5, 0.52, 0.3, C.mor), t('evin tek hâkimi', 'caveat', 0.5, 0.81, 0.15, C.siyah, { bold: true }), e('gem-stone', 0.12, 0.54, 0.24), e('gem-stone', 0.88, 0.54, 0.24)] },
  { ad: 'Anne eli', make: () => cerceve('dashed-frame', C.pembe, [['annemin eli', dan(C.pembe), 0.19], ['neye değse', cor(C.siyah), 0.15], ['güzelleşir', dan(C.bordo), 0.2]], 'sparkles') },
  { ad: 'Anne mutfağı', ornek: ['Fatma'], make: () => [e('cooking', 0.15, 0.55, 0.45), t('{ad}’nın', 'caveat', 0.64, 0.22, 0.17, C.siyah, { bold: true, mw: 0.56 }), t('MUTFAĞI', 'oswald', 0.64, 0.46, 0.22, C.turuncu, { bold: true, mw: 0.56 }), t('en lezzetli yer', 'pacifico', 0.64, 0.74, 0.14, C.kahve, { mw: 0.56 }), e('shallow-pan-of-food', 0.9, 0.13, 0.2)] },
  { ad: 'Günün annesi', make: () => desenliSoz('flower', C.seker, 'Canım Anne', { font: 'sacramento', color: C.bordo }, 'her gün senin günün') },
  { ad: 'Anneciğim', make: (n) => [...kutular('ANNE', [C.pembe, C.mor, C.turuncu, C.turkuaz], 0.42, 0.42), t(`seni seven ${n.ad}`, 'caveat', 0.5, 0.82, 0.16, C.siyah, { bold: true }), e('red-heart', 0.92, 0.84, 0.18)], ornek: ['Elif'] },
  { ad: 'Kedi annesi', make: () => yanCizim('cat-face', [['dünyanın', cav(C.siyah), 0.15], ['en iyi', pac(C.turuncu), 0.2], ['kedi annesi', pac(C.mor), 0.18]]) },
  { ad: 'Anne adayı', make: () => ustCizim('pregnant-woman', 'Anne oluyorum', dan(C.mor), 'sayılı günler kaldı', cav(C.siyah)) },
  { ad: 'Fotoğraflı anne', make: () => fotoYan('heart', C.pembe, [['canım', dan(C.pembe), 0.17], ['Annem', dan(C.bordo), 0.27], ['seni seviyorum', mon(C.siyah), 0.085]], 'tulip') },
  { ad: 'Annemle ben', make: () => [foto(0, 0.27, 0.45, 0.72, { shape: 'circle', border: C.toz }), foto(1, 0.73, 0.45, 0.72, { shape: 'circle', border: C.toz }), t('dün ve bugün, hep birlikte', 'sacramento', 0.5, 0.9, 0.15, C.bordo), e('red-heart', 0.5, 0.3, 0.16)] },
]);

export const baba: Template[] = group('Babalar', 'baba', [
  { ad: 'Süper baba', make: () => [t('SÜPER', 'anton', 0.5, 0.32, 0.26, C.lacivert), t('BABA', 'anton', 0.5, 0.7, 0.34, C.kirmizi), i('star', 0.1, 0.5, 0.24, C.sari), i('star', 0.9, 0.5, 0.24, C.sari)] },
  { ad: 'Baba tanımı', make: () => tanim('baba', '(isim) evin ustası', ['1. Her şeyi tamir eden.', '2. “Kapıyı kapat” diyen.', '3. Arkandaki dağ.'], C.lacivert, 'hammer-and-wrench') },
  { ad: 'Bıyıklı klasik', make: () => [e('man-beard', 0.15, 0.5, 0.45), t('The', 'sacramento', 0.62, 0.2, 0.17, C.gri), t('BABA', 'abril-fatface', 0.62, 0.5, 0.36, C.siyah), t('orijinal ve tek', 'courier-prime', 0.62, 0.8, 0.09, C.kahve, { bold: true })] },
  { ad: 'Kral baba', make: () => muhur(C.lacivert, 'EVİN KRALI', 'BABAM', 'TARTIŞMASIZ', 'oswald', 'crown') },
  { ad: 'Tamirci baba', make: () => [e('toolbox', 0.15, 0.52, 0.46), t('BABA USTA', 'black-ops-one', 0.64, 0.3, 0.17, C.turuncu, { mw: 0.58 }), t('bozulan her şey', 'caveat', 0.64, 0.56, 0.15, C.siyah, { bold: true }), t('bantla çözülür', 'caveat', 0.64, 0.76, 0.15, C.siyah, { bold: true }), e('wrench', 0.92, 0.14, 0.2, 20)] },
  { ad: 'Mangal ustası', make: () => [e('fire', 0.13, 0.55, 0.4), e('fire', 0.87, 0.55, 0.4), t('MANGAL', 'bebas-neue', 0.5, 0.28, 0.24, C.kirmizi), t('USTASI', 'bebas-neue', 0.5, 0.54, 0.24, C.siyah), t('babam yakar, herkes yer', 'caveat', 0.5, 0.82, 0.13, C.kahve, { bold: true, mw: 0.56 })] },
  { ad: 'Balıkçı baba', make: () => yanCizim('fishing-pole', [['babam', cav(C.gok), 0.17], ['BALIKTA', { font: 'alfa-slab-one', color: C.lacivert }, 0.22], ['rahatsız etmeyin', cav(C.siyah), 0.14]]) },
  { ad: 'Baba bankası', make: () => [e('money-with-wings', 0.15, 0.4, 0.42), t('BABA BANK', 'bungee', 0.62, 0.28, 0.17, C.yesil, { mw: 0.58 }), t('7/24 açık', 'oswald', 0.62, 0.54, 0.18, C.siyah, { bold: true }), t('geri ödeme beklenmez', 'caveat', 0.62, 0.78, 0.13, C.gri, { bold: true }), e('coin', 0.18, 0.82, 0.22)] },
  { ad: 'En iyi baba', make: () => odul('DÜNYANIN EN İYİ', 'babası', 'ŞAHİDİZ', C.mavi) },
  { ad: 'Baba pili', make: () => yukleniyor('BABA ENERJİSİ', 12, 'koltukta şarj oluyor', C.yesil, 'sleeping-face', 'bungee') },
  { ad: 'Sakin güç', make: () => cerceve('frame', C.lacivert, [['SESSİZ AMA', { font: 'josefin-sans', color: C.gri, bold: true }, 0.11], ['GÜÇLÜ', { font: 'anton', color: C.lacivert }, 0.34], ['canım babam', dan(C.bordo), 0.17]], 'mountain') },
  { ad: 'Baba oldum', ornek: ['Kerem'], make: () => ikiSatir('artık', 'BABAYIM', cav(C.gok), { font: 'luckiest-guy', color: C.lacivert }, ['baby-bottle', 'baby', 'party-popper']) },
  { ad: 'Taraftar baba', make: () => [e('soccer-ball', 0.15, 0.5, 0.4), e('soccer-ball', 0.85, 0.5, 0.4), t('MAÇ VAR', 'bangers', 0.5, 0.34, 0.24, C.yesil), t('babam meşgul', 'caveat-brush', 0.5, 0.67, 0.15, C.siyah, { mw: 0.48 })] },
  { ad: 'Yol arkadaşı', make: () => yayli('ilk şoförüm', 'automobile', 'canım babam', cav(C.lacivert), dan(C.kirmizi)) },
  { ad: 'Dağ gibi', make: () => [e('snow-capped-mountain', 0.5, 0.35, 0.58), t('Dağ gibi babam', 'kaushan-script', 0.5, 0.82, 0.2, C.koyu)] },
  { ad: 'Babamın kupası', make: () => uyari('DİKKAT', ['BABANIN', 'KUPASI', 'ELLEME'], 'face-with-raised-eyebrow') },
  { ad: 'Harfli baba', make: (n) => [...kutular('BABA', [C.lacivert, C.turkuaz, C.turuncu, C.koyu], 0.42, 0.42, 'alfa-slab-one'), t(`${n.ad} seni seviyor`, 'caveat', 0.5, 0.82, 0.16, C.siyah, { bold: true })], ornek: ['Ada'] },
  { ad: 'Fotoğraflı kahraman', make: () => fotoYan('rounded', C.lacivert, [['ilk', cav(C.gri), 0.15], ['KAHRAMANIM', { font: 'anton', color: C.lacivert }, 0.17], ['babam', dan(C.kirmizi), 0.2]], 'sports-medal', true) },
  { ad: 'Baba çocuk', make: () => [foto(0, 0.5, 0.4, 0.72, { shape: 'hexagon', crop: 0.9, border: C.lacivert }), t('takım biziz', 'caveat-brush', 0.5, 0.88, 0.18, C.lacivert), e('handshake', 0.13, 0.42, 0.34), e('trophy', 0.87, 0.42, 0.34)] },
]);

export const buyukler: Template[] = group('Aile', 'aile', [
  { ad: 'Bizim aile', make: () => [foto(0, 0.5, 0.4, 0.76, { shape: 'rounded', crop: 1.6 }), t('Bizim aile', 'caveat', 0.5, 0.89, 0.18, C.koyu, { bold: true })] },
  { ad: 'Aile ağacı', ornek: ['Demir'], make: () => [e('deciduous-tree', 0.5, 0.4, 0.74), t('{AD}', 'cinzel', 0.5, 0.88, 0.15, C.koyu, { bold: true }), t('kök', 'caveat', 0.15, 0.35, 0.19, C.kahve, { bold: true, r: -10 }), t('dal', 'caveat', 0.85, 0.3, 0.19, C.yesil, { bold: true, r: 10 }), t('sevgi', 'pacifico', 0.14, 0.65, 0.15, C.pembe, { r: 8 }), t('yuva', 'pacifico', 0.86, 0.65, 0.15, C.turuncu, { r: -8 })] },
  { ad: 'Aile kuralları', make: () => liste('Evimizin kuralı', [['Birlikte yemek', true], ['Çok gülmek', true], ['Sarılmak', true], ['Küs yatmak', false]], C.koyu, 'house-with-garden') },
  { ad: 'Anneanne', ornek: ['Nermin'], make: () => yanCizim('old-woman', [['canım', cav(C.mor), 0.17], ['Anneannem', dan(C.mor), 0.24], ['{ad}', mon(C.siyah), 0.11]]) },
  { ad: 'Babaanne', make: () => ustCizim('teapot', 'Babaannem', { font: 'berkshire-swash', color: C.bordo }, 'çayı hep demli', cav(C.kahve)) },
  { ad: 'Dede', make: () => yanCizim('old-man', [['en havalı', cav(C.lacivert), 0.17], ['DEDE', { font: 'alfa-slab-one', color: C.lacivert }, 0.32], ['masal ustası', pac(C.turuncu), 0.15]], true) },
  { ad: 'Torun sevgisi', make: () => balon(C.mor, 'Torun tatlıdan tatlı!', 'dede ve nine', pac(C.siyah), 'smiling-face-with-hearts') },
  { ad: 'Nine mutfağı', make: () => muhur(C.bordo, 'NİNEMİN ELİNDEN', 'LEZZET', 'SEVGİ KATILMIŞTIR', 'playfair-display', 'bread') },
  { ad: 'Abla', ornek: ['İpek'], make: () => ikiSatir('dünyanın en iyi', 'ABLASI', cav(C.pembe), { font: 'shrikhand', color: C.mor }, ['ribbon', 'sparkles', 'two-hearts']) },
  { ad: 'Abi', make: () => ikiSatir('adamın dibi', 'ABİM', cav(C.lacivert), { font: 'black-ops-one', color: C.lacivert }, ['oncoming-fist', 'smiling-face-with-sunglasses']) },
  { ad: 'Kardeşim', make: () => yayli('canımın yarısı', 'people-hugging', 'kardeşim', dan(C.turkuaz), dan(C.turkuaz)) },
  { ad: 'Küçük kardeş', make: () => uyari('DİKKAT', ['EVİN', 'KÜÇÜĞÜ', 'ŞIMARIK'], 'face-with-tongue', C.limon) },
  { ad: 'Kardeş kavgası', make: () => afis(['kumanda benim', cav(C.siyah), 0.18], ['KARDEŞİM', { font: 'bungee', color: C.turuncu }, 0.22], ['yine de severim', pac(C.mor), 0.15], [['video-game', 0.1, 0.5, 0.28], ['red-heart', 0.9, 0.5, 0.24]]) },
  { ad: 'Teyze', make: () => yanCizim('tropical-drink', [['anne yarısı', cav(C.turuncu), 0.17], ['Teyzem', pac(C.pembe), 0.26], ['suç ortağım', cav(C.siyah), 0.14]]) },
  { ad: 'Hala', make: () => ustCizim('crown', 'Havalı Hala', { font: 'righteous', color: C.mor }, 'yeğenlerin gözdesi', cav(C.siyah)) },
  { ad: 'Dayı', make: () => muhur(C.turuncu, 'EN SEVİLEN', 'DAYI', 'HARÇLIK VERİR', 'alfa-slab-one', 'money-bag') },
  { ad: 'Amca', make: () => yanCizim('man-superhero', [['yeğenimin', cav(C.siyah), 0.15], ['SÜPER', { font: 'bangers', color: C.kirmizi }, 0.24], ['AMCASI', { font: 'bangers', color: C.lacivert }, 0.24]], true) },
  { ad: 'Yeğen', ornek: ['Duru'], make: () => ikiSatir('teyzesinin kuzusu', '{AD}', cav(C.pembe), { font: 'baloo-2', color: C.mor, bold: true }, ['ewe', 'sparkling-heart', 'balloon']) },
  { ad: 'Aile desenli', ornek: ['Aksoy'], make: () => [yaziDesen('{ad}', 'caveat', C.koyu, 0.2), k('rounded', 0.5, 0.5, 0.56, C.koyu, 2.3), t('{AD} AİLESİ', 'oswald', 0.5, 0.43, 0.17, C.beyaz, { bold: true, mw: 0.72 }), t('birlikte güzeliz', 'sacramento', 0.5, 0.65, 0.15, C.limon)] },
  { ad: 'Üç nesil', make: () => [foto(0, 0.18, 0.42, 0.47, { shape: 'circle', border: C.kahve }), foto(1, 0.5, 0.42, 0.47, { shape: 'circle', border: C.kahve }), foto(2, 0.82, 0.42, 0.47, { shape: 'circle', border: C.kahve }), t('üç nesil, tek yürek', 'dancing-script', 0.5, 0.87, 0.17, C.kahve, { bold: true })] },
  { ad: 'Aile fotoğraf duvarı', ornek: ['Şahin'], make: () => [foto(0, 0.17, 0.3, 0.48, { r: -4 }), foto(1, 0.5, 0.3, 0.52), foto(2, 0.83, 0.3, 0.48, { r: 4 }), k('banner', 0.5, 0.78, 0.26, C.bordo, 4.4), t('{AD} AİLESİ', 'oswald', 0.5, 0.765, 0.15, C.beyaz, { bold: true, mw: 0.6 })] },
]);

export const bebek: Template[] = group('Bebek', 'bbk', [
  { ad: 'Hoş geldin bebek', ornek: ['Defne'], make: () => [foto(0, 0.26, 0.5, 0.76, { shape: 'rounded' }), t('Hoş geldin', 'kalam', 0.76, 0.26, 0.13, C.gok, { bold: true }), t('{ad}', 'pacifico', 0.76, 0.54, 0.2, C.pembe), t('3 kg 200 g · 50 cm', 'montserrat', 0.76, 0.82, 0.075, C.siyah, { bold: true }), e('baby-bottle', 0.93, 0.12, 0.18, 18)] },
  { ad: 'Doğum karnesi', ornek: ['Alya'], make: () => [t('{AD}', 'baloo-2', 0.5, 0.18, 0.24, C.mor, { bold: true }), k('pill', 0.18, 0.55, 0.32, C.seker, 1.4), k('pill', 0.5, 0.55, 0.32, C.buz, 1.4), k('pill', 0.82, 0.55, 0.32, C.nane, 1.4), t('3.250 g', 'baloo-2', 0.18, 0.55, 0.11, C.siyah, { bold: true }), t('51 cm', 'baloo-2', 0.5, 0.55, 0.11, C.siyah, { bold: true }), t('14.05', 'baloo-2', 0.82, 0.55, 0.11, C.siyah, { bold: true }), t('dünyaya hoş geldin', 'caveat', 0.5, 0.85, 0.15, C.koyu, { bold: true }), e('baby', 0.08, 0.18, 0.22)] },
  { ad: 'Leylek haberi', ornek: ['Kuzey'], make: () => ustCizim('baby-chick', '{ad} geldi!', pac(C.turuncu), 'ailemiz büyüdü', cav(C.siyah)) },
  { ad: 'Kız bebek', ornek: ['Mina'], make: () => [desen('ph', 'heart', C.seker, 0.5), k('cloud', 0.5, 0.5, 0.86, C.beyaz, 1.6), t('bir kızımız oldu', 'caveat', 0.5, 0.38, 0.13, C.siyah, { bold: true }), t('{ad}', 'dancing-script', 0.5, 0.62, 0.28, C.pembe, { bold: true, mw: 0.56 }), e('ribbon', 0.82, 0.2, 0.24, 16)] },
  { ad: 'Erkek bebek', ornek: ['Çınar'], make: () => [desen('ph', 'star', C.buz, 0.6), k('cloud', 0.5, 0.5, 0.86, C.beyaz, 1.6), t('bir oğlumuz oldu', 'caveat', 0.5, 0.38, 0.13, C.siyah, { bold: true }), t('{ad}', 'baloo-2', 0.5, 0.62, 0.26, C.mavi, { bold: true, mw: 0.56 }), e('teddy-bear', 0.84, 0.76, 0.3)] },
  { ad: 'Minik mucize', make: () => yanCizim('hatching-chick', [['minik', cav(C.turuncu), 0.18], ['mucizemiz', dan(C.mor), 0.24], ['yolda', cav(C.siyah), 0.16]]) },
  { ad: 'Ayıcıklı', ornek: ['Güneş'], make: () => [e('teddy-bear', 0.15, 0.55, 0.5), e('balloon', 0.3, 0.22, 0.3, -12), t('{ad}', 'itim', 0.66, 0.42, 0.3, C.kahve, { mw: 0.52 }), t('tatlı rüyalar', 'sacramento', 0.66, 0.72, 0.17, C.gok), e('crescent-moon', 0.92, 0.16, 0.22)] },
  { ad: 'Gökkuşağı bebeği', ornek: ['Umut'], make: () => yayli('{ad}', 'rainbow', 'yağmurdan sonra gelen', { font: 'baloo-2', color: C.mor, bold: true }, cav(C.turkuaz)) },
  { ad: 'Diş buğdayı', ornek: ['Arya'], make: () => [e('tooth', 0.16, 0.5, 0.4, -10), t('{ad}', 'pacifico', 0.62, 0.26, 0.2, C.turkuaz, { mw: 0.52 }), t('İLK DİŞİM', 'bungee', 0.62, 0.55, 0.17, C.turuncu, { mw: 0.54 }), t('diş buğdayı hatırası', 'caveat', 0.62, 0.81, 0.12, C.siyah, { bold: true }), e('sparkles', 0.91, 0.16, 0.2)] },
  { ad: 'Mevlit hatırası', ornek: ['Ahmet'], make: () => cerceve('double-frame', C.koyu, [['mevlit hatırası', cor(C.koyu), 0.14], ['{ad}', { font: 'great-vibes', color: C.altin }, 0.3], ['Hoş geldin bebeğim', cor(C.siyah), 0.09]], 'crescent-moon') },
  { ad: 'Cinsiyet partisi', make: () => [k('heart', 0.17, 0.46, 0.46, C.toz), k('heart', 0.83, 0.46, 0.46, C.gok), t('?', 'luckiest-guy', 0.17, 0.45, 0.24, C.beyaz), t('?', 'luckiest-guy', 0.83, 0.45, 0.24, C.beyaz), t('kız mı\noğlan mı', 'caveat-brush', 0.5, 0.45, 0.16, C.siyah, { mw: 0.3 }), t('sürpriz yakında', 'montserrat', 0.5, 0.88, 0.1, C.mor, { bold: true })] },
  { ad: 'Aylık fotoğraf', ornek: ['Elis'], make: () => [foto(0, 0.3, 0.5, 0.82, { shape: 'circle', border: C.lila }), t('1', 'modak', 0.66, 0.46, 0.5, C.mor), t('aylık', 'caveat', 0.86, 0.46, 0.2, C.siyah, { bold: true }), t('{ad}', 'pacifico', 0.74, 0.84, 0.16, C.pembe)] },
  { ad: 'Kardeş geliyor', make: () => ikiSatir('abla oluyorum', 'SIR DEĞİL!', cav(C.pembe), { font: 'bungee', color: C.turuncu }, ['baby', 'party-popper', 'balloon']) },
  { ad: 'Fil dostu', ornek: ['Mavi'], make: () => yanCizim('elephant', [['{ad}', { font: 'grandstander', color: C.gok, bold: true }, 0.3], ['küçük dev', cav(C.siyah), 0.16]], true) },
  { ad: 'Süt saati', make: () => yukleniyor('SÜT DEPOSU', 5, 'acil biberon gerekiyor', C.gok, 'baby-bottle', 'bungee') },
  { ad: 'Üç aylık anılar', ornek: ['Nil'], make: () => [foto(0, 0.18, 0.38, 0.47, { shape: 'rounded' }), foto(1, 0.5, 0.38, 0.47, { shape: 'rounded' }), foto(2, 0.82, 0.38, 0.47, { shape: 'rounded' }), t('{ad} büyüyor', 'pacifico', 0.5, 0.82, 0.18, C.mor), e('hatching-chick', 0.08, 0.84, 0.2)] },
]);

export const cocuk: Template[] = group('Çocuk', 'ccuk', [
  { ad: 'Dinozor kâşifi', ornek: ['Aren'], make: () => [e('sauropod', 0.16, 0.54, 0.53), e('t-rex', 0.86, 0.6, 0.4), t('{ad}', 'luckiest-guy', 0.5, 0.36, 0.24, C.yesil, { mw: 0.4 }), t('dino kâşifi', 'patrick-hand', 0.5, 0.66, 0.15, C.kahve), e('palm-tree', 0.92, 0.18, 0.26)] },
  { ad: 'Unicorn rüyası', ornek: ['Masal'], make: () => [e('rainbow', 0.16, 0.34, 0.4), e('unicorn', 0.84, 0.55, 0.51), t('{ad}', 'pacifico', 0.5, 0.52, 0.26, C.mor, { mw: 0.44, fx: 'shadow', fxColor: C.seker }), t('sihirli kupam', 'caveat', 0.5, 0.82, 0.14, C.pembe, { bold: true }), e('sparkles', 0.5, 0.17, 0.22)] },
  { ad: 'Astronot', ornek: ['Mars'], make: () => [k('circle', 0.21, 0.5, 0.58, C.lacivert), e('astronaut', 0.21, 0.52, 0.34), t('ASTRONOT', 'audiowide', 0.69, 0.3, 0.14, C.turuncu, { mw: 0.52 }), t('{AD}', 'audiowide', 0.69, 0.56, 0.22, C.lacivert, { mw: 0.52 }), e('rocket', 0.9, 0.82, 0.24), i('star-four', 0.13, 0.32, 0.08, C.limon)] },
  { ad: 'Prens', ornek: ['Alp'], make: () => ustCizim('crown', 'Prens {ad}', { font: 'berkshire-swash', color: C.mavi }, 'krallığın sahibi', cav(C.altin)) },
  { ad: 'İtfaiyeci', ornek: ['Toprak'], make: () => yanCizim('fire-engine', [['itfaiyeci', cav(C.siyah), 0.16], ['{AD}', { font: 'bangers', color: C.kirmizi }, 0.28], ['göreve hazır', cav(C.turuncu), 0.15]]) },
  { ad: 'Hayvanat bahçesi', ornek: ['Ada'], make: () => [e('lion', 0.09, 0.26, 0.3), e('giraffe', 0.91, 0.3, 0.34), e('monkey-face', 0.09, 0.76, 0.26), e('panda', 0.91, 0.78, 0.26), t('{ad}', 'grandstander', 0.5, 0.42, 0.28, C.turuncu, { bold: true, mw: 0.58 }), t('orman dostları', 'patrick-hand', 0.5, 0.72, 0.14, C.koyu)] },
  { ad: 'Deniz altı', ornek: ['Derin'], make: () => [desen('kt', 'wave', C.buz, 0.6, 0.18), e('spouting-whale', 0.14, 0.45, 0.38), e('tropical-fish', 0.87, 0.3, 0.28), e('octopus', 0.86, 0.72, 0.32), t('{ad}', 'rubik-bubbles', 0.5, 0.5, 0.28, C.mavi, { mw: 0.46 })] },
  { ad: 'Futbolcu', ornek: ['Arda'], make: () => muhur(C.yesil, 'GELECEĞİN YILDIZI', '{AD}', '10 NUMARA', 'oswald', 'soccer-ball') },
  { ad: 'Balerin', ornek: ['Lara'], make: () => yanCizim('woman-dancing', [['{ad}', { font: 'great-vibes', color: C.pembe }, 0.34], ['küçük dansçı', cav(C.mor), 0.16]], true) },
  { ad: 'Kodlayan çocuk', ornek: ['Bilge'], make: () => [k('rounded', 0.5, 0.5, 0.92, C.siyah, 1.55), t('> merhaba dünya', 'fira-code', 0.5, 0.24, 0.1, C.cimen, { mw: 0.72 }), t('> ben {ad}', 'fira-code', 0.5, 0.48, 0.15, C.beyaz, { bold: true, mw: 0.72 }), t('> robot yapıyorum', 'fira-code', 0.5, 0.74, 0.09, C.limon, { mw: 0.72 }), e('robot', 0.87, 0.14, 0.22)] },
  { ad: 'Harf kutusu isim', ornek: ['Deniz'], make: (n) => [...kutular(n.ad, [C.kirmizi, C.turuncu, C.sari, C.yesil, C.mavi, C.mor], 0.4, 0.4), t('benim kupam', 'patrick-hand', 0.5, 0.76, 0.17, C.siyah), e('crayon', 0.12, 0.82, 0.24, -20), e('glowing-star', 0.88, 0.82, 0.22)] },
  { ad: 'Süt canavarı', make: () => ustCizim('glass-of-milk', 'Süt canavarı', { font: 'luckiest-guy', color: C.gok }, 'bir bardak daha!', cav(C.siyah)) },
  { ad: 'Kahraman kız', ornek: ['Ela'], make: () => yanCizim('woman-superhero', [['süper kız', cav(C.pembe), 0.18], ['{AD}', { font: 'bangers', color: C.mor }, 0.3], ['her şeyi yapar', cav(C.siyah), 0.14]]) },
  { ad: 'Korsan', ornek: ['Reis'], make: () => [e('pirate-flag', 0.15, 0.46, 0.43), e('desert-island', 0.86, 0.66, 0.42), t('KAPTAN', 'alfa-slab-one', 0.5, 0.3, 0.19, C.siyah, { mw: 0.44 }), t('{AD}', 'alfa-slab-one', 0.5, 0.58, 0.24, C.kirmizi, { mw: 0.44 }), e('anchor', 0.5, 0.85, 0.18)] },
  { ad: 'Ressam', ornek: ['Nisa'], make: () => yanCizim('artist-palette', [['{ad}', { font: 'caveat-brush', color: C.turuncu }, 0.3], ['renklerin ustası', cav(C.mor), 0.15]]) },
  { ad: 'Uyku vakti değil', make: () => balon(C.mor, 'Beş dakika daha!', 'evin minik avukatı', { font: 'gloria-hallelujah', color: C.siyah }, 'sleeping-face') },
  { ad: 'Yarış pisti', ornek: ['Hız'], make: () => [e('racing-car', 0.18, 0.62, 0.45), e('chequered-flag', 0.86, 0.34, 0.37), t('{AD}', 'bungee', 0.5, 0.26, 0.24, C.kirmizi, { mw: 0.5 }), t('turbo mod açık', 'audiowide', 0.62, 0.8, 0.1, C.lacivert, { mw: 0.5 })] },
  { ad: 'Fotoğraflı minik', ornek: ['Yaman'], make: () => fotoOrta('star', C.sari, '{ad} parlıyor', pac(C.turuncu), ['glowing-star', 'sparkles']) },
]);

export const AILE = [...anne, ...baba, ...buyukler, ...bebek, ...cocuk];
