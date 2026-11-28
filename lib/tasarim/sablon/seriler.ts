// Seri şablonlar: şehirler, burçlar, isim ve baş harf tasarımları.
import { C, Template, desen, e, group, i, k, t, yaziDesen } from './araclar';
import { bant, cerceve, etiket, kutular, muhur } from './kalip';

/** Plaka sırasıyla iller: ad, simge çizimi, söz. */
const CITIES: [string, string, string][] = [
  ['Adana', 'hot-pepper', 'acılısından'], ['Adıyaman', 'sunrise-over-mountains', 'Nemrut’ta güneş'], ['Afyonkarahisar', 'glass-of-milk', 'kaymak diyarı'], ['Ağrı', 'snow-capped-mountain', 'dağ gibi'],
  ['Amasya', 'red-apple', 'elması meşhur'], ['Ankara', 'goat', 'başkent'], ['Antalya', 'beach-with-umbrella', 'güneşin şehri'], ['Artvin', 'evergreen-tree', 'yeşilin her tonu'], ['Aydın', 'olive', 'incir ve zeytin'],
  ['Balıkesir', 'olive', 'iki denizli'], ['Bilecik', 'deciduous-tree', 'çınarın gölgesi'], ['Bingöl', 'honey-pot', 'balı meşhur'], ['Bitlis', 'mountain', 'beş minare'], ['Bolu', 'cook', 'aşçılar diyarı'],
  ['Burdur', 'water-wave', 'göller yöresi'], ['Bursa', 'peach', 'yeşil Bursa'], ['Çanakkale', 'horse', 'destan şehri'], ['Çankırı', 'salt', 'tuzu bol'], ['Çorum', 'peanuts', 'leblebi diyarı'],
  ['Denizli', 'rooster', 'horozu meşhur'], ['Diyarbakır', 'watermelon', 'karpuzun hası'], ['Edirne', 'mosque', 'serhat şehri'], ['Elazığ', 'grapes', 'bağlar diyarı'], ['Erzincan', 'cheese-wedge', 'tulum peyniri'],
  ['Erzurum', 'snowflake', 'dadaşlar diyarı'], ['Eskişehir', 'tram', 'genç şehir'], ['Gaziantep', 'chestnut', 'fıstık gibi'], ['Giresun', 'chestnut', 'fındık diyarı'], ['Gümüşhane', 'gem-stone', 'gümüş şehir'],
  ['Hakkari', 'snow-capped-mountain', 'zirvelerin şehri'], ['Hatay', 'pot-of-food', 'lezzetin başkenti'], ['Isparta', 'rose', 'gül şehri'], ['Mersin', 'tangerine', 'narenciye kokulu'], ['İstanbul', 'bridge-at-night', 'iki kıta bir şehir'],
  ['İzmir', 'sun-with-face', 'güzel İzmir'], ['Kars', 'cheese-wedge', 'kaşarın hası'], ['Kastamonu', 'bread', 'simidi meşhur'], ['Kayseri', 'cut-of-meat', 'mantı diyarı'], ['Kırklareli', 'sunflower', 'ayçiçeği tarlaları'],
  ['Kırşehir', 'musical-score', 'bozkırın sesi'], ['Kocaeli', 'factory', 'körfez şehri'], ['Konya', 'sheaf-of-rice', 'hoşgörü şehri'], ['Kütahya', 'amphora', 'çini diyarı'], ['Malatya', 'peach', 'kayısı diyarı'],
  ['Manisa', 'grapes', 'üzüm bağları'], ['Kahramanmaraş', 'soft-ice-cream', 'dondurması meşhur'], ['Mardin', 'castle', 'taşın şiiri'], ['Muğla', 'sailboat', 'mavi yolculuk'], ['Muş', 'tulip', 'ters lale'],
  ['Nevşehir', 'balloon', 'peri bacaları'], ['Niğde', 'potato', 'bereketli ova'], ['Ordu', 'chestnut', 'yaylalar şehri'], ['Rize', 'teapot', 'çayın memleketi'], ['Sakarya', 'water-wave', 'yeşil ve nehir'],
  ['Samsun', 'anchor', 'ilk adım'], ['Siirt', 'honey-pot', 'perde pilavı'], ['Sinop', 'sailboat', 'mutlu şehir'], ['Sivas', 'dog-face', 'kangalın yurdu'], ['Tekirdağ', 'sunflower', 'Trakya güneşi'],
  ['Tokat', 'leafy-green', 'yaprağı meşhur'], ['Trabzon', 'fish', 'hamsinin hası'], ['Tunceli', 'water-wave', 'Munzur’un sesi'], ['Şanlıurfa', 'hot-pepper', 'peygamberler şehri'], ['Uşak', 'yarn', 'halı diyarı'],
  ['Van', 'cat-face', 'Van kedisi'], ['Yozgat', 'sheaf-of-rice', 'bozok yaylası'], ['Zonguldak', 'pick', 'emeğin şehri'], ['Aksaray', 'mountain', 'Ihlara vadisi'], ['Bayburt', 'castle', 'küçük ve güzel'],
  ['Karaman', 'sheaf-of-rice', 'dilin başkenti'], ['Kırıkkale', 'gear', 'üretimin şehri'], ['Batman', 'bat', 'enerji şehri'], ['Şırnak', 'mountain', 'Cudi’nin eteği'], ['Bartın', 'sailboat', 'ırmak şehri'],
  ['Ardahan', 'honey-pot', 'yaylaların balı'], ['Iğdır', 'peach', 'Ağrı’nın gölgesi'], ['Yalova', 'bouquet', 'çiçek şehri'], ['Karabük', 'house', 'Safranbolu'], ['Kilis', 'olive', 'zeytin diyarı'],
  ['Osmaniye', 'peanuts', 'yer fıstığı'], ['Düzce', 'chestnut', 'yeşil Düzce'],
];

const CITY_COLORS = [C.lacivert, C.bordo, C.koyu, C.mavi, C.turuncu, C.mor, C.turkuaz, C.kahve];

export const sehirler: Template[] = group('Şehirler', 'shr', CITIES.map(([name, icon, soz], n) => {
  const plate = String(n + 1).padStart(2, '0');
  const color = CITY_COLORS[n % CITY_COLORS.length];
  const upper = name.toLocaleUpperCase('tr-TR');
  return {
    ad: `${plate} ${name}`,
    etiket: `${soz} memleket plaka`,
    make: () => {
      if (n % 4 === 0) {
        return [
          e(icon, 0.5, 0.17, 0.28),
          k('plate', 0.5, 0.54, 0.38, C.siyah, 3.4),
          t(`${plate} ${upper}`, 'oswald', 0.56, 0.54, 0.19, C.siyah, { bold: true, mw: 0.6 }),
          t(soz, 'pacifico', 0.5, 0.86, 0.15, color),
        ];
      }
      if (n % 4 === 1) return muhur(color, soz.toLocaleUpperCase('tr-TR'), upper, plate, 'oswald', icon);
      if (n % 4 === 2) {
        return [
          e(icon, 0.16, 0.5, 0.6),
          t(plate, 'anton', 0.64, 0.26, 0.28, color),
          t(upper, 'bebas-neue', 0.64, 0.56, 0.26, C.siyah, { mw: 0.58 }),
          t(soz, 'caveat', 0.64, 0.82, 0.14, color, { bold: true, mw: 0.56 }),
        ];
      }
      return [
        t(plate, 'bungee', 0.5, 0.26, 0.34, color, { fx: 'shadow', fxColor: C.acikGri, mw: 0.5 }),
        k('band', 0.5, 0.62, 0.27, color, 5.2),
        t(upper, 'montserrat', 0.5, 0.62, 0.16, C.beyaz, { bold: true, mw: 0.82 }),
        t(soz, 'caveat', 0.5, 0.88, 0.14, C.siyah, { bold: true, mw: 0.8 }),
        e(icon, 0.14, 0.24, 0.28, -10),
        e(icon, 0.86, 0.24, 0.28, 10),
      ];
    },
  };
}));

const SIGNS: [string, string, string, string, string, string][] = [
  // ad, çizim, tarih, söz, renk, ikinci söz
  ['Koç', 'aries', '21 Mart – 19 Nisan', 'önce ben başlarım', C.kirmizi, 'cesur ve ateşli'],
  ['Boğa', 'taurus', '20 Nisan – 20 Mayıs', 'keyfim yerindeyse tamam', C.yesil, 'sabırlı ve damak ehli'],
  ['İkizler', 'gemini', '21 Mayıs – 20 Haziran', 'iki fikrim var', C.sari, 'konuşkan ve meraklı'],
  ['Yengeç', 'cancer', '21 Haziran – 22 Temmuz', 'duygularım derin', C.gok, 'şefkatli ve evcimen'],
  ['Aslan', 'leo', '23 Temmuz – 22 Ağustos', 'sahne benim', C.turuncu, 'cömert ve gururlu'],
  ['Başak', 'virgo', '23 Ağustos – 22 Eylül', 'bir şey eksik', C.koyu, 'titiz ve çalışkan'],
  ['Terazi', 'libra', '23 Eylül – 22 Ekim', 'karar veremedim', C.pembe, 'zarif ve adil'],
  ['Akrep', 'scorpio', '23 Ekim – 21 Kasım', 'hepsini hatırlıyorum', C.bordo, 'tutkulu ve gizemli'],
  ['Yay', 'sagittarius', '22 Kasım – 21 Aralık', 'yola çıkalım', C.mor, 'özgür ve neşeli'],
  ['Oğlak', 'capricorn', '22 Aralık – 19 Ocak', 'planım hazır', C.kahve, 'kararlı ve ciddi'],
  ['Kova', 'aquarius', '20 Ocak – 18 Şubat', 'ben farklıyım', C.mavi, 'yenilikçi ve bağımsız'],
  ['Balık', 'pisces', '19 Şubat – 20 Mart', 'hayallerdeyim', C.turkuaz, 'hayalperest ve duyarlı'],
];

export const burclar: Template[] = group('Burçlar', 'brc', SIGNS.flatMap(([name, art, date, soz, color, second]) => {
  const upper = name.toLocaleUpperCase('tr-TR');
  const dark = color === C.sari ? C.altin : color;
  return [
    { ad: `${name} sözü`, etiket: 'burç', make: () => [e(art, 0.17, 0.5, 0.48), t(upper, 'cinzel', 0.66, 0.28, 0.24, dark, { bold: true, mw: 0.56 }), t(soz, 'caveat', 0.66, 0.57, 0.16, C.siyah, { bold: true, mw: 0.58 }), t(date, 'oswald', 0.66, 0.8, 0.1, C.gri, { bold: true, mw: 0.56 })] },
    { ad: `${name} gecesi`, etiket: 'burç yıldız', make: () => [k('circle', 0.5, 0.5, 0.98, C.lacivert), e(art, 0.5, 0.36, 0.34), t(upper, 'cinzel-decorative', 0.5, 0.67, 0.15, C.beyaz, { bold: true, mw: 0.5 }), t(second, 'sacramento', 0.5, 0.83, 0.09, C.limon, { mw: 0.42 }), i('star-four', 0.09, 0.25, 0.16, color), i('star-four', 0.91, 0.7, 0.2, color), i('moon', 0.9, 0.2, 0.2, C.altin), i('star-four', 0.1, 0.78, 0.1, C.altin)] },
    { ad: `${name} desenli`, etiket: 'burç', ornek: ['Ece'] as [string], make: () => [desen('ph', 'star-four', dark, 0.3, 0.2), k('rounded', 0.5, 0.5, 0.7, dark, 2), e(art, 0.22, 0.5, 0.38), t('{ad}', 'dancing-script', 0.63, 0.38, 0.2, C.beyaz, { bold: true, mw: 0.44 }), t(`${upper} BURCU`, 'oswald', 0.63, 0.64, 0.12, C.beyaz, { bold: true, mw: 0.46 })] },
  ];
}));

export const isimler: Template[] = group('İsim', 'ism', [
  { ad: 'El yazısı isim', ornek: ['Zeynep'], make: () => [t('{ad}', 'dancing-script', 0.5, 0.47, 0.4, C.siyah, { bold: true }), i('arrow-bend-down-right', 0.12, 0.74, 0.18, C.turuncu), i('sparkle', 0.88, 0.24, 0.2, C.sari)] },
  { ad: 'Dev harfler', ornek: ['Mert'], make: () => [t('{AD}', 'anton', 0.5, 0.5, 0.56, C.lacivert, { mw: 0.94 })] },
  { ad: 'Harf kutuları', ornek: ['Duru'], make: (n) => kutular(n.ad, [C.kirmizi, C.turuncu, C.sari, C.yesil, C.mavi, C.mor], 0.5, 0.44) },
  { ad: 'Yaylı isim', ornek: ['Selin'], make: () => [t('{AD}', 'bungee', 0.5, 0.35, 0.26, C.turuncu, { curve: 42 }), e('sparkles', 0.5, 0.74, 0.34)] },
  { ad: 'Gölgeli isim', ornek: ['Kaan'], make: () => [t('{ad}', 'shrikhand', 0.5, 0.5, 0.38, C.mor, { fx: 'shadow', fxColor: C.limon })] },
  { ad: 'Çerçeveli isim', ornek: ['Ece'], make: () => [t('{ad}', 'luckiest-guy', 0.5, 0.5, 0.42, C.sari, { fx: 'outline', fxColor: C.lacivert })] },
  { ad: 'Neon isim', ornek: ['Lara'], make: () => [k('rounded', 0.5, 0.5, 0.7, C.siyah, 2.15), t('{ad}', 'monoton', 0.5, 0.5, 0.27, C.seker, { mw: 0.82 })] },
  { ad: 'Fırça altı', ornek: ['Doruk'], make: () => [t('{ad}', 'caveat-brush', 0.5, 0.44, 0.38, C.siyah), k('brush', 0.5, 0.76, 0.14, C.turuncu, 6)] },
  { ad: 'Mühür isim', ornek: ['Ali'], make: () => muhur(C.koyu, 'BU KUPA', '{AD}', 'İÇİN YAPILDI', 'oswald') },
  { ad: 'Çiçekli isim', ornek: ['Nisan'], make: () => [e('cherry-blossom', 0.1, 0.3, 0.32), e('hibiscus', 0.9, 0.7, 0.34), e('herb', 0.14, 0.75, 0.24, -30), e('blossom', 0.86, 0.24, 0.2), t('{ad}', 'great-vibes', 0.5, 0.5, 0.42, C.bordo, { mw: 0.64 })] },
  { ad: 'Desenli isim', ornek: ['Efe'], make: () => [yaziDesen('{ad}', 'pacifico', C.mavi, 0.25), k('pill', 0.5, 0.5, 0.44, C.mavi, 2.7), t('{AD}', 'montserrat', 0.5, 0.5, 0.2, C.beyaz, { bold: true, mw: 0.64 })] },
  { ad: 'Tek tek renk', ornek: ['Mira'], make: (n) => Array.from(n.ad.toLocaleUpperCase('tr-TR')).slice(0, 9).map((letter, j, all) => t(letter, 'luckiest-guy', 0.5 + (j - (all.length - 1) / 2) * Math.min(0.15, 0.9 / all.length), 0.5 + (j % 2 ? 0.07 : -0.07), Math.min(0.42, 2.2 / all.length), [C.kirmizi, C.mavi, C.yesil, C.turuncu, C.mor][j % 5], { r: j % 2 ? 8 : -8 })) },
  { ad: 'Bant isim', ornek: ['Berk'], make: () => bant(C.turuncu, 'merhaba, ben', '{AD}', 've bu benim kupam', { font: 'caveat', color: C.siyah, bold: true }, 'bebas-neue', 'tape') },
  { ad: 'Etiket isim', ornek: ['Ada'], make: () => [k('rounded', 0.5, 0.5, 0.8, C.kirmizi, 1.8), k('band', 0.5, 0.57, 0.5, C.beyaz, 2.7), t('MERHABA, BENİM ADIM', 'oswald', 0.5, 0.22, 0.1, C.beyaz, { bold: true }), t('{ad}', 'caveat-brush', 0.5, 0.57, 0.28, C.siyah, { mw: 0.8 })] },
  { ad: 'İsim tanımı', ornek: ['Derin'], make: () => [t('{ad}', 'playfair-display', 0.5, 0.2, 0.25, C.mor, { bold: true }), t('(isim) eşi benzeri olmayan', 'cormorant-garamond', 0.5, 0.4, 0.11, C.gri, { italic: true }), k('line', 0.5, 0.52, 0.04, C.mor, 8), t('güzel yürekli · neşeli · özel', 'lora', 0.5, 0.67, 0.11, C.siyah), t('bu kupa onundur', 'caveat', 0.5, 0.86, 0.14, C.mor, { bold: true })] },
  { ad: 'Kalpli isim', ornek: ['Naz'], make: () => [k('heart', 0.5, 0.5, 0.96, C.pembe, 1.3), t('{ad}', 'pacifico', 0.5, 0.45, 0.28, C.beyaz, { mw: 0.54 })] },
  { ad: 'Yıldızlı isim', ornek: ['Atlas'], make: () => [k('star', 0.5, 0.5, 1.02, C.sari, 1.3), t('{AD}', 'bungee', 0.5, 0.56, 0.18, C.lacivert, { mw: 0.46 })] },
  { ad: 'Bulut isim', ornek: ['Gök'], make: () => [k('cloud', 0.5, 0.5, 0.94, C.buz, 1.6), t('{ad}', 'baloo-2', 0.5, 0.55, 0.3, C.lacivert, { bold: true, mw: 0.6 })] },
  { ad: 'Daktilo isim', ornek: ['Asya'], make: () => cerceve('frame', C.siyah, [['sahibi:', { font: 'special-elite', color: C.gri }, 0.13], ['{ad}', { font: 'special-elite', color: C.siyah }, 0.3], ['iade etmeyiniz', { font: 'special-elite', color: C.kirmizi }, 0.11]]) },
  { ad: 'Altın imza', ornek: ['Melek'], make: () => [t('{ad}', 'pinyon-script', 0.5, 0.46, 0.46, C.altin), k('double-line', 0.5, 0.8, 0.06, C.altin, 9)] },
  { ad: 'Piksel isim', ornek: ['Kuzey'], make: () => [t('{AD}', 'press-start-2p', 0.5, 0.44, 0.22, C.mor, { fx: 'shadow', fxColor: C.nane }), t('level: efsane', 'vt323', 0.5, 0.76, 0.16, C.siyah)] },
  { ad: 'Baloncuk isim', ornek: ['Nil'], make: () => [t('{ad}', 'rubik-bubbles', 0.5, 0.48, 0.4, C.gok), e('bubbles', 0.12, 0.76, 0.3), e('bubbles', 0.88, 0.24, 0.26)] },
  { ad: 'İki satır soyad', ornek: ['Elif', 'Yıldız'], make: () => [t('{ad}', 'sacramento', 0.5, 0.34, 0.34, C.bordo), t('{ES}', 'cinzel', 0.5, 0.7, 0.2, C.siyah, { bold: true })] },
  { ad: 'Kurdele isim', ornek: ['Hazal'], make: () => [e('ribbon', 0.5, 0.18, 0.3), k('ribbon', 0.5, 0.58, 0.34, C.bordo, 3.9), t('{ad}', 'dancing-script', 0.5, 0.57, 0.21, C.beyaz, { bold: true, mw: 0.66 })] },
  { ad: 'Güneşli isim', ornek: ['Güneş'], make: () => [k('sunburst', 0.5, 0.5, 1.4, C.limon, 1.45), t('{ad}', 'lobster', 0.5, 0.5, 0.36, C.bordo, { fx: 'outline', fxColor: C.beyaz })] },
]);

const MONO: { ad: string; make: Template['make'] }[] = [
  { ad: 'Klasik', make: () => [t('{h}', 'abril-fatface', 0.5, 0.42, 0.68, C.koyu), t('{AD}', 'cinzel', 0.5, 0.86, 0.12, C.siyah, { bold: true }), e('hibiscus', 0.3, 0.24, 0.22), e('cherry-blossom', 0.7, 0.62, 0.2)] },
  { ad: 'Defne', make: () => [k('laurel', 0.5, 0.5, 1, C.koyu, 1.3), t('{h}', 'cinzel-decorative', 0.5, 0.45, 0.44, C.koyu, { bold: true }), t('{ad}', 'great-vibes', 0.5, 0.74, 0.16, C.siyah)] },
  { ad: 'Daire', make: () => [k('circle', 0.5, 0.5, 0.96, C.lacivert), k('ring', 0.5, 0.5, 0.78, C.altin), t('{h}', 'playfair-display', 0.5, 0.46, 0.42, C.beyaz, { bold: true }), t('{AD}', 'montserrat', 0.5, 0.74, 0.08, C.limon, { bold: true, mw: 0.4 })] },
  { ad: 'İsim üstte', make: () => [t('{h}', 'alfa-slab-one', 0.5, 0.5, 0.86, C.seker), t('{ad}', 'dancing-script', 0.5, 0.53, 0.28, C.bordo, { bold: true, mw: 0.8 })] },
  { ad: 'Balon harf', make: () => [t('{h}', 'rubik-bubbles', 0.3, 0.5, 0.76, C.pembe), t('{ad}', 'pacifico', 0.72, 0.5, 0.2, C.mor, { mw: 0.46 }), e('balloon', 0.5, 0.2, 0.26)] },
  { ad: 'Arma', make: () => [k('shield', 0.5, 0.48, 0.92, C.bordo, 0.86), t('{h}', 'cinzel', 0.5, 0.42, 0.42, C.beyaz, { bold: true }), t('{AD}', 'cinzel', 0.5, 0.68, 0.09, C.limon, { bold: true, mw: 0.34 }), e('crown', 0.18, 0.2, 0.24, -14), e('crown', 0.82, 0.2, 0.24, 14)] },
  { ad: 'Altıgen', make: () => [k('hexagon', 0.28, 0.5, 0.9, C.turkuaz, 0.9), t('{h}', 'bebas-neue', 0.28, 0.52, 0.52, C.beyaz), t('{ad}', 'josefin-sans', 0.72, 0.5, 0.2, C.siyah, { bold: true, mw: 0.46 })] },
  { ad: 'Çiçek harf', make: () => [t('{h}', 'berkshire-swash', 0.5, 0.48, 0.66, C.mor), e('tulip', 0.28, 0.66, 0.36, -18), e('blossom', 0.72, 0.28, 0.24), e('butterfly', 0.76, 0.7, 0.24), t('{ad}', 'caveat', 0.5, 0.9, 0.13, C.koyu, { bold: true })] },
  { ad: 'Neon harf', make: () => [k('rounded', 0.5, 0.5, 0.92, C.siyah, 1.2), t('{h}', 'monoton', 0.5, 0.46, 0.52, C.nane), t('{ad}', 'sacramento', 0.5, 0.8, 0.14, C.beyaz)] },
  { ad: 'Desenli harf', make: () => [yaziDesen('{h}', 'abril-fatface', C.toz, 0.35, 0.22), k('seal', 0.5, 0.5, 0.86, C.pembe), t('{h}', 'abril-fatface', 0.5, 0.5, 0.44, C.beyaz)] },
  { ad: 'İki harf', make: () => [t('{h}', 'pinyon-script', 0.4, 0.4, 0.6, C.altin), t('{eh}', 'pinyon-script', 0.62, 0.55, 0.6, C.siyah), t('{ad} {es}', 'cormorant-garamond', 0.5, 0.9, 0.11, C.siyah, { bold: true })] },
  { ad: 'Spor harf', make: () => [t('{h}', 'black-ops-one', 0.28, 0.5, 0.74, C.kirmizi, { fx: 'outline', fxColor: C.siyah }), t('{AD}', 'bebas-neue', 0.7, 0.4, 0.24, C.siyah, { mw: 0.48 }), k('zigzag', 0.7, 0.66, 0.09, C.kirmizi, 5)] },
];

export const basHarf: Template[] = group('Baş harf', 'bh', MONO.map((m) => ({ ...m, etiket: 'monogram harf', ornek: ['Merve', 'Kaya'] as [string, string] })));

export const SERILER = [...isimler, ...basHarf, ...burclar, ...sehirler];
