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
}

export interface MugModel {
  id: MugModelId;
  finish: Finish;
  radius: number;
  height: number;
  /** Taban: gövdenin düzleştiği yükseklik (`rise`) baskı alanının alt sınırıdır; çizim components/mug3d/profiller.ts. */
  base: { radius: number; foot: number; rise: number };
  tubes: Tube[];
  /** Baskı alanı: ön yüzü saran açı (radyan), yükseklik ve merkezin tabandan yüksekliği. */
  print: { angle: number; height: number; centerY: number };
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

/**
 * Kulbun orta çizgisi, ürünün temiz stüdyo fotoğrafından (tools/kupa-model): gövdenin sol / sağ kenarı, ağız ve
 * taban elipslerinin merkez yüksekliği (piksel). Yükseklikler modelin kendi boyuna oranlanır; böylece fotoğrafın
 * bakış açısı gövde ölçüsünü ve baskı alanını değiştirmez.
 */
function trace(left: number, right: number, top: number, bottom: number, height: number) {
  const d = right - left;
  const center = (left + right) / 2;
  const at = (x: number, y: number): [number, number] => [Math.abs(x - center) / d, ((bottom - y) / (bottom - top)) * height];
  return {
    r: (px: number) => px / d,
    /** Gövdeye değen uçlar duvarın içine sokulur. */
    path: (points: [number, number][]) => points.map(([x, y], i): [number, number] => {
      const [u, v] = at(x, y);
      return [i === 0 || i === points.length - 1 ? Math.min(u, RADIUS - 0.025) : u, v];
    }),
    /** Ucu açıkta kalan parça (T tutamak). */
    free: (points: [number, number][]) => points.map(([x, y]) => at(x, y)),
    /** Tam halka kulp: `lap` piksel yarıçaplı daire, merkezi fotoğraftaki yerinde. */
    ring: (cx: number, cy: number, lap: number): [number, number][] => {
      const [u, v] = at(cx, cy);
      return Array.from({ length: 25 }, (_, i) => {
        const a = ((-180 + i * 15) * Math.PI) / 180;
        return [u + (lap / d) * Math.cos(a), v - (lap / d) * Math.sin(a)];
      });
    },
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
 * Lüks Kupa: düz silindir gövde, yamuk kulp. Üst kol yatay çıkar, dış üst köşede hafif çıkıntı vardır;
 * dış bacak aşağı doğru dışa açılır, alt köşe yuvarlaktır. Ölçü ürünün yandan çekilmiş referans fotoğrafından
 * (kulp solda): gövde 318–952 px, ağız / taban merkezi 392 / 892 px. Kulbun uçları gövde duvarının içinde biter,
 * kupanın içine taşmaz.
 */
function luksModel(): MugModel {
  const m = measure(318, 952, 392, 892);
  const k = trace(70, 598, 102, 600, m.height);
  const path = k.path([
    [585, 148], [640, 146], [690, 143], [722, 143], [737, 153], [735, 176], [737, 215], [749, 265], [762, 320], [773, 375],
    [780, 420], [776, 455], [760, 478], [730, 492], [690, 500], [645, 505], [585, 510],
  ]);
  return model('luks', 'handle', m, [{ path, radius: k.r(21), depth: 1.45, from: 0.09, to: 0.12 }], {
    base: { radius: 0.44, foot: 0.01, rise: 0.05 },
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
  const k = trace(32, 662, 76, 530, m.height);
  const path = k.path([
    [645, 198], [700, 198], [758, 198], [786, 203], [797, 226], [797, 300], [794, 385], [786, 408], [758, 418], [700, 418], [645, 418],
  ]);
  return model('kahve', 'handle', m, [{ path, radius: k.r(22), depth: 1.15, from: 0.13, to: 0.13 }], {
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
  const k = trace(45, 580, 70, 672, m.height);
  const path = k.path([
    [575, 215], [615, 185], [660, 170], [702, 172], [740, 190], [765, 228], [773, 290], [773, 360], [772, 430], [766, 485],
    [746, 528], [712, 552], [670, 556], [630, 546], [600, 528], [575, 515],
  ]);
  return model('pro', 'band', m, [{ path, radius: k.r(20), depth: 1.15 }], {
    cream: true,
    colors: { ...CREAMWARE, 'koyu yeşil': '#17302E', 'yeşil': '#54A04A', 'sarı': '#F0CD02', turuncu: '#E85A14' },
    base: { radius: 0.32, foot: 0.045, rise: 0.3 },
    band: 0.43,
    print: area(m.height, 0.47, 0.08),
  });
}

function seramik(): MugModel {
  const m = measure(210, 450, 42, 278);
  const k = trace(40, 678, 72, 662, m.height);
  const path = k.path([[660, 225], [700, 220], [750, 228], [795, 252], [823, 288], [832, 335], [822, 385], [792, 425], [748, 450], [700, 458], [660, 458]]);
  return model('seramik', 'plain', m, [{ path, radius: k.r(25), depth: 1.1 }], {
    base: { radius: 0.4, foot: 0.06, rise: 0.17 }, print: area(m.height, 0.19),
  });
}

/** Büyük Beyaz Kupa ile Sihirli Kupa aynı kalıpta, kulpları C biçiminde. */
function buyuk(): MugModel {
  const m = measure(25, 450, 45, 545);
  const k = trace(46, 615, 72, 745, m.height);
  const path = k.path([
    [600, 188], [640, 168], [690, 160], [735, 168], [778, 195], [810, 238], [827, 295], [832, 362], [827, 428], [808, 490],
    [772, 540], [722, 575], [672, 582], [634, 570], [600, 548],
  ]);
  return model('buyuk', 'plain', m, [{ path, radius: k.r(23), depth: 1.25 }], { print: area(m.height, 0.12, 0.12) });
}

function sihirli(): MugModel {
  const m = measure(28, 442, 57, 498);
  const k = trace(55, 562, 75, 632, m.height);
  const path = k.path([
    [548, 190], [585, 170], [630, 163], [680, 169], [722, 190], [756, 228], [774, 280], [778, 345], [768, 418], [744, 475],
    [703, 515], [655, 533], [612, 530], [575, 505], [548, 478],
  ]);
  return model('sihirli', 'magic', m, [{ path, radius: k.r(21), depth: 1.15 }], { print: area(m.height, 0.12, 0.12) });
}

function tabakli(): MugModel {
  // Fotoğrafta kulp solda; ölçüler eksene göre aynalanır.
  const m = measure(150, 453, 59, 370);
  const k = trace(188, 583, 78, 495, m.height);
  const path = k.path([[200, 175], [165, 154], [128, 142], [98, 140], [78, 149], [68, 170], [68, 205], [76, 245], [92, 285], [116, 320], [146, 346], [175, 362], [200, 380]]);
  return model('tabakli', 'saucer', m, [{ path, radius: k.r(13), depth: 1.5 }], {
    saucer: { radius: 1.0, height: 0.17, seat: 0.08 },
    colors: { siyah: '#0C0C0D', lacivert: '#10143C', turuncu: '#D2451C' },
  });
}

function porselen(): MugModel {
  const m = measure(25, 488, 60, 520);
  const k = trace(35, 628, 78, 677, m.height);
  const path = k.path([[612, 205], [660, 190], [718, 188], [774, 204], [818, 240], [842, 290], [843, 338], [825, 390], [790, 434], [742, 474], [690, 506], [648, 525], [612, 538]]);
  return model('porselen', 'accent', m, [{ path, radius: k.r(29), depth: 1.05, from: 0.08, to: 0.09 }], {
    colors: { ...PORCELAIN, turuncu: '#E24010' }, base: { radius: 0.43, foot: 0.004, rise: 0.09 }, print: area(m.height, 0.13),
  });
}

function motto(): MugModel {
  const m = measure(60, 490, 78, 405);
  const k = trace(78, 635, 98, 520, m.height);
  const path = k.path([[618, 196], [660, 192], [702, 188], [748, 194], [792, 214], [826, 247], [841, 292], [838, 336], [819, 375], [784, 405], [740, 418], [694, 413], [652, 396], [618, 378]]);
  return model('motto', 'accent', m, [{ path, radius: k.r(26), depth: 1.1 }], {
    colors: { ...PORCELAIN, 'kırmızı': '#EC2216', mavi: '#2B93DC' }, base: { radius: 0.44, foot: 0.004, rise: 0.07 }, print: area(m.height, 0.12),
  });
}

/**
 * Afilli: köşeli yamuk kulp; ağzın hemen altından düze yakın çıkar, dış kenarı aşağı doğru dışa açılır,
 * alt kolu çapraz gövdeye döner. Ölçüler 800×800 ürün fotoğrafından (uhfzycwki1qy9l4mgbkn), gövde 151–567 px.
 */
function afilli(): MugModel {
  const m = measure(151, 567, 205, 603);
  const k = trace(150, 650, 50, 540, m.height);
  const path = k.path([
    [635, 138], [665, 123], [700, 118], [730, 125], [755, 150], [775, 196], [793, 250], [807, 308], [808, 345], [795, 378],
    [768, 402], [722, 427], [678, 450], [635, 474],
  ]);
  return model('afilli', 'accent', m, [{ path, radius: k.r(19), depth: 1.4 }], { print: area(m.height, 0.12) });
}

/**
 * Elegance: üst üste konabilen fincan. Üstte düz silindir; alt üçte birde dışa taşan bir basamak,
 * altında tabana doğru daralan koni. Kulp gövdenin üst yarısında tam bir halka.
 * Ölçüler 1220×1125 ürün fotoğrafından (gefnu17zlwqgilufcvea).
 */
function elegance(): MugModel {
  const m = measure(299, 805, 387, 825);
  // Halka gövdeye boyunsuz oturur: sol yayı gövde duvarının içinde kalır.
  const k = trace(37, 628, 60, 578, m.height);
  const step = m.r(825 - 688);
  return model('elegance', 'plain', m, [{ path: k.ring(709, 262, 116), radius: k.r(29), depth: 1.2 }], {
    base: { radius: 0.3, foot: 0.008, rise: step },
    print: area(m.height, step + 0.04, 0.08),
  });
}

/**
 * Bella: uzun düz gövdeli porselen kupa; taban yuvarlanarak daralır. Kulp iri ve kalın, D biçiminde,
 * ağzın hemen altından tabana yakın yere iner. Ölçüler 1220×1403 ürün fotoğrafından (bkc1qjgud0pwds0jgedh).
 */
function bella(): MugModel {
  const m = measure(227, 847, 335, 1040);
  const k = trace(37, 572, 80, 672, m.height);
  const path = k.path([[558, 170], [610, 169], [670, 176], [724, 196], [764, 230], [785, 280], [788, 340], [776, 400], [746, 450], [702, 494], [652, 520], [602, 529], [558, 530]]);
  return model('bella', 'plain', m, [{ path, radius: k.r(24), depth: 1.15 }], {
    base: { radius: 0.31, foot: 0.006, rise: 0.2 },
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
  const k = trace(235, 653, 82, 512, m.height);
  return model('takim', 'set', m, [
    { path: [...k.path([[640, 278], [720, 278]]).slice(0, 1), ...k.free([[725, 278], [800, 278]])], radius: k.r(34), depth: 1, from: 0.25 },
    { path: k.free([[805, 130], [805, 278], [805, 417]]), radius: k.r(33), depth: 1, caps: true },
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
  const k = trace(240, 667, 95, 522, m.height);
  const path = k.path([[652, 192], [698, 166], [745, 149], [790, 148], [823, 163], [842, 196], [840, 236], [822, 286], [791, 336], [752, 384], [710, 421], [652, 456]]);
  return model('set', 'set', m, [{ path, radius: k.r(19), depth: 1.15, from: 0.08, to: 0.09 }], {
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
  const k = trace(15, 483, 49, 497, m.height);
  // Renk tepeden (-90°) dibe (90°) dış yarıda; yol -180°'den başlar.
  return model('halka', 'set', m, [{ path: k.ring(655, 264, 167), radius: k.r(33), depth: 1, from: 0.25, to: 0.25 }], {
    base: { radius: 0.4, foot: 0.004, rise: 0.09 }, print: area(m.height, 0.11, 0.08),
  });
}

/**
 * Karizma: beyaz gövde, siyah iç yüzey, siyah kulp ve gövdeden biraz içeri çekilmiş siyah alt bant.
 * Ölçü 1500 px ürün fotoğrafından: gövde çapı 840 px, gövde 318→1270 px arası (rim merkezi → taban merkezi).
 */
function karizma(): MugModel {
  const m = measure(490, 1330, 318, 1270);
  const k = trace(291, 853, 98, 710, m.height);
  const path = k.path([[305, 172], [250, 171], [200, 171], [150, 179], [106, 201], [77, 240], [68, 300], [74, 360], [96, 410], [136, 448], [185, 468], [240, 475], [305, 478]]);
  return model('karizma', 'accent', m, [{ path, radius: k.r(28), depth: 1.05, from: 0.08, to: 0.08 }], {
    dimples: true,
    colors: { siyah: '#141414' },
    defaultColor: 'siyah',
    base: { radius: 0.3, foot: 0.006, rise: 0.33 },
    band: 0.33,
    print: area(m.height, 0.37, 0.08),
  });
}

/**
 * Emaye kupa: düz gövde, beyaz dış yüzey, siyah iç yüzey ve siyah kulp (Teknofinal SKUPA40SI-1: 9 cm çap, 8 cm yükseklik).
 * Ölçü 900 px ürün fotoğrafından: gövde 100→1000 px (rim üstü 100 px), taban 900 px.
 */
function emaye(): MugModel {
  // Düz duvarlı silindir: alt kenarı yuvarlak, ağzı dışa kıvrık. Kulp D biçiminde.
  const m = measure(100, 1000, 100, 901);
  const k = trace(93, 635, 112, 632, m.height);
  const path = k.path([[622, 228], [670, 226], [720, 226], [765, 235], [800, 259], [820, 295], [826, 345], [820, 395], [800, 440], [764, 475], [715, 500], [665, 511], [622, 516]]);
  return model('emaye', 'set', m, [{ path, radius: k.r(21), depth: 1.15, from: 0.1, to: 0.1 }], {
    ring: true,
    colors: { siyah: '#141414' },
    defaultColor: 'siyah',
    base: { radius: 0.4, foot: 0.006, rise: 0.1 },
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

/** Kulbun Blender modeli (tools/kupa-model); Latte'ninki ana sayfa vitriniyle ortaktır. */
export const handleFile = (m: MugModel) => (m.id === 'latte' ? '/vitrin/latte/latte-kulp.glb' : `/mug3d/${m.id}.glb`);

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
