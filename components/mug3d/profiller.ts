/**
 * Her kupanın döner yüzey çizgileri (ayak, gövde, ağız dudağı, iç yüzey, tabak), ürün fotoğraflarından.
 * Birim: gövde çapı = 1; yükseklikler gerçek ölçüye getirilmiş modelin yüksekliğindedir (x: eksenden uzaklık,
 * y: tabandan yükseklik). Kulplar Blender'da modellenir (tools/kupa-model).
 */
import type { MugModel, MugModelId } from '@/lib/mug3d';

export type Point = [number, number];

/** Et kalınlığı: 8 cm çapta yaklaşık 3 mm. */
const WALL = 0.036;

/** Catmull-Rom ile yumuşatılmış çizgi. */
export function smooth(points: Point[], steps = 5): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, points.length - 1)]];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const at = (k: 0 | 1) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t
        + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Daire yayı (derece; 0° dışa, 90° yukarı). */
function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 12): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** Düz tabanlı kupa: hafif çukur taban, sırsız ince ayak halkası ve `corner` yarıçaplı alt köşe. */
function flatFoot(corner: number): Point[] {
  const edge = 0.5 - corner;
  return [[0.001, 0.012], [edge - 0.045, 0.012], [edge - 0.028, 0.001], [edge - 0.006, 0], ...arc(edge, corner + 0.003, corner, -84, 0, 14)];
}

/** Ayağın üstünden ağza: `foot`un son noktası gövde duvarındadır (r = 0.5). */
interface Spec {
  /** Taban merkezinden gövde duvarına dış çizgi. */
  foot: Point[];
  /** İç yüzey: tabanın yüksekliği ve alt köşesi. */
  floor: number;
  round: number;
  /** Ağız dudağında dış rengin bittiği açı (90 tepe). */
  split?: number;
  /** Basamaklı gövdede iç duvarın izlediği noktalar (alttan üste, r = dış çizgi − et). */
  inside?: Point[];
  /** Ağzın altında dışa açılan dudak (emaye). */
  flare?: number;
}

const flat = (corner: number, extra: Partial<Spec> = {}): Spec => ({ foot: flatFoot(corner), floor: 0.06, round: Math.max(corner, 0.045), ...extra });


const SPECS: Record<Exclude<MugModelId, 'latte'>, Spec> = {
  luks: flat(0.036),
  kahve: flat(0.055),
  pro: {
    foot: [...smooth([[0.001, 0.02], [0.2, 0.02], [0.31, 0.016], [0.335, 0.001], [0.362, 0], [0.378, 0.012], [0.384, 0.04]]),
      ...smooth([[0.392, 0.048], [0.425, 0.058], [0.456, 0.08], [0.479, 0.112], [0.493, 0.153], [0.499, 0.2], [0.5, 0.25]])],
    floor: 0.085, round: 0.13,
  },
  seramik: {
    foot: [...smooth([[0.001, 0.018], [0.24, 0.018], [0.33, 0.012], [0.352, 0], [0.372, 0.004], [0.381, 0.02], [0.384, 0.078]]),
      ...smooth([[0.392, 0.09], [0.425, 0.1], [0.462, 0.122], [0.486, 0.154], [0.497, 0.19], [0.5, 0.24]])],
    floor: 0.13, round: 0.1,
  },
  buyuk: flat(0.026),
  sihirli: flat(0.026),
  kalp: flat(0.026),
  kalpbuyuk: flat(0.026),
  // Cam: dibi dolu ve kalın, iç taban geniş yuvarlakla duvara döner.
  cam: flat(0.05, { floor: 0.12, round: 0.12 }),
  tabakli: flat(0.036),
  porselen: flat(0.082, { split: 110 }),
  motto: flat(0.064),
  afilli: flat(0.036, { split: 45 }),
  takim: flat(0.05),
  set: flat(0.05),
  halka: flat(0.045),
  elegance: {
    foot: [[0.001, 0.016], [0.22, 0.016], [0.262, 0.001],
      // Alttaki koni, basamağın oturduğu pah ve yuvarlak omuz; omuzdan ağza duvar hafifçe açılır.
      ...smooth([[0.284, 0.003], [0.312, 0.022], [0.34, 0.06], [0.362, 0.093], [0.385, 0.14], [0.401, 0.188], [0.41, 0.238]]),
      ...smooth([[0.418, 0.249], [0.44, 0.255], [0.461, 0.265], [0.4745, 0.283], [0.4815, 0.31], [0.4833, 0.35]], 4)],
    floor: 0.09, round: 0.1,
    inside: [[0.34, 0.15], [0.37, 0.24], [0.39, 0.3], [0.445, 0.36]],
  },
  bella: {
    foot: [...smooth([[0.001, 0.018], [0.22, 0.018], [0.34, 0.012], [0.37, 0.001], [0.394, 0.002], [0.412, 0.014], [0.431, 0.033], [0.449, 0.058], [0.463, 0.087], [0.47, 0.11]]),
      // Üst üste koyma basamağı.
      ...smooth([[0.475, 0.117], [0.486, 0.121], [0.4905, 0.135], [0.4955, 0.17], [0.499, 0.215], [0.5, 0.25]])],
    floor: 0.1, round: 0.14,
  },
  karizma: {
    foot: [...smooth([[0.001, 0.02], [0.24, 0.02], [0.338, 0.014], [0.362, 0.001], [0.388, 0.006], [0.4, 0.022]]),
      [0.462, 0.336], ...smooth([[0.468, 0.343], [0.486, 0.349], [0.497, 0.36], [0.5, 0.38]], 4)],
    floor: 0.1, round: 0.07, split: 30,
    inside: [[0.355, 0.13], [0.405, 0.32], [0.418, 0.345], [0.464, 0.38]],
  },
  emaye: flat(0.115, { flare: 0.044 }),
  // İnce ayak halkası ve geniş yuvarlak alt köşe; duvar ağza doğru çok hafif açılır.
  elite: {
    foot: [...smooth([[0.001, 0.018], [0.2, 0.018], [0.268, 0.012], [0.29, 0.001], [0.306, 0.003], [0.312, 0.018], [0.312, 0.046]]),
      ...smooth([[0.318, 0.056], [0.355, 0.093], [0.41, 0.153], [0.449, 0.212], [0.469, 0.272], [0.48, 0.33], [0.491, 0.45], [0.497, 0.62], [0.4995, 0.8]])],
    floor: 0.11, round: 0.2, split: 55,
    inside: [[0.3, 0.17], [0.4, 0.25], [0.44, 0.34], [0.458, 0.5]],
  },
  // Alt yarı silikon kılıf (0,98'de küçük bir dudakla biter), üstü seramik.
  termos: {
    foot: [...smooth([[0.001, 0.006], [0.23, 0.006], [0.27, 0], [0.33, 0.008], [0.385, 0.038], [0.425, 0.085], [0.447, 0.145], [0.456, 0.215], [0.459, 0.27]]),
      [0.481, 0.955], [0.4825, 0.972], [0.481, 0.98], [0.4775, 0.983], [0.4795, 0.99], [0.487, 1.35], [0.497, 1.7]],
    floor: 0.1, round: 0.12,
    inside: [[0.36, 0.14], [0.416, 0.3], [0.44, 1.0], [0.457, 1.4]],
  },
};

/** Latte Fincanı: ana sayfa vitrinindeki model ile aynı (components/mug3d/vitrin-scene.ts). */
const LATTE: Spec = {
  foot: smooth([[0.001, 0.016], [0.2, 0.016], [0.315, 0.012], [0.34, 0.001], [0.362, 0.003], [0.379, 0.018], [0.386, 0.038],
    [0.386, 0.052], [0.383, 0.058], [0.394, 0.06], [0.425, 0.068], [0.452, 0.09], [0.472, 0.122], [0.487, 0.16], [0.496, 0.205], [0.5, 0.265], [0.5, 0.3]]),
  floor: 0.078, round: 0.14,
};

export interface BodyProfile {
  /** Dış yüzey: taban merkezinden ağız dudağının renk sınırına. */
  outer: Point[];
  /** İç yüzey: renk sınırından iç taban merkezine. */
  inner: Point[];
  /** Emaye: ağızdaki kıvrık, renkli boncuk. */
  bead?: Point[];
}

export function bodyProfile(model: MugModel): BodyProfile {
  const spec = model.id === 'latte' ? LATTE : SPECS[model.id];
  // Kapaklı termosta gövde kapağın altında biter.
  const h = model.height - (model.lid ?? 0);
  const lip = WALL / 2;
  const flare = spec.flare ?? 0;
  const rimX = model.radius - lip + flare;
  const rimY = h - lip;
  const split = spec.split ?? 90;
  const wallEnd = flare ? smooth([[0.5, h - 0.11], [0.504, h - 0.078], [0.52, h - 0.048], [model.radius + flare, rimY]]) : [[model.radius, rimY] as Point];
  const outer: Point[] = [...spec.foot, ...wallEnd, ...arc(rimX, rimY, lip, 0, split, 10).slice(1)];
  const x = model.radius - WALL;
  const bottom: Point[] = spec.inside
    ? [[0.001, spec.floor], [spec.inside[0][0] - 0.06, spec.floor], ...smooth([[spec.inside[0][0] - 0.02, spec.floor + 0.02], ...spec.inside, [x, spec.inside[spec.inside.length - 1][1] + 0.05]])]
    : [[0.001, spec.floor], ...arc(x - spec.round, spec.floor + spec.round, spec.round, -90, 0, 14)];
  const top: Point[] = flare ? [[x, h - 0.11], [x + 0.012, h - 0.065], [x + flare, rimY]] : [[x, rimY]];
  const inner: Point[] = [...arc(rimX, rimY, lip, split, 180, 14), ...[...bottom, ...top].reverse()];
  const bead = flare ? arc(rimX + 0.004, rimY + 0.002, lip + 0.006, -200, 160, 28) : undefined;
  return { outer, inner, bead };
}

/** Dış duvarın verilen yükseklikteki yarıçapı (daralan gövdede baskı yüzeyi bunu izler). */
export function wallRadius(model: MugModel, y: number): number {
  const { outer } = bodyProfile(model);
  const i = outer.findIndex(([, top]) => top >= y);
  if (i <= 0) return model.radius;
  const [[x0, y0], [x1, y1]] = [outer[i - 1], outer[i]];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1);
}

/** Tabak çizgisi: alttan dış kenara, oradan ortadaki yuvaya. */
export function saucerProfile(model: MugModel): Point[] {
  const { radius: r, height: h, seat } = model.saucer!;
  if (model.id === 'tabakli') {
    // Dik kenarlı tepsi tabak.
    return [[0.001, 0.014], [r * 0.7, 0.014], [r * 0.73, 0], [r * 0.9, 0], ...smooth([[r * 0.955, 0.008], [r * 0.988, 0.03], [r - 0.004, 0.058], [r - 0.012, 0.066], [r, 0.076], [r, h - 0.022]], 4),
      ...smooth([[r - 0.006, h - 0.005], [r - 0.022, h], [r - 0.04, h - 0.006], [r - 0.048, h - 0.025], [r - 0.058, seat + 0.025], [r - 0.08, seat], [r * 0.5, seat - 0.006], [r * 0.43, seat - 0.004], [r * 0.4, seat], [0.001, seat]], 4)];
  }
  return [[0.001, 0.012], ...smooth([[r * 0.5, 0.012], [r * 0.545, 0.001], [r * 0.62, 0], [r * 0.66, 0.012], [r * 0.8, 0.026], [r * 0.92, 0.062], [r * 0.985, h * 0.88],
    [r, h], [r * 0.988, h + 0.008], [r * 0.968, h + 0.004], [r * 0.9, h * 0.68], [r * 0.78, seat * 0.95], [r * 0.64, seat * 0.86], [r * 0.58, seat * 0.9], [r * 0.545, seat * 1.12], [r * 0.52, seat], [r * 0.45, seat * 0.92]], 4), [0.001, seat * 0.92]];
}
