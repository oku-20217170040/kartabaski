// Dini şablonlar: hat yazıları (Arapça), bilinen ayet mealleri, sahih hadisler, elif ve vav, mübarek günler.
// Mealler Diyanet mealine yakın, kısa tutuldu; kaynak her kartta yazılı. Uydurma olduğu bilinen sözler yoktur.
import type { Layer } from '../model';
import { C, Template, desen, e, foto, group, k, t } from './araclar';
import { liste as yapilacak, satirla, uyari, yukleniyor } from './kalip';
import { barlar, kutu, sohbet } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const ZUMRUT = '#0E6B4F';
const GECE = '#13254A';
const ALTIN = '#B8892B';
const FIRUZE = '#1C8C93';
const KIZIL = '#8E1B2B';

/** Arapça yazı tipleri: nesih (Amiri, Noto Naskh), kûfî (Reem Kufi, Kufam), süslü (El Messiri, Lalezar). */
type Hat = 'amiri' | 'noto-naskh-arabic' | 'reem-kufi' | 'el-messiri' | 'lalezar' | 'katibeh' | 'mirza' | 'kufam';

const ar = (text: string, font: Hat, x: number, y: number, s: number, color: string, mw = 0.86): Layer => t(text, font, x, y, s, color, { mw });
const serif = (text: string, x: number, y: number, s: number, color: string, mw = 0.86): Layer => t(text, 'cormorant-garamond', x, y, s, color, { bold: true, mw });
const kaynak = (text: string, y: number, color: string): Layer => t(text, 'marcellus', 0.5, y, 0.06, color, { mw: 0.6 });
/** Köşelerde küçük sekiz köşeli yıldızlar. */
const koseler = (color: string, s = 0.12): Layer[] => [[0.06, 0.12], [0.94, 0.12], [0.06, 0.88], [0.94, 0.88]].map(([x, y]) => k('octagram', x, y, s, color));

/** Büyük hat, altında okunuşu ya da meali, en altta kaynak. */
function hat(arapca: string, font: Hat, renk: string, okunus: string, meal?: string, kay?: string, susRenk = ALTIN): Layer[] {
  return [
    ...koseler(susRenk),
    ar(arapca, font, 0.5, meal ? 0.34 : 0.4, meal ? 0.32 : 0.4, renk, 0.8),
    t(okunus, 'marcellus', 0.5, meal ? 0.6 : 0.78, 0.085, renk, { mw: 0.8 }),
    ...(meal ? [serif(satirla(meal, 30), 0.5, 0.76, 0.075, C.siyah, 0.8)] : []),
    ...(kay ? [kaynak(kay, 0.93, C.gri)] : []),
  ];
}

/** Mihrap kemeri içinde beyaz hat; yanlarda okunuş. */
function kemer(arapca: string, font: Hat, renk: string, sol: string, sag: string, sus = 'diya-lamp'): Layer[] {
  return [
    kutu('arch', 0.5, 0.53, 0.42, 0.9, renk),
    kutu('arch', 0.5, 0.555, 0.36, 0.8, C.beyaz),
    kutu('arch', 0.5, 0.57, 0.32, 0.74, renk),
    ar(arapca, font, 0.5, 0.6, 0.22, C.beyaz, 0.28),
    t(satirla(sol, 12), 'marcellus', 0.15, 0.5, 0.085, renk, { mw: 0.24 }),
    t(satirla(sag, 12), 'marcellus', 0.85, 0.5, 0.085, renk, { mw: 0.24 }),
    e(sus, 0.5, 0.1, 0.13),
  ];
}

/** Sekiz köşeli yıldız üstünde yuvarlak madalyon. */
function madalyon(arapca: string, font: Hat, renk: string, alt: string, ust?: string): Layer[] {
  const y = ust ? 0.41 : 0.45;
  const z = ust ? 0.88 : 1;
  return [
    kutu('octagram', 0.5, y, 0.56 * z, 0.84 * z, ALTIN),
    kutu('circle', 0.5, y, 0.42 * z, 0.63 * z, renk),
    kutu('dotted-ring', 0.5, y, 0.38 * z, 0.57 * z, C.beyaz),
    ar(arapca, font, 0.5, y, 0.2 * z, C.beyaz, 0.3 * z),
    t(alt, 'cinzel', 0.5, ust ? 0.84 : 0.94, 0.08, renk, { bold: true, mw: 0.86 }),
    ...(ust ? [t(ust, 'marcellus', 0.5, 0.95, 0.055, C.gri, { mw: 0.8 })] : []),
  ];
}

/** Desen zemin üstünde bant içinde hat. */
function desenliHat(arapca: string, font: Hat, zemin: string, bant: string, okunus: string): Layer[] {
  return [
    desen('kt', 'octagram', zemin, 0.18, 0.16),
    kutu('rounded', 0.5, 0.5, 0.8, 0.62, bant),
    kutu('frame', 0.5, 0.5, 0.76, 0.56, ALTIN),
    ar(arapca, font, 0.5, 0.45, 0.26, C.beyaz, 0.7),
    t(okunus, 'marcellus', 0.5, 0.7, 0.07, C.limon, { mw: 0.66 }),
  ];
}

/** Hadis ya da meal kartı: tırnak içinde söz, altında kaynak. */
function soz(text: string, kay: string, renk: string, sus: string, genislik = 22): Layer[] {
  const lines = satirla(text, genislik);
  const n = lines.split('\n').length;
  return [
    t('“', 'playfair-display', 0.12, 0.2, 0.36, renk, { bold: true }),
    serif(lines, 0.5, 0.47, n > 2 ? 0.105 : 0.13, C.siyah, 0.76),
    k('line', 0.5, 0.8, 0.02, renk, 12),
    kaynak(kay, 0.88, renk),
    e(sus, 0.88, 0.2, 0.16),
  ];
}

/** Okunuş büyük Latin harfle, yanında küçük hat. */
function okunusBuyuk(okunus: string, arapca: string, font: Hat, renk: string, alt: string, sus: string): Layer[] {
  return [
    k('band', 0.5, 0.5, 0.62, renk, 2.6),
    t(okunus, 'cinzel', 0.5, 0.38, 0.13, C.beyaz, { bold: true, mw: 0.56 }),
    ar(arapca, font, 0.5, 0.6, 0.14, C.limon, 0.5),
    t(alt, 'marcellus', 0.5, 0.9, 0.07, renk, { mw: 0.86 }),
    e(sus, 0.1, 0.5, 0.18),
    e(sus, 0.9, 0.5, 0.18),
  ];
}

const liste: Item[] = [
  // Hat yazıları
  { ad: 'Besmele', etiket: 'besmele bismillah hat arapça', make: () => hat('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ', 'amiri', GECE, 'Bismillâhirrahmânirrahîm') },
  { ad: 'Besmele kemerde', etiket: 'besmele mihrap', make: () => kemer('بسم الله', 'reem-kufi', ZUMRUT, 'Bismillâh', 'Hayırla başla', 'mosque') },
  { ad: 'Besmele desenli', etiket: 'besmele desen', make: () => desenliHat('بسم الله الرحمن الرحيم', 'el-messiri', ALTIN, GECE, 'Bismillâhirrahmânirrahîm') },
  { ad: 'Maşallah', etiket: 'maşallah nazar hat', make: () => hat('مَا شَاءَ اللّٰهُ', 'amiri', ZUMRUT, 'Mâşâallah') },
  { ad: 'Maşallah bebek', etiket: 'maşallah bebek isim', ornek: ['Yusuf'], make: () => madalyon('ما شاء الله', 'reem-kufi', FIRUZE, 'Maşallah {ad}', 'Allah nazarlardan saklasın') },
  { ad: 'Maşallah kemer', etiket: 'maşallah mihrap', make: () => kemer('ما شاء الله', 'el-messiri', FIRUZE, 'Mâşâallah', 'Tebârekallah', 'star-and-crescent') },
  { ad: 'Elhamdülillah', etiket: 'elhamdülillah şükür hat', make: () => hat('الْحَمْدُ لِلّٰهِ', 'amiri', ALTIN, 'Elhamdülillâh', 'Hamd, âlemlerin Rabbi Allah’adır.', 'Fâtiha, 2', ZUMRUT) },
  { ad: 'Elhamdülillah madalyon', etiket: 'şükür madalyon', make: () => madalyon('الحمد لله', 'reem-kufi', ZUMRUT, 'Elhamdülillâh') },
  { ad: 'Sübhanallah', etiket: 'sübhanallah tesbih hat', make: () => hat('سُبْحَانَ اللّٰهِ', 'amiri', FIRUZE, 'Sübhânallâh') },
  { ad: 'Allahu Ekber', etiket: 'tekbir hat', make: () => madalyon('الله أكبر', 'reem-kufi', GECE, 'Allâhu Ekber') },
  { ad: 'Kelime-i Tevhid', etiket: 'tevhid la ilahe illallah', make: () => desenliHat('لا إله إلا الله', 'amiri', ZUMRUT, ZUMRUT, 'Lâ ilâhe illallâh') },
  { ad: 'İnşallah', etiket: 'inşallah hat', make: () => hat('إِنْ شَاءَ اللّٰهُ', 'amiri', KIZIL, 'İnşâallah') },
  { ad: 'Tevekkeltü', etiket: 'tevekkül hat', make: () => hat('تَوَكَّلْتُ عَلَى اللّٰهِ', 'amiri', GECE, 'Tevekkeltü alallâh', 'Allah’a tevekkül ettim.', 'Hûd, 56') },
  { ad: 'Hasbünallah', etiket: 'hasbunallah tevekkül', make: () => hat('حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ', 'amiri', ZUMRUT, 'Hasbünallâhu ve ni‘me’l-vekîl', 'Allah bize yeter, O ne güzel vekildir.', 'Âl-i İmrân, 173') },
  { ad: 'La tahzen', etiket: 'üzülme allah bizimle', make: () => hat('لَا تَحْزَنْ إِنَّ اللّٰهَ مَعَنَا', 'amiri', FIRUZE, 'Lâ tahzen innallâhe meanâ', 'Üzülme, Allah bizimle beraberdir.', 'Tevbe, 40') },
  { ad: 'Zorlukla kolaylık', etiket: 'inşirah kolaylık sabır', make: () => hat('فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 'amiri', GECE, 'Fe inne meal usri yüsrâ', 'Şüphesiz zorlukla beraber bir kolaylık vardır.', 'İnşirâh, 5') },
  { ad: 'Kalpler huzur bulur', etiket: 'zikir huzur', make: () => hat('أَلَا بِذِكْرِ اللّٰهِ تَطْمَئِنُّ الْقُلُوبُ', 'amiri', ZUMRUT, 'Elâ bi zikrillâhi tatmainnü’l-kulûb', 'Kalpler ancak Allah’ı anmakla huzur bulur.', 'Ra‘d, 28') },
  { ad: 'Rabbi zidni ilma', etiket: 'ilim öğrenci öğretmen', make: () => hat('رَبِّ زِدْنِي عِلْمًا', 'amiri', KIZIL, 'Rabbi zidnî ilmâ', 'Rabbim, ilmimi artır.', 'Tâhâ, 114') },
  { ad: 'Rabbi yessir', etiket: 'dua kolaylık sınav', make: () => hat('رَبِّ يَسِّرْ وَلَا تُعَسِّرْ', 'amiri', FIRUZE, 'Rabbi yessir ve lâ tuassir', 'Rabbim kolaylaştır, zorlaştırma.') },
  { ad: 'Kün feyekün', etiket: 'kün fe yekün', make: () => madalyon('كن فيكون', 'reem-kufi', KIZIL, 'Kün feyekûn', '“Ol” der, o da oluverir. Yâsîn, 82') },
  { ad: 'Hu', etiket: 'hu tasavvuf hat', make: () => [desen('kt', 'octagram', ALTIN, 0.12, 0.2), ar('هو', 'amiri', 0.5, 0.44, 0.6, GECE, 0.5), t('Hû', 'cinzel', 0.5, 0.88, 0.09, ALTIN, { bold: true })] },
  { ad: 'Ya Sabur', etiket: 'sabır', make: () => okunusBuyuk('YÂ SABÛR', 'يا صبور', 'el-messiri', ZUMRUT, 'Sabır, Allah’ın yardımıyladır.', 'prayer-beads') },
  { ad: 'Selam', etiket: 'selam esselamu aleyküm', make: () => okunusBuyuk('SELÂMÜN ALEYKÜM', 'السلام عليكم', 'el-messiri', GECE, 'Selam olsun', 'dove') },
  { ad: 'Ya Rabbi şükür', etiket: 'şükür dua', make: () => okunusBuyuk('YÂ RABBİ ŞÜKÜR', 'يا رب لك الحمد', 'amiri', ALTIN, 'Verdiğin her nimet için', 'folded-hands') },
  { ad: 'Allah kemer', etiket: 'lafzatullah hat', make: () => kemer('الله', 'amiri', GECE, 'Allah', 'Celle Celâlühû', 'star-and-crescent') },
  { ad: 'Muhammed kemer', etiket: 'peygamber hat', make: () => kemer('محمد', 'amiri', ZUMRUT, 'Muhammed', 'Sallallâhu aleyhi ve sellem', 'diya-lamp') },

  // Elif ve vav
  { ad: 'Elif ile vav', etiket: 'elif vav hat tasavvuf', make: () => [
    ar('ا', 'amiri', 0.36, 0.42, 0.76, GECE, 0.2), ar('و', 'amiri', 0.62, 0.5, 0.56, ALTIN, 0.3),
    t('Elif gibi dik dur, vav gibi edeple eğil', 'cormorant-garamond', 0.5, 0.9, 0.08, C.siyah, { bold: true, mw: 0.9 }),
  ] },
  { ad: 'Vav yıldızda', etiket: 'vav edep tevazu', make: () => [
    kutu('octagram', 0.5, 0.45, 0.58, 0.87, ZUMRUT), kutu('circle', 0.5, 0.45, 0.4, 0.6, C.beyaz),
    ar('و', 'amiri', 0.5, 0.42, 0.44, ZUMRUT, 0.3), t('VAV', 'cinzel', 0.5, 0.94, 0.08, ZUMRUT, { bold: true }),
  ] },
  { ad: 'Elif dimdik', etiket: 'elif tevhid', make: () => [
    k('arch', 0.5, 0.55, 0.88, GECE, 0.7), ar('ا', 'amiri', 0.5, 0.56, 0.7, C.beyaz, 0.2),
    t('ELİF', 'cinzel', 0.17, 0.5, 0.1, GECE, { bold: true }), t('tek ve\ndimdik', 'marcellus', 0.86, 0.5, 0.085, GECE, { mw: 0.2 }),
  ] },
  { ad: 'Elif lam mim', etiket: 'hurufu mukattaa elif lam mim', make: () => [
    ...koseler(ALTIN, 0.14), ar('الٓمٓ', 'amiri', 0.5, 0.42, 0.5, GECE, 0.6), t('Elif Lâm Mîm', 'marcellus', 0.5, 0.82, 0.09, ALTIN, { mw: 0.7 }),
  ] },
  { ad: 'İsimli vav', etiket: 'vav isim', ornek: ['Zeynep'], make: () => [
    ar('و', 'amiri', 0.24, 0.48, 0.62, FIRUZE, 0.3), t('{ad}', 'great-vibes', 0.64, 0.44, 0.24, GECE, { mw: 0.56 }), t('edep, tevazu, sevgi', 'marcellus', 0.64, 0.7, 0.07, FIRUZE, { mw: 0.56 }),
  ] },

  // Ayet mealleri
  { ad: 'Sabredenlerle beraber', etiket: 'ayet sabır', make: () => soz('Allah sabredenlerle beraberdir.', 'Bakara, 153', ZUMRUT, 'prayer-beads') },
  { ad: 'Gücünün yettiği', etiket: 'ayet güç yük', make: () => soz('Allah hiç kimseye gücünün yetmeyeceği bir yük yüklemez.', 'Bakara, 286', GECE, 'open-book') },
  { ad: 'Şah damarı', etiket: 'ayet yakın', make: () => soz('Biz ona şah damarından daha yakınız.', 'Kâf, 16', KIZIL, 'red-heart') },
  { ad: 'Rabbin seni terk etmedi', etiket: 'ayet duha teselli', make: () => soz('Rabbin seni terk etmedi.', 'Duhâ, 3', FIRUZE, 'sunrise') },
  { ad: 'Beni anın', etiket: 'ayet zikir', make: () => soz('Beni anın ki ben de sizi anayım.', 'Bakara, 152', ZUMRUT, 'prayer-beads') },
  { ad: 'Ümidinizi kesmeyin', etiket: 'ayet umut rahmet', make: () => soz('Allah’ın rahmetinden ümidinizi kesmeyin.', 'Zümer, 53', ALTIN, 'seedling') },
  { ad: 'Sizinle beraberdir', etiket: 'ayet beraber', make: () => soz('Nerede olursanız olun, O sizinle beraberdir.', 'Hadîd, 4', GECE, 'night-with-stars') },
  { ad: 'Oku', etiket: 'ayet ilk oku ilim', make: () => soz('Oku! Yaratan Rabbinin adıyla.', 'Alak, 1', KIZIL, 'open-book') },
  { ad: 'Dünya ve ahiret duası', etiket: 'rabbena atina dua', make: () => soz('Rabbimiz! Bize dünyada da iyilik ver, ahirette de iyilik ver.', 'Bakara, 201', ZUMRUT, 'folded-hands', 24) },

  // Hadisler
  { ad: 'Ameller niyetlere göre', etiket: 'hadis niyet', make: () => soz('Ameller niyetlere göredir.', 'Hadis · Buhârî', GECE, 'glowing-star') },
  { ad: 'Kolaylaştırınız', etiket: 'hadis kolaylık', make: () => soz('Kolaylaştırınız, zorlaştırmayınız; müjdeleyiniz, nefret ettirmeyiniz.', 'Hadis · Buhârî', FIRUZE, 'dove', 24) },
  { ad: 'Temizlik imanın yarısı', etiket: 'hadis temizlik', make: () => soz('Temizlik imanın yarısıdır.', 'Hadis · Müslim', FIRUZE, 'droplet') },
  { ad: 'Gülümsemek sadakadır', etiket: 'hadis tebessüm', make: () => soz('Kardeşine gülümsemen sadakadır.', 'Hadis · Tirmizî', ALTIN, 'smiling-face-with-smiling-eyes') },
  { ad: 'Güzel söz sadakadır', etiket: 'hadis güzel söz', make: () => soz('Güzel söz sadakadır.', 'Hadis · Buhârî', ZUMRUT, 'speech-balloon') },
  { ad: 'Allah güzeldir', etiket: 'hadis güzellik', make: () => soz('Allah güzeldir, güzelliği sever.', 'Hadis · Müslim', KIZIL, 'rose') },
  { ad: 'Sevdiğiyle beraber', etiket: 'hadis sevgi', make: () => soz('Kişi sevdiği ile beraberdir.', 'Hadis · Buhârî', KIZIL, 'red-heart') },
  { ad: 'Hediyeleşin', etiket: 'hadis hediye', make: () => soz('Hediyeleşin, birbirinizi seversiniz.', 'Hadis · Buhârî, el-Edebü’l-Müfred', FIRUZE, 'wrapped-gift') },
  { ad: 'Kur’an öğrenen ve öğreten', etiket: 'hadis hafız öğretmen', make: () => soz('Sizin en hayırlınız Kur’an’ı öğrenen ve öğretendir.', 'Hadis · Buhârî', ZUMRUT, 'open-book', 24) },
  { ad: 'Merhamet', etiket: 'hadis merhamet', make: () => soz('Merhamet etmeyene merhamet olunmaz.', 'Hadis · Buhârî', GECE, 'dove') },
  { ad: 'Elinden ve dilinden', etiket: 'hadis müslüman', make: () => soz('Müslüman, diğer Müslümanların elinden ve dilinden emin olduğu kişidir.', 'Hadis · Buhârî', ZUMRUT, 'handshake', 24) },
  { ad: 'Cennet annelerin ayağı altında', etiket: 'hadis anne', make: () => soz('Cennet annelerin ayakları altındadır.', 'Hadis · Nesâî', KIZIL, 'bouquet') },
  { ad: 'Hayır söylesin', etiket: 'hadis söz sus', make: () => soz('Allah’a ve ahiret gününe iman eden ya hayır söylesin ya sussun.', 'Hadis · Buhârî', GECE, 'zipper-mouth-face', 24) },

  // Tesbihat
  { ad: 'Tesbihat', etiket: 'tesbih 33 zikir', make: () => [
    e('prayer-beads', 0.15, 0.5, 0.5),
    ...[['Sübhânallâh', 'سبحان الله'], ['Elhamdülillâh', 'الحمد لله'], ['Allâhu Ekber', 'الله أكبر']].flatMap(([tr, a], j) => [
      t(`33 × ${tr}`, 'marcellus', 0.5, 0.24 + j * 0.26, 0.08, GECE, { mw: 0.36 }),
      ar(a, 'amiri', 0.82, 0.24 + j * 0.26, 0.12, ZUMRUT, 0.28),
    ]),
  ] },

  // Mübarek günler
  { ad: 'Hayırlı Cumalar', etiket: 'cuma', make: () => [
    e('mosque', 0.5, 0.3, 0.44), t('Hayırlı Cumalar', 'great-vibes', 0.5, 0.68, 0.2, ZUMRUT, { mw: 0.86 }), ar('جمعة مباركة', 'el-messiri', 0.5, 0.9, 0.09, ALTIN, 0.5),
  ] },
  { ad: 'Ramazan', etiket: 'ramazan oruç', make: () => [
    k('crescent', 0.16, 0.4, 0.5, ALTIN), e('diya-lamp', 0.86, 0.74, 0.22), k('star', 0.27, 0.2, 0.08, ALTIN),
    t('On bir ayın sultanı', 'marcellus', 0.56, 0.3, 0.075, GECE, { mw: 0.62 }), t('Hoş geldin Ramazan', 'great-vibes', 0.56, 0.52, 0.17, GECE, { mw: 0.66 }), ar('رمضان كريم', 'el-messiri', 0.56, 0.76, 0.1, ALTIN, 0.4),
  ] },
  { ad: 'Ramazan Bayramı', etiket: 'bayram ramazan şeker', make: () => [
    desen('kt', 'octagram', ALTIN, 0.14, 0.18), kutu('rounded', 0.5, 0.5, 0.78, 0.6, FIRUZE),
    t('Ramazan Bayramınız', 'great-vibes', 0.5, 0.4, 0.15, C.beyaz, { mw: 0.7 }), t('MÜBAREK OLSUN', 'cinzel', 0.5, 0.62, 0.08, C.limon, { bold: true, mw: 0.7 }),
  ] },
  { ad: 'Kurban Bayramı', etiket: 'bayram kurban', make: () => [
    k('crescent', 0.5, 0.24, 0.3, ALTIN), t('Kurban Bayramınız', 'great-vibes', 0.5, 0.56, 0.16, ZUMRUT, { mw: 0.86 }), t('MÜBAREK OLSUN', 'cinzel', 0.5, 0.78, 0.08, ALTIN, { bold: true, mw: 0.7 }),
  ] },
  { ad: 'Kandil', etiket: 'kandil mübarek', make: () => [
    e('diya-lamp', 0.2, 0.5, 0.5), k('star', 0.36, 0.2, 0.07, ALTIN), k('star', 0.1, 0.16, 0.05, ALTIN),
    t('Kandiliniz', 'great-vibes', 0.64, 0.38, 0.17, GECE, { mw: 0.58 }), t('mübarek olsun', 'cinzel', 0.64, 0.62, 0.08, ALTIN, { bold: true, mw: 0.58 }),
  ] },
  { ad: 'Hilal ve yıldız', etiket: 'hilal gece', make: () => [
    k('crescent', 0.28, 0.48, 0.66, ALTIN), k('star', 0.46, 0.3, 0.12, ALTIN), k('star', 0.52, 0.56, 0.06, ALTIN),
    t('Bu gece', 'marcellus', 0.74, 0.36, 0.08, GECE, { mw: 0.4 }), t('dualardayız', 'great-vibes', 0.74, 0.58, 0.15, GECE, { mw: 0.42 }),
  ] },


  // Tebessüm: latifeler, Nasreddin Hoca, Ramazan ve bayram halleri
  { ad: 'Ya tutarsa', etiket: 'nasreddin hoca latife göl maya', make: () => [
    e('water-wave', 0.2, 0.52, 0.46), e('bowl-with-spoon', 0.34, 0.74, 0.18),
    t('YA TUTARSA!', 'cinzel', 0.66, 0.36, 0.14, ZUMRUT, { bold: true, mw: 0.58 }), t('Nasreddin Hoca', 'great-vibes', 0.66, 0.62, 0.13, ALTIN, { mw: 0.5 }),
    t('umut bizden, maya göle', 'marcellus', 0.66, 0.82, 0.065, C.gri, { mw: 0.56 }),
  ] },
  { ad: 'Ye kürküm ye', etiket: 'nasreddin hoca kürk latife', make: () => [
    e('coat', 0.2, 0.5, 0.5), t('Ye kürküm ye!', 'great-vibes', 0.66, 0.36, 0.2, KIZIL, { mw: 0.6 }),
    t('Değer kürkte değil, insanda', 'marcellus', 0.66, 0.66, 0.075, GECE, { mw: 0.58 }), t('Nasreddin Hoca', 'cinzel', 0.66, 0.84, 0.055, ALTIN, { bold: true }),
  ] },
  { ad: 'İftara az kaldı', etiket: 'ramazan iftar komik açlık', make: () => barlar('İFTAR ÖNCESİ DURUM', [['Sabır', 12, KIZIL], ['Açlık', 96, ALTIN], ['Ezan', 98, ZUMRUT], ['Pide', 100, FIRUZE]], 'oswald') },
  { ad: 'Acıktım anne', etiket: 'ramazan iftar sohbet çocuk', make: () => sohbet([['Anne acıktım', false], ['İftara 10 dakika var', true], ['10 dakika ne kadar?', false], ['Bir ömür evladım', true]], ZUMRUT, 'crescent-moon') },
  { ad: 'Sahur yükleniyor', etiket: 'ramazan sahur uyku komik', make: () => yukleniyor('SAHURA UYANIYOR...', 37, 'beş dakika daha', ZUMRUT, 'alarm-clock', 'oswald') },
  { ad: 'Bayram listesi', etiket: 'bayram harçlık el öpme', make: () => yapilacak('Bayram sabahı', [['Bayram namazı', true], ['El öpmek', true], ['Şeker toplamak', true], ['Harçlık saymak', false]], KIZIL, 'wrapped-gift') },
  { ad: 'Bayram ziyareti', etiket: 'bayram ziyaret akraba', make: () => yukleniyor('BAYRAM ZİYARETİ', 87, 'son durak: halamlar', ALTIN, 'house-with-garden', 'oswald') },
  { ad: 'Komşu tabağı', etiket: 'komşu hakkı tabak latife', make: () => [
    e('shallow-pan-of-food', 0.2, 0.5, 0.44), t('Komşu tabağı', 'great-vibes', 0.64, 0.34, 0.17, ZUMRUT, { mw: 0.6 }),
    t('BOŞ DÖNMEZ', 'cinzel', 0.64, 0.6, 0.11, KIZIL, { bold: true, mw: 0.56 }), t('komşu hakkı, tatlı hakkı', 'marcellus', 0.64, 0.8, 0.065, C.gri, { mw: 0.56 }),
  ] },
  { ad: 'Önce çay sonra sabır', etiket: 'çay sabır komik', make: () => [
    e('teacup-without-handle', 0.2, 0.52, 0.44), t('Önce çay,', 'marcellus', 0.64, 0.3, 0.11, GECE, { mw: 0.58 }),
    t('sonra sabır', 'great-vibes', 0.64, 0.52, 0.2, ZUMRUT, { mw: 0.6 }), t('Allah sabredenlerle beraberdir', 'marcellus', 0.64, 0.8, 0.06, ALTIN, { mw: 0.58 }),
  ] },
  { ad: 'Tedbir ve takdir', etiket: 'tevekkül plan latife', make: () => [
    ...koseler(ALTIN), e('spiral-notepad', 0.24, 0.42, 0.3, -8), e('folded-hands', 0.24, 0.74, 0.2),
    t('Tedbir bizden,', 'marcellus', 0.64, 0.38, 0.1, GECE, { mw: 0.56 }), t('takdir Allah’tan', 'great-vibes', 0.64, 0.6, 0.17, ZUMRUT, { mw: 0.58 }),
  ] },
  { ad: 'Sabrın meyvesi', etiket: 'sabır atasözü meyve', make: () => [
    e('peach', 0.18, 0.5, 0.36), e('lemon', 0.33, 0.64, 0.2, 12), t('Sabır acıdır,', 'marcellus', 0.66, 0.34, 0.1, GECE, { mw: 0.56 }),
    t('meyvesi tatlıdır', 'great-vibes', 0.66, 0.58, 0.17, KIZIL, { mw: 0.58 }), t('atasözü', 'cinzel', 0.66, 0.82, 0.05, ALTIN, { bold: true }),
  ] },
  { ad: 'Bu kupa besmeleyle', etiket: 'besmele kahve çay kupa', make: () => [
    e('hot-beverage', 0.2, 0.5, 0.44), ar('بسم الله', 'reem-kufi', 0.64, 0.32, 0.18, ZUMRUT, 0.5),
    t('Bu kupa besmeleyle', 'marcellus', 0.64, 0.6, 0.085, GECE, { mw: 0.58 }), t('dolar, şükürle biter', 'great-vibes', 0.64, 0.8, 0.12, ALTIN, { mw: 0.58 }),
  ] },
  { ad: 'Anneannemin duası', etiket: 'anneanne dua tespih', make: () => [
    e('prayer-beads', 0.2, 0.5, 0.42), t('Anneannemin duası', 'great-vibes', 0.64, 0.3, 0.14, KIZIL, { mw: 0.6 }),
    t('“Allah ne muradın\nvarsa versin”', 'cormorant-garamond', 0.64, 0.6, 0.1, GECE, { bold: true, mw: 0.58 }),
  ] },
  { ad: 'Oruçluyum dikkat', etiket: 'ramazan oruç uyarı komik', make: () => uyari('DİKKAT', ['Oruçluyum', 'Yemek kokusu yapmayın', 'Hayırlı iftarlar'], 'crescent-moon', C.limon) },
  { ad: 'Hayırlısı', etiket: 'hayırlısı tevekkül omuz', make: () => [
    e('person-shrugging', 0.2, 0.52, 0.46), t('Hayırlısı', 'great-vibes', 0.64, 0.38, 0.24, ZUMRUT, { mw: 0.6 }),
    t('neyse o olsun', 'marcellus', 0.64, 0.66, 0.09, GECE, { mw: 0.56 }),
  ] },

  // Kişiye özel
  { ad: 'Hacı', etiket: 'hac hacı kabe', ornek: ['Mehmet'], make: () => [
    e('kaaba', 0.2, 0.5, 0.5), t('Hacı {ad}', 'cinzel', 0.64, 0.38, 0.13, ZUMRUT, { bold: true, mw: 0.58 }), t('Haccın mebrur olsun', 'great-vibes', 0.64, 0.62, 0.13, ALTIN, { mw: 0.58 }),
  ] },
  { ad: 'Umreden hoş geldin', etiket: 'umre kabe', ornek: ['Fatma'], make: () => [
    e('kaaba', 0.5, 0.28, 0.4), t('Umreden hoş geldin', 'great-vibes', 0.5, 0.64, 0.15, GECE, { mw: 0.86 }), t('{AD}', 'cinzel', 0.5, 0.86, 0.09, ALTIN, { bold: true, mw: 0.7 }),
  ] },
  { ad: 'Hafız', etiket: 'hafız hafızlık', ornek: ['Ömer'], make: () => [
    e('open-book', 0.2, 0.5, 0.46), t('HAFIZ', 'cinzel', 0.64, 0.3, 0.1, ALTIN, { bold: true, mw: 0.5 }), t('{ad}', 'great-vibes', 0.64, 0.52, 0.22, ZUMRUT, { mw: 0.58 }), t('hafızlığın mübarek olsun', 'marcellus', 0.64, 0.76, 0.065, GECE, { mw: 0.58 }),
  ] },
  { ad: 'Dualarımda', etiket: 'dua anne sevgi', ornek: ['Elif'], make: () => [
    e('folded-hands', 0.18, 0.5, 0.42), t('{ad}', 'great-vibes', 0.62, 0.4, 0.22, KIZIL, { mw: 0.58 }), t('her duamda sen varsın', 'marcellus', 0.62, 0.66, 0.075, GECE, { mw: 0.58 }),
  ] },
  { ad: 'Rabbim nasip etsin', etiket: 'nasip dua', make: () => [
    ...koseler(ZUMRUT), t('Rabbim', 'great-vibes', 0.5, 0.34, 0.2, ZUMRUT, { mw: 0.8 }), t('HAYIRLISIYLA NASİP ETSİN', 'cinzel', 0.5, 0.64, 0.075, GECE, { bold: true, mw: 0.8 }),
  ] },
  { ad: 'Bereket', etiket: 'bereket bismillah ev', make: () => [
    e('sheaf-of-rice', 0.16, 0.52, 0.44), ar('بركة', 'el-messiri', 0.58, 0.36, 0.26, ALTIN, 0.5), t('Evimizin bereketi bol olsun', 'marcellus', 0.58, 0.72, 0.075, ZUMRUT, { mw: 0.6 }),
  ] },
  { ad: 'Cami silueti', etiket: 'cami minare', make: () => [
    e('mosque', 0.24, 0.5, 0.56), ar('الحمد لله', 'amiri', 0.68, 0.38, 0.2, ZUMRUT, 0.5), t('Elhamdülillâh', 'marcellus', 0.68, 0.66, 0.08, GECE, { mw: 0.5 }),
  ] },
  { ad: 'Fotoğraflı mihrap', etiket: 'fotoğraf hac umre', ornek: ['Ahmet'], make: () => [
    kutu('arch', 0.3, 0.52, 0.42, 0.9, ZUMRUT), foto(0, 0.3, 0.56, 0.68, { shape: 'rounded' }),
    t('{ad}', 'great-vibes', 0.74, 0.4, 0.17, ZUMRUT, { mw: 0.44 }), t('Allah kabul etsin', 'marcellus', 0.74, 0.62, 0.07, GECE, { mw: 0.44 }),
  ] },
];

export const din: Template[] = group('Dini', 'din', liste);
