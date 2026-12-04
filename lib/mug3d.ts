/**
 * Üç boyutlu kupa tanımları (three.js'ten bağımsız, testli).
 * Birim: gövde çapı = 1. Ölçüler ürün fotoğraflarından piksel olarak alınıp çapa oranlanır.
 */

export type MugModelId =
  | 'luks' | 'kahve' | 'latte' | 'pro' | 'seramik' | 'buyuk' | 'sihirli' | 'tabakli' | 'porselen' | 'motto' | 'afilli'
  | 'elegance' | 'bella' | 'takim' | 'set' | 'halka' | 'karizma' | 'emaye';

/**
 * Rengin nereye gittiği: `handle` kulp, `band` alt bant ve kulbun altı, `accent` kulp ve iç yüzey,
 * `saucer` tabak, `set` kulp ve tabak, `plain` renksiz, `magic` sıcakken beyaza dönen siyah.
 */
export type Finish = 'handle' | 'band' | 'accent' | 'saucer' | 'set' | 'plain' | 'magic';

/** Kulbun bir parçası: orta çizgi (x: eksenden uzaklık, y: yükseklik) boyunca boru. */
export interface Tube {
  path: [number, number][];
  radius: number;
  /** Derinlik yönünde genişletme (yassı kulplar için). */
  depth: number;
  /** Borunun başında / sonunda gövde renginde kalan oran. */
  from?: number;
  to?: number;
  /** Uçlar yuvarlatılır (gövdeye değmeyen parçalar). */
  caps?: boolean;
  /** Parça hiç boyanmaz, gövde renginde kalır (kulbun oturduğu pabuç). */
  plain?: boolean;
}

export interface MugModel {
  id: MugModelId;
  finish: Finish;
  radius: number;
  height: number;
  /** Taban: ayak yarıçapı, ayak yüksekliği ve gövdenin düzleştiği yükseklik. */
  base: { radius: number; foot: number; rise: number };
  tubes: Tube[];
  /** Baskı alanı: ön yüzü saran açı (radyan), yükseklik ve merkezin tabandan yüksekliği. */
  print: { angle: number; height: number; centerY: number };
  /**
   * Dış çizgi (tabandan gövdeye, x: eksenden uzaklık, y: yükseklik). Verilirse taban köşesi yerine bu kullanılır;
   * son nokta gövde yarıçapında olmalı. Basamaklı gövdeler için.
   */
  profile?: [number, number][];
  /** Renkli alt bandın yüksekliği (`band`). */
  band?: number;
  /** Alt bant çukurlu (golf topu gibi) dokulu. */
  dimples?: boolean;
  /** Yalnız ağız dudağında renkli halka (iç yüzey gövde rengi kalır). */
  ring?: boolean;
  /** Ürünün kendi renk seçeneği yoksa (renk adı boş) kupanın varsayılan rengi. */
  defaultColor?: string;
  saucer?: { radius: number; height: number; seat: number };
  /** Gövde krem sır mı (beyaz porselen değil). */
  cream: boolean;
  /** Renk adından (küçük harf) renk. */
  colors: Record<string, string>;
  /** Gerçek ölçü (cm); bilinmeyen kupada yok. */
  size?: RealSize;
}

const RADIUS = 0.5;
const FLAT = { radius: 0.455, foot: 0.004, rise: 0.05 };

/** Fotoğraf ölçüsü: gövdenin sol/sağ kenarı, ağız ve taban elipslerinin merkez yüksekliği (piksel). */
function measure(left: number, right: number, top: number, bottom: number) {
  const d = right - left;
  const center = (left + right) / 2;
  return {
    height: (bottom - top) / d,
    r: (px: number) => px / d,
    /** `open` verilmezse yolun iki ucu gövdenin içine sokulur. */
    path: (points: [number, number][], ends: 'both' | 'start' | 'none' = 'both') => points.map(([x, y], i): [number, number] => {
      const joined = (ends !== 'none' && i === 0) || (ends === 'both' && i === points.length - 1);
      const u = Math.abs(x - center) / d;
      return [joined ? Math.min(u, RADIUS - 0.03) : u, (bottom - y) / d];
    }),
  };
}

/** Baskı alanı: alttan `low`, ağızdan `high` kadar boşluk bırakır. */
const area = (height: number, low = 0.115, high = 0.1) => ({ angle: 2.1, height: height - low - high, centerY: low + (height - low - high) / 2 });

const CREAMWARE: Record<string, string> = {
  'sarı': '#F2C60C', 'koyu yeşil': '#23463F', mavi: '#1D84B8', siyah: '#201F22', turuncu: '#F2690F',
  'kırmızı': '#C4281E', pembe: '#E86C5E', 'yeşil': '#7CBD66', lacivert: '#23244A',
  'pastel yeşil': '#BFD4BC', 'pastel mavi': '#BCD8EA', 'pastel pembe': '#EAB9B6', 'pembe pastel': '#EAB9B6', 'pastel sarı': '#E6E2A0',
};
const PORCELAIN: Record<string, string> = {
  siyah: '#151418', 'kırmızı': '#D5150F', turuncu: '#EE4A00', mavi: '#008FD3', mor: '#2E0A3C', 'sarı': '#E9B314', lila: '#8D83B0',
};

function model(id: MugModelId, finish: Finish, m: ReturnType<typeof measure>, tubes: Tube[], extra: Partial<MugModel> = {}): MugModel {
  return {
    id, finish, radius: RADIUS, height: m.height, base: FLAT, tubes, print: area(m.height),
    cream: false, colors: PORCELAIN, ...extra,
  };
}

/**
 * Lüks Kupa: düz silindir gövde, yamuk kulp (dış bacağı aşağı doğru açılır, alt köşesi keskin).
 * Kulbun gövdeye bağlandığı kalın boyunlar beyaz kalır, kulp renkli.
 * Ölçü üreticinin yandan çekilmiş 900 × 1200 px ürün fotoğrafından: gövde 93–630 px, ağız / taban merkezi 308 / 902 px.
 */
function luksModel(): MugModel {
  const m = measure(93, 630, 308, 902);
  const neck = (y: number): Tube => ({ path: m.path([[620, y], [650, y - 1]], 'start'), radius: m.r(28), depth: 1.15, plain: true, caps: true });
  return model('luks', 'handle', m, [
    {
      path: m.path([
        [626, 394], [690, 390], [742, 387], [769, 397], [781, 425], [790, 490], [801, 570], [811, 645], [816, 694],
        [810, 714], [786, 720], [740, 723], [690, 725], [626, 726],
      ]),
      radius: m.r(24), depth: 1.3, from: 0.08, to: 0.08,
    },
    neck(394), neck(723),
  ], {
    base: { radius: 0.44, foot: 0.01, rise: 0.06 },
    cream: true,
    colors: {
      ...CREAMWARE,
      'sarı': '#F5C400', 'koyu yeşil': '#23514C', mavi: '#1D88B7', turuncu: '#F27A0C', 'kırmızı': '#C0221A', pembe: '#E8604C', 'yeşil': '#80C25E', lacivert: '#2A2D66',
    },
  });
}
const luks = luksModel();

/**
 * Kahve (Nescafe) Fincanı: alçak, geniş silindir; alt kenarı yuvarlatılmış. Kulp köşeli dikdörtgen, kalın,
 * gövdenin ortasında. Ölçü üreticinin yandan çekilmiş 2400 × 3200 px fotoğrafından: gövde 636–1710 px,
 * ağız / taban merkezi 1236 / 2022 px.
 */
function kahve(): MugModel {
  const m = measure(636, 1710, 1236, 2022);
  const path = m.path([
    [1700, 1512], [1790, 1510], [1872, 1510], [1912, 1520], [1926, 1556], [1926, 1700], [1926, 1862],
    [1914, 1896], [1874, 1906], [1790, 1906], [1700, 1904],
  ]);
  return model('kahve', 'handle', m, [{ path, radius: m.r(35), depth: 1.05, from: 0.06, to: 0.06 }], {
    base: { radius: 0.45, foot: 0.01, rise: 0.06 }, cream: true, colors: CREAMWARE,
  });
}

function latte(): MugModel {
  const m = measure(28, 490, 55, 480);
  return model('latte', 'handle', m, [
    { path: m.path([[484, 272], [535, 275], [592, 275]], 'start'), radius: m.r(25), depth: 1.1, from: 0.3 },
    { path: m.path([[597, 157], [598, 275], [597, 398]], 'none'), radius: m.r(31), depth: 1, caps: true },
  ], { cream: true, colors: CREAMWARE, base: { radius: 0.39, foot: 0.05, rise: 0.15 }, print: area(m.height, 0.18) });
}

function pro(): MugModel {
  const m = measure(28, 486, 38, 565);
  const path = m.path([[478, 137], [520, 112], [575, 106], [622, 122], [647, 165], [652, 240], [652, 330], [642, 392], [612, 430], [572, 444], [532, 434], [478, 400]]);
  return model('pro', 'band', m, [{ path, radius: m.r(16), depth: 1.25 }], {
    cream: true,
    colors: { ...CREAMWARE, 'koyu yeşil': '#17302E', 'yeşil': '#54A04A', 'sarı': '#F0CD02', turuncu: '#E85A14' },
    base: { radius: 0.32, foot: 0.045, rise: 0.3 },
    band: 0.43,
    print: area(m.height, 0.47, 0.08),
  });
}

function seramik(): MugModel {
  const m = measure(210, 450, 42, 278);
  const path = m.path([[446, 117], [476, 109], [502, 119], [518, 139], [521, 160], [514, 183], [496, 200], [471, 208], [446, 204]]);
  return model('seramik', 'plain', m, [{ path, radius: m.r(11), depth: 1.15 }], {
    base: { radius: 0.4, foot: 0.06, rise: 0.17 }, print: area(m.height, 0.19),
  });
}

/** Büyük Beyaz Kupa ile Sihirli Kupa aynı kalıpta, kulpları C biçiminde. */
function buyuk(): MugModel {
  const m = measure(25, 450, 45, 545);
  const path = m.path([[443, 158], [482, 148], [532, 160], [575, 196], [603, 250], [613, 320], [598, 390], [562, 440], [510, 464], [472, 461], [443, 445]]);
  return model('buyuk', 'plain', m, [{ path, radius: m.r(17), depth: 1.35 }], { print: area(m.height, 0.12, 0.12) });
}

function sihirli(): MugModel {
  const m = measure(28, 442, 57, 498);
  const path = m.path([[436, 128], [468, 116], [520, 120], [568, 145], [603, 190], [616, 262], [603, 325], [574, 374], [524, 409], [470, 424], [436, 420]]);
  return model('sihirli', 'magic', m, [{ path, radius: m.r(19), depth: 1.15 }], { print: area(m.height, 0.12, 0.12) });
}

function tabakli(): MugModel {
  // Fotoğrafta kulp solda; ölçüler eksene göre aynalanır.
  const m = measure(150, 453, 59, 370);
  const path = m.path([[153, 124], [112, 114], [78, 110], [60, 116], [54, 134], [60, 162], [80, 204], [100, 236], [118, 256], [153, 276]]);
  return model('tabakli', 'saucer', m, [{ path, radius: m.r(12), depth: 1.35 }], {
    saucer: { radius: 1.0, height: 0.17, seat: 0.08 },
    colors: { siyah: '#0C0C0D', lacivert: '#10143C', turuncu: '#D2451C' },
  });
}

function porselen(): MugModel {
  const m = measure(25, 488, 60, 520);
  const path = m.path([[481, 160], [528, 146], [585, 151], [629, 180], [647, 230], [634, 288], [595, 338], [542, 380], [481, 418]]);
  return model('porselen', 'accent', m, [{ path, radius: m.r(23), depth: 1.15, from: 0.09, to: 0.09 }], {
    colors: { ...PORCELAIN, turuncu: '#E24010' }, base: { radius: 0.43, foot: 0.004, rise: 0.09 }, print: area(m.height, 0.13),
  });
}

function motto(): MugModel {
  const m = measure(60, 490, 78, 405);
  const path = m.path([[487, 178], [526, 151], [575, 147], [622, 170], [651, 213], [653, 258], [632, 298], [590, 324], [538, 325], [487, 300]]);
  return model('motto', 'accent', m, [{ path, radius: m.r(19), depth: 1.15 }], {
    colors: { ...PORCELAIN, 'kırmızı': '#EC2216', mavi: '#2B93DC' }, base: { radius: 0.44, foot: 0.004, rise: 0.07 }, print: area(m.height, 0.12),
  });
}

/**
 * Afilli: köşeli yamuk kulp; ağzın hemen altından düze yakın çıkar, dış kenarı aşağı doğru dışa açılır,
 * alt kolu çapraz gövdeye döner. Ölçüler 800×800 ürün fotoğrafından (uhfzycwki1qy9l4mgbkn), gövde 151–567 px.
 */
function afilli(): MugModel {
  const m = measure(151, 567, 205, 603);
  const path = m.path([
    [566, 262], [600, 256], [635, 254], [655, 258], [666, 272], [674, 300], [684, 340], [693, 380],
    [696, 404], [688, 422], [665, 432], [630, 444], [598, 455], [566, 466],
  ]);
  return model('afilli', 'accent', m, [{ path, radius: m.r(19), depth: 1.3, to: 0.05 }], { print: area(m.height, 0.12) });
}

/**
 * Elegance: üst üste konabilen fincan. Üstte düz silindir; alt üçte birde dışa taşan bir basamak,
 * altında tabana doğru daralan koni. Kulp gövdenin üst yarısında tam bir halka.
 * Ölçüler 1220×1125 ürün fotoğrafından (gefnu17zlwqgilufcvea).
 */
function elegance(): MugModel {
  const m = measure(299, 805, 387, 825);
  const ring = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [884 + 98 * Math.cos(a), 554 + 98 * Math.sin(a)];
  };
  // Halka gövdeye boyunsuz oturur: sol yayı gövdenin içinde kalır (uçlar ±170°, eksenden ~0.465).
  const path = m.path([-170, -145, -120, -90, -60, -30, 0, 30, 60, 90, 120, 145, 170].map(ring), 'none');
  const step = m.r(825 - 688);
  return model('elegance', 'plain', m, [{ path, radius: m.r(27), depth: 1.3 }], {
    base: { radius: 0.3, foot: 0.008, rise: step },
    profile: [
      [0.3, 0.008], [0.31, 0.02], [0.322, 0.05], [0.358, 0.09], [0.39, 0.13], [0.41, 0.18], [0.418, 0.22],
      [0.42, step - 0.035], [0.43, step - 0.02], [0.462, step - 0.008], [0.488, step - 0.003], [0.497, step + 0.004], [0.5, step + 0.02],
    ],
    print: area(m.height, step + 0.04, 0.08),
  });
}

/**
 * Bella: uzun düz gövdeli porselen kupa; taban yuvarlanarak daralır. Kulp iri ve kalın, D biçiminde,
 * ağzın hemen altından tabana yakın yere iner. Ölçüler 1220×1403 ürün fotoğrafından (bkc1qjgud0pwds0jgedh).
 */
function bella(): MugModel {
  const m = measure(227, 847, 335, 1040);
  const path = m.path([
    [847, 438], [900, 432], [960, 440], [1020, 465], [1060, 505], [1080, 550], [1088, 610],
    [1084, 670], [1070, 720], [1045, 765], [1005, 800], [955, 818], [900, 818], [847, 815],
  ]);
  return model('bella', 'plain', m, [{ path, radius: m.r(32), depth: 1.05 }], {
    base: { radius: 0.31, foot: 0.006, rise: 0.2 },
    profile: [[0.31, 0.006], [0.33, 0.016], [0.382, 0.048], [0.429, 0.081], [0.465, 0.129], [0.485, 0.177], [0.496, 0.226], [0.5, 0.26]],
    print: area(m.height, 0.22, 0.1),
  });
}

const SET_COLORS: Record<string, string> = { siyah: '#141416', 'kırmızı': '#E3231A' };

/** T kulplu fincan takımı: yatay sap ve dikey tutamak; kulp ve tabak renkli. */
/**
 * Ölçüler 1120×873 ürün fotoğrafından (shiylkkso5oezgfnauwz): gövde 353–767 px; fincan çapından biraz yüksek.
 * Sap gövdenin ortasının biraz üstünden çıkar; tutamak ağız hizasından tabağa yakın yere iner.
 */
function takim(): MugModel {
  const m = measure(353, 767, 190, 620);
  return model('takim', 'set', m, [
    { path: m.path([[767, 390], [830, 390], [900, 390]], 'start'), radius: m.r(34), depth: 1, from: 0.3 },
    { path: m.path([[910, 242], [910, 390], [910, 560]], 'none'), radius: m.r(33), depth: 1, caps: true },
  ], { saucer: { radius: 0.99, height: 0.12, seat: 0.055 }, colors: SET_COLORS });
}

/**
 * Fincan seti: çapı kadar yüksek düz fincan; kulp üstte yataya yakın çıkar, dışta kıvrılıp aşağı ve içe iner
 * (kulak biçimi). Tabak ince ve sığ. Kulp ve tabak renkli.
 * Ölçüler 1176×1043 ürün fotoğrafından (fjs64jqf7zyboa39neuq); gövde 354–786 px, yükseklik bakış açısı düzeltilerek.
 */
function set(): MugModel {
  // Yandan çekilmiş ürün fotoğrafı (1043 px genişlik): gövde 462–805 px, ağız 440, taban 790.
  const m = measure(462, 805, 440, 790);
  const path = m.path([
    [815, 492], [860, 486], [900, 488], [925, 500], [935, 520], [932, 550], [920, 590],
    [900, 630], [875, 668], [848, 695], [815, 708],
  ]);
  // Kulbun oturduğu beyaz pabuçlar: gövde renginde kısa çıkıntılar.
  const lug = (y: number): Tube => ({ path: m.path([[808, y - 16], [808, y], [808, y + 16]], 'none'), radius: m.r(13), depth: 1.7, plain: true, caps: true });
  return model('set', 'set', m, [{ path, radius: m.r(16), depth: 1.25 }, lug(496), lug(706)], {
    saucer: { radius: 0.97, height: 0.12, seat: 0.055 }, colors: SET_COLORS, print: area(m.height, 0.12, 0.1),
  });
}

/**
 * Halka Kulplu Kupa: düz beyaz gövde, yanında tam daire kulp. Kulbun dış yarısı renkli (siyah, kırmızı, mavi),
 * gövdeye bakan yarısı beyaz. Ölçüler 1500×1500 ürün fotoğrafından (naoojzuxybfljfpcvpgz): gövde 226–845 px,
 * halka merkezi (1083, 966), orta çizgi yarıçapı 224 px, kalınlığı 81 px.
 */
function halka(): MugModel {
  const m = measure(226, 845, 672, 1255);
  const ring: [number, number][] = [];
  for (let deg = -180; deg <= 180; deg += 20) {
    const a = (deg * Math.PI) / 180;
    ring.push([1083 + 224 * Math.cos(a), 966 + 224 * Math.sin(a)]);
  }
  // Renk tepeden (-85°) dibe (90°) dış yarıda; yol -180°'den başlar.
  return model('halka', 'set', m, [{ path: m.path(ring, 'none'), radius: m.r(40), depth: 1, from: 95 / 360, to: 90 / 360 }], {
    base: { radius: 0.4, foot: 0.004, rise: 0.09 }, print: area(m.height, 0.11, 0.08),
  });
}

/**
 * Karizma: beyaz gövde, siyah iç yüzey, siyah kulp ve gövdeden biraz içeri çekilmiş siyah alt bant.
 * Ölçü 1500 px ürün fotoğrafından: gövde çapı 840 px, gövde 318→1270 px arası (rim merkezi → taban merkezi).
 */
function karizma(): MugModel {
  const m = measure(490, 1330, 318, 1270);
  const path = m.path([[455, 421], [400, 421], [330, 425], [265, 445], [215, 490], [180, 560], [163, 640], [170, 720], [195, 772], [240, 800], [300, 812], [455, 815]]);
  return model('karizma', 'accent', m, [{ path, radius: m.r(41), depth: 1 }], {
    dimples: true,
    colors: { siyah: '#141414' },
    defaultColor: 'siyah',
    base: { radius: 0.3, foot: 0.006, rise: 0.33 },
    profile: [[0.3, 0.006], [0.335, 0.02], [0.372, 0.06], [0.39, 0.107], [0.4, 0.155], [0.41, 0.2], [0.421, 0.248], [0.433, 0.295], [0.44, 0.325], [0.5, 0.345]],
    band: 0.33,
    print: area(m.height, 0.37, 0.08),
  });
}

/**
 * Emaye kupa: düz gövde, beyaz dış yüzey, siyah iç yüzey ve siyah kulp (Teknofinal SKUPA40SI-1: 9 cm çap, 8 cm yükseklik).
 * Ölçü 900 px ürün fotoğrafından: gövde 100→1000 px (rim üstü 100 px), taban 900 px.
 */
function emaye(): MugModel {
  // Düz duvarlı silindir: alt kenarı yuvarlak, ağza kadar dik iner (ekran görüntüsü işaretleri). Kulp D biçiminde.
  const m = measure(100, 1000, 100, 901);
  const path = m.path([[1000, 253], [1100, 253], [1170, 275], [1205, 330], [1211, 430], [1200, 560], [1170, 670], [1100, 721], [1000, 721]]);
  // Alt köşe: taban yarıçapından (0.4) gövde duvarına (0.5) yuvarlak geçiş.
  const foot: [number, number][] = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return [0.4 + 0.1 * Math.sin(a), 0.006 + 0.114 * (1 - Math.cos(a))];
  });
  const wallTop = m.height - 0.021;
  return model('emaye', 'set', m, [{ path, radius: m.r(36), depth: 1 }], {
    ring: true,
    colors: { siyah: '#141414' },
    defaultColor: 'siyah',
    base: { radius: 0.4, foot: 0.006, rise: 0.1 },
    profile: [...foot, [0.5, wallTop]],
  });
}

/**
 * Gerçek ölçüler (cm). Kaynak çoğunlukla tedarikçinin (Teknofinal) ürün açıklamasıdır; tedarikçide karşılığı
 * olmayanlarda kendi katalog açıklamamız. `print` tedarikçinin verdiği baskı ebadıdır (yükseklik × kupayı saran
 * toplam en); yoksa fotoğraftan ölçülen alan korunur. Ölçüler yaklaşıktır, partiden partiye değişebilir.
 */
export interface RealSize {
  height: number;
  diameter: number;
  print?: { width: number; height: number };
  /** Tedarikçi ürünü ve kodu ya da "katalog". */
  source: string;
}

export const REAL_SIZES: Partial<Record<MugModelId, RealSize>> = {
  luks: { height: 7.5, diameter: 8, print: { width: 20, height: 6.5 }, source: 'Bayi açıklaması: Lüks Kupa 7,5 × 8 cm, baskı 6,5 × 20 cm' },
  kahve: { height: 5.5, diameter: 8, print: { width: 20, height: 4.5 }, source: 'tahmini: kaynak yok, aynı çaptaki kupaların eni ve gövde boyu' },
  latte: { height: 7.5, diameter: 8, print: { width: 20, height: 6.5 }, source: 'tahmini: kaynak yok, aynı ölçüdeki Lüks Kupa ve T Latte (6,5 × 20 cm)' },
  pro: { height: 9.5, diameter: 8, print: { width: 20, height: 5.5 }, source: 'Yaprak Seramik Pro Kupa (9,5 cm, ağız çapı 8 cm, 300 ml); en 20 cm, yükseklik renkli alt bandın üstündeki beyaz kısım' },
  seramik: { height: 7.5, diameter: 8, print: { width: 20, height: 6.5 }, source: 'tahmini: kaynak yok, aynı ölçüdeki Lüks Kupa (6,5 × 20 cm)' },
  karizma: { height: 9.5, diameter: 8, print: { width: 20, height: 6 }, source: 'Bayi açıklaması: Karizma Sapı ve İçi Siyah Kupa KSAN202' },
  buyuk: { height: 9.5, diameter: 8, print: { width: 20, height: 8.5 }, source: 'Teknofinal Promosyon Beyaz Porselen Kupa' },
  sihirli: { height: 9.5, diameter: 8, print: { width: 20, height: 8.5 }, source: 'Teknofinal Siyah Sihirli Parlak Porselen Kupa' },
  tabakli: { height: 5.7, diameter: 5.4, print: { width: 13, height: 5.5 }, source: 'Teknofinal Tekli Türk Kahvesi Fincanı YPS-88' },
  porselen: { height: 6.8, diameter: 7, print: { width: 17, height: 6 }, source: 'Teknofinal Nescafe Fincanı SKUPA23' },
  motto: { height: 6, diameter: 8, print: { width: 20, height: 5 }, source: 'Teknofinal Motto Fincan SKUPA44' },
  afilli: { height: 7.5, diameter: 8, print: { width: 20, height: 6.5 }, source: 'Teknofinal Afilli Porselen Kupa SKUPA42' },
  elegance: { height: 6.8, diameter: 7, print: { width: 18, height: 4.5 }, source: 'Teknofinal Elegance Kahve Fincanı' },
  bella: { height: 9.5, diameter: 8, print: { width: 20, height: 8.5 }, source: 'Teknofinal Bella Porselen Kupa SKUPA39' },
  takim: { height: 6, diameter: 5.5, print: { width: 13, height: 5.5 }, source: 'Teknofinal T Kulplu Türk Kahvesi Fincan Takımı' },
  set: { height: 6, diameter: 5.5, print: { width: 13, height: 5.5 }, source: 'Teknofinal Türk Kahvesi Fincan Takımı 6\'lı' },
  halka: { height: 7.5, diameter: 8, print: { width: 20, height: 6 }, source: 'Teknofinal Halka Kulplu Kupa (yükseklik katalogdan)' },
  emaye: { height: 8, diameter: 9, print: { width: 20, height: 5 }, source: 'Teknofinal Siyah Enamel Kupa SKUPA40SI' },
};

/** Ağız dudağından baskıya bırakılan en az boşluk (çapa oran). */
const RIM = 0.055;

/**
 * Fotoğraftan ölçülen modeli gerçek ölçüye getirir: boy / çap oranı ve baskı alanı. Kulp, taban ve bant yükseklikleri
 * aynı oranla esner. Baskı alanının eni iki yüze bölünür (yüz başına toplam enin yarısı); yüksekliği gövdenin düz
 * duvarına sığmazsa sığacak kadar kısaltılır ve gövdede ortalanır.
 */
export function fitToSize(m: MugModel, size: RealSize | undefined): MugModel {
  if (!size) return m;
  const height = size.height / size.diameter;
  const k = height / m.height;
  const y = (points: [number, number][]) => points.map(([px, py]): [number, number] => [px, py * k]);
  const base = { ...m.base, rise: m.base.rise * k };
  const band = m.band === undefined ? undefined : m.band * k;
  // Kayan nokta payı: alt sınır bant / taban yüksekliğinin hemen üstü.
  const low = (band ?? base.rise) + 1e-6;
  const high = height - RIM;
  let angle = m.print.angle;
  let printHeight = m.print.height * k;
  if (size.print) {
    angle = size.print.width / size.diameter;
    printHeight = size.print.height / size.diameter;
  }
  printHeight = Math.min(printHeight, high - low);
  const center = size.print ? height / 2 : m.print.centerY * k;
  const centerY = Math.min(Math.max(center, low + printHeight / 2), high - printHeight / 2);
  return {
    ...m,
    height,
    base,
    band,
    profile: m.profile && y(m.profile),
    tubes: m.tubes.map((t) => ({ ...t, path: y(t.path) })),
    print: { angle, height: printHeight, centerY },
    size,
  };
}

const MEASURED: Record<MugModelId, MugModel> = {
  luks, kahve: kahve(), latte: latte(), pro: pro(), seramik: seramik(), buyuk: buyuk(), sihirli: sihirli(),
  tabakli: tabakli(), porselen: porselen(), motto: motto(), afilli: afilli(),
  elegance: elegance(), bella: bella(), takim: takim(), set: set(), halka: halka(), karizma: karizma(), emaye: emaye(),
};

export const MUG_MODELS = Object.fromEntries(
  Object.entries(MEASURED).map(([id, m]) => [id, fitToSize(m, REAL_SIZES[id as MugModelId])]),
) as Record<MugModelId, MugModel>;

/** Ürün ya da bardak adının başı → model. */
const NAMES: [string, MugModelId][] = [
  ['luks kupa', 'luks'],
  ['pro kupa', 'pro'],
  ['seramik kahve fincani', 'seramik'],
  ['sihirli kupa', 'sihirli'],
  ['tabakli kahve fincani', 'tabakli'],
  ['porselen kahve fincani', 'porselen'],
  ['porselen motto fincan', 'motto'],
  ['afilli porselen kupa', 'afilli'],
  ['elegance beyaz kahve fincani', 'elegance'],
  ['bella porselen kupa', 'bella'],
  ['kahve fincan takimi', 'takim'],
  ['kahve fincan seti', 'set'],
  ['halka kulplu kupa', 'halka'],
  ['karizma kupa', 'karizma'],
  ['emaye kupa', 'emaye'],
  ['buyuk beyaz kupa', 'buyuk'],
  ['latte fincani', 'latte'],
  ['kahve fincani', 'kahve'],
];

const PLAIN_LETTERS: Record<string, string> = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };

/** Ürün ya da konfigüratör bardağı için üç boyutlu model (tanınmayan kupada null). */
export function mugModelFor(title: string): MugModel | null {
  const name = title.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => PLAIN_LETTERS[c]).replace(/\s+/g, ' ').trim();
  const found = NAMES.find(([start]) => name.startsWith(start));
  return found ? MUG_MODELS[found[1]] : null;
}

/** Baskı şablonunun piksel boyutu: yay uzunluğu / yükseklik oranını korur. */
export function printSize(m: MugModel, width = 1200) {
  const arc = m.radius * m.print.angle;
  return { width, height: Math.round((width * m.print.height) / arc) };
}

/** Sepete kaydedilen kupa görüntüsünün zemini. */
export const SNAPSHOT_BACKGROUND = '#EFEFEC';

/** Hazır desen kupaya bu yerleşimle basılmış gösterilir. */
export const READY_PLACEMENT = { x: 0, y: 0, scale: 0.8, rotate: 0 };

/** Sihirli Kupa'nın soğukken dış rengi. */
export const MAGIC_COLD = '#161618';

export interface MugColors { body: string; inner: string; handle: string; band: string; saucer: string }

const CREAM = { body: '#EFEADF', inner: '#E6DECD' };
const WHITE = { body: '#E9ECEE', inner: '#E2E6E8' };

const all = (c: { body: string; inner: string }): MugColors => ({ ...c, handle: c.body, band: c.body, saucer: c.body });

/** Renk seçicideki yuvarlağın rengi: kupada o adla boyanan parça. */
export function swatchColor(m: MugModel | null, name: string): string {
  const key = name.trim().toLocaleLowerCase('tr-TR');
  if (key === 'beyaz') return '#FFFFFF';
  if (key === 'transparan') return '#E7E3D6';
  return m?.colors[key] ?? PORCELAIN[key] ?? CREAMWARE[key] ?? '#FFFFFF';
}

/** Katalogdaki renk adından kupa renkleri; bilinmeyen ve "Beyaz" düz beyazdır. */
export function mugPalette(m: MugModel, color?: string): MugColors {
  const key = (color || m.defaultColor || '').trim().toLocaleLowerCase('tr-TR');
  if (key === 'transparan') return { ...all(CREAM), handle: '#F4F1E9' };
  const hex = m.colors[key];
  if (!hex || m.finish === 'plain' || m.finish === 'magic') return all(WHITE);
  // Pastel renklerde kupanın tamamı boyalıdır.
  if (key.includes('pastel')) return all({ body: hex, inner: hex });
  switch (m.finish) {
    case 'handle': return { ...all(CREAM), handle: hex };
    case 'band': return { ...all(CREAM), band: hex };
    // Alt bantlı aksan (Karizma): iç yüzey, kulp ve alt bant aynı renk; gövde beyaz.
    case 'accent': return { ...all(WHITE), inner: hex, handle: hex, band: m.band ? hex : WHITE.body };
    case 'set': return { ...all(WHITE), handle: hex, saucer: hex, band: m.ring ? hex : WHITE.body };
    default: return { ...all(WHITE), saucer: hex };
  }
}
