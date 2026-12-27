// Kupa ve kamera hareketleri: her biri "sahnenin şu anında kupa nerede" sorusunu yanıtlar (saf, testli).
// Birim: gövde çapı 1. `turn` π iken ön yüz karşıdadır, 0 iken arka yüz (components/mug3d/scene.ts).
import type { MoveId } from './model';
import type { Beat, Voice } from './ritim';
import { CLINK } from './imza';

export interface Actor {
  /** Kaçıncı kupa (0 asıl kupa). */
  mug: number;
  x: number; y: number; z: number;
  turn: number;
  /** Öne eğilme ve yana yatma (kupanın ortası etrafında). */
  rx: number; rz: number;
  scale: number;
  /** Tabanından ezilme / uzama (yoksa 1): en ve boy. */
  sx?: number; sy?: number;
}

export interface Camera {
  /** Yukarıdan bakma açısı. */
  tilt: number;
  zoom: number;
  /** Bakılan noktanın kayması (kupa birimiyle). */
  x: number; y: number;
  roll: number;
  /** Görüş açısı (derece). */
  fov: number;
  /** Kadraja sığacak yarı genişlik / yarı yükseklik; verilmezse tek kupa. */
  halfWidth?: number; halfHeight?: number;
}

export interface Frame {
  actors: Actor[];
  camera: Camera;
  /** Baskının görünürlüğü (sihirli kupada ısı). */
  print: number;
  /** 1: ışıklar kapalı, yalnız kenar ışığı. */
  dark?: number;
  /** Kupayı kulpsuz yanından tutan el; `away` 0 kavramış, 1 kadrajdan çıkmış. */
  hand?: { away: number };
}

export interface MoveContext {
  /** Sahnedeki yer 0–1, geçen saniye ve sahnenin uzunluğu. */
  p: number; sec: number; len: number;
  beat: Beat;
  /** Sahne başından beri geçen vuruş sayısı. */
  count: number;
  /** Müziğe tepki 0–1. */
  power: number;
  /** Arka yüzde baskı var mı. */
  back: boolean;
  /** Sahnedeki kupa sayısı. */
  mugs: number;
  /** Kadrajın en / boy oranı. */
  aspect: number;
  /** Kulp dahil yarı genişlik ve boy. */
  half: number; height: number;
  /** Sesin `dt` saniye önceki / sonraki hali. */
  at?: (dt: number) => Beat;
}

export const FRONT = Math.PI;
export const BASE_FOV = 18;
const TAU = Math.PI * 2;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** p'nin [a, b] aralığındaki yeri. */
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const out = (t: number) => 1 - (1 - t) ** 3;
export const outExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
export const outBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const bounce = (t: number) => {
  const n = 7.5625;
  if (t < 1 / 2.75) return n * t * t;
  if (t < 2 / 2.75) return n * (t - 1.5 / 2.75) ** 2 + 0.75;
  if (t < 2.5 / 2.75) return n * (t - 2.25 / 2.75) ** 2 + 0.9375;
  return n * (t - 2.625 / 2.75) ** 2 + 0.984375;
};

const actor = (a: Partial<Actor> = {}): Actor => ({ mug: 0, x: 0, y: 0, z: 0, turn: FRONT, rx: 0, rz: 0, scale: 1, ...a });
const camera = (c: Partial<Camera> = {}): Camera => ({ tilt: 0.2, zoom: 1, x: 0, y: 0, roll: 0, fov: BASE_FOV, ...c });
const one = (a: Partial<Actor>, c: Partial<Camera> = {}, print = 1): Frame => ({ actors: [actor(a)], camera: camera(c), print });

/** Vuruştan vuruşa hareketin sınırı: tempo yüksekse çok hızlı savrulmasın. */
const hop = (c: MoveContext) => Math.sin(Math.PI * c.beat.phase) * (0.35 + 0.65 * c.beat.energy);
const clampOne = (v: number) => Math.max(-1, Math.min(1, v));
/** Sesin vurduğu anda yere değen sıçrama (0–1): uzun aralıkta kupa bekler, vuruşa yetişecek kadar önce kalkar. */
export function leap(v: Voice): number {
  const gap = v.since + v.next; const air = Math.min(0.62, gap);
  if (v.next >= air || air < 0.08) return 0;
  const u = 1 - v.next / air;
  return 4 * u * (1 - u) * Math.min(1, air / 0.45) * (0.35 + 0.65 * v.nextPower);
}
/** Vuruşta ezilip yaylanarak toparlanma: 1 → 0 çevresinde salınır. */
export const spring = (v: Voice) => (v.since > 1 ? 0 : v.power * Math.exp(-v.since * 8) * Math.cos(v.since * 21));
const swing = (count: number) => (count % 2 ? 1 : -1);

const MOVE: Record<Exclude<MoveId, keyof typeof HOOK_MOVE>, (c: MoveContext) => Frame> = {
  kapak: ({ p, sec }) => one({ turn: FRONT + lerp(-0.22, 0.14, smooth(p)), y: 0.015 * Math.sin(sec * 1.6) }, { zoom: lerp(0.94, 1.12, p), tilt: lerp(0.26, 0.14, p) }),
  donus: ({ p }) => one({ turn: FRONT + TAU * smooth(p) }, { zoom: 1 + 0.06 * Math.sin(Math.PI * p), tilt: 0.2 + 0.1 * Math.sin(Math.PI * p) }),
  firil: ({ p }) => { const e = outExpo(clamp(p * 1.15)); return one({ turn: FRONT + TAU * 3 * (e - 1), y: 0.2 * (1 - e), scale: lerp(0.8, 1, out(seg(p, 0, 0.4))) }, { zoom: lerp(0.86, 1.08, e) }); },
  yarim: ({ p, back }) => {
    // Arka yüz boşsa kupa kulbuna kadar döner, boş yüz öne gelmez.
    const reach = back ? Math.PI : 1.1;
    const go = smooth(seg(p, 0.18, 0.42)) - smooth(seg(p, 0.62, 0.86));
    return one({ turn: FRONT + reach * go }, { tilt: 0.2 + 0.06 * go, zoom: 1.02 });
  },
  salinim: ({ sec, p }) => one({ turn: FRONT + 0.62 * Math.sin(sec * 1.5) }, { zoom: lerp(1, 1.08, p), tilt: 0.18 + 0.05 * Math.sin(sec * 0.9) }),
  dusus: ({ p, height }) => {
    const e = bounce(seg(p, 0, 0.55));
    return one({ y: (1 - e) * height * 2.6, turn: FRONT - (1 - out(seg(p, 0, 0.6))) * 2.4, rz: (1 - seg(p, 0, 0.5)) * 0.35 }, { zoom: lerp(0.95, 1.06, p) });
  },
  yukselis: ({ p, height }) => {
    const e = outBack(seg(p, 0, 0.5));
    return one({ y: -(1 - e) * height * 2.4, turn: FRONT + (1 - out(seg(p, 0, 0.7))) * 3.4 }, { tilt: lerp(-0.02, 0.24, out(p)), zoom: lerp(1, 1.08, p) });
  },
  ucus: ({ p, half, aspect }) => {
    const e = out(seg(p, 0, 0.45)); const leave = seg(p, 0.86, 1) ** 2;
    const far = 2.2 + half * Math.max(1, aspect);
    return one({ x: -far * (1 - e) + far * leave, y: 0.5 * (1 - e), rz: 0.7 * (1 - e) - 0.4 * leave, turn: FRONT - 3.2 * (1 - e) + leave, scale: lerp(0.8, 1, e) }, { zoom: 1.03 });
  },
  yuvarlan: ({ p }) => {
    const e = out(seg(p, 0, 0.7));
    return one({ rz: TAU * (1 - e), scale: lerp(0.45, 1, e), turn: FRONT + 0.5 * (1 - e), y: 0.12 * Math.sin(Math.PI * e) }, { zoom: lerp(0.95, 1.08, p) });
  },
  savrul: ({ sec, p }) => {
    const damp = Math.exp(-sec * 1.4);
    return one({ rz: 0.5 * damp * Math.sin(sec * 7), turn: FRONT + 0.9 * damp * Math.cos(sec * 5), y: 0.08 * damp }, { zoom: lerp(1, 1.09, p), roll: -0.05 * damp * Math.sin(sec * 7) });
  },
  dans: (c) => {
    const side = swing(c.count);
    const e = smooth(c.beat.phase);
    const lean = lerp(-side, side, e);
    return one({ y: 0.16 * c.power * hop(c), rz: 0.16 * lean * (0.4 + 0.6 * c.power), turn: FRONT + 0.5 * lean, x: 0.1 * lean }, { zoom: 1 + 0.04 * c.beat.pulse * c.power, tilt: 0.16 });
  },
  zipla: (c) => one({
    y: 0.34 * (0.35 + 0.65 * c.power) * hop(c),
    // Her vuruşta küçük bir açı, her dördüncüde tam tur.
    turn: FRONT + (c.count % 4 === 3 ? TAU * smooth(c.beat.phase) : 0.28 * swing(c.count) * Math.sin(Math.PI * c.beat.phase)),
  }, { tilt: 0.2, zoom: 0.98 }),
  adim: (c) => {
    const steps = c.back ? 8 : 6;
    // Tek yüzde dönüş ön taraf görünür kalacak yelpazede yapılır.
    const fan = [0, 0.45, 0.8, 0.45, 0, -0.45, -0.8, -0.45];
    const at = (n: number) => (c.back ? (n / steps) * TAU : fan[((n % 8) + 8) % 8]);
    return one({ turn: FRONT + lerp(at(c.count - 1), at(c.count), outExpo(clamp(c.beat.phase * 1.6))) }, { zoom: 1.02 + 0.05 * c.beat.pulse * c.power, tilt: 0.18 });
  },
  kesit: (c) => {
    const shots: [Partial<Actor>, Partial<Camera>][] = [
      [{ turn: FRONT }, { zoom: 1.05, tilt: 0.14 }],
      [{ turn: FRONT + 0.5 }, { zoom: 1.75, tilt: 0.05, y: 0.08 }],
      [{ turn: FRONT - 0.45, rz: 0.14 }, { zoom: 1.2, tilt: 0.5 }],
      [{ turn: FRONT }, { zoom: 2.1, tilt: 0.02 }],
      [{ turn: FRONT + 0.75, rz: -0.12 }, { zoom: 1.02, tilt: 0.28 }],
      [{ turn: FRONT - 0.2 }, { zoom: 1.45, tilt: 0.78 }],
    ];
    const [a, cam] = shots[((c.count % shots.length) + shots.length) % shots.length];
    return one({ ...a, turn: (a.turn ?? FRONT) + 0.12 * c.beat.phase }, { ...cam, zoom: Math.min(cam.zoom ?? 1, c.aspect < 0.9 ? 1.5 : 3) * (1 + 0.05 * c.beat.phase) });
  },
  nabiz: (c) => one({ turn: FRONT + 0.3 * Math.sin(c.sec * 0.9), scale: 1 + 0.12 * c.beat.pulse * (0.3 + 0.7 * c.power) }, { zoom: lerp(0.95, 1.02, c.p), tilt: 0.16 }),
  detay: ({ p, aspect }) => one({ turn: FRONT + lerp(0.62, -0.62, smooth(p)) }, { zoom: (aspect < 0.9 ? 1.35 : 2) + 0.25 * Math.sin(Math.PI * p), tilt: 0.03, y: lerp(0.07, -0.03, p) }),
  tepeden: ({ p }) => { const e = smooth(seg(p, 0.1, 0.75)); return one({ turn: FRONT + 1.4 * (1 - e) }, { tilt: lerp(1.25, 0.2, e), zoom: lerp(0.92, 1.05, e) }); },
  // El kupayı masaya indirir, bırakır, çekilir. Süreler saniyedir: el uzun sahnede de insan hızında kalır.
  elbirak: ({ sec, len, p }) => {
    const k = Math.min(1, len / 2.8); const down = smooth(seg(sec, 0, 1.25 * k)); const up = 1 - down;
    return { ...one({ turn: FRONT + lerp(0.1, -0.08, smooth(p)), x: 0.12 * up, y: 0.26 * up, rz: -0.05 * up }, { zoom: lerp(0.9, 1.06, smooth(p)), tilt: lerp(0.3, 0.2, p) }), hand: { away: smooth(seg(sec, 1.45 * k, 2.45 * k)) } };
  },
  // El uzanır, kupayı kavrar, kendine doğru kaldırır.
  elal: ({ sec, len, p }) => {
    const k = Math.min(1, len / 3.2); const up = smooth(seg(sec, 1.35 * k, 2.9 * k));
    return { ...one({ turn: FRONT + lerp(-0.08, 0.06, smooth(p)), y: 0.24 * up, z: 0.2 * up, rx: 0.07 * up }, { zoom: lerp(1, 1.04, p), tilt: lerp(0.24, 0.2, p) }), hand: { away: 1 - smooth(seg(sec, 0.15 * k, 1.15 * k)) } };
  },
  dolly: ({ p }) => one({ turn: FRONT + lerp(-0.3, 0.2, p) }, { fov: lerp(52, 10, smooth(p)), tilt: 0.12, zoom: lerp(1.02, 1.1, p) }),
  havada: ({ sec, p }) => one({ y: 0.14 + 0.07 * Math.sin(sec * 1.8), rz: 0.1 * Math.sin(sec * 1.1), rx: 0.08 * Math.cos(sec * 1.3), turn: FRONT + lerp(-0.7, 0.7, smooth(p)) }, { tilt: 0.1, zoom: 1.03 }),
  belir: ({ p }) => { const e = smooth(seg(p, 0.3, 0.68)); return { ...one({ turn: FRONT + 0.7 * (1 - out(p)) }, { zoom: lerp(0.98, 1.14, smooth(p)), tilt: 0.16 }), print: e }; },
  ikili: ({ p, sec, half, aspect, height }) => {
    // Dikey kadrajda alt alta, yatayda yan yana; öndeki kupa ön yüzü, diğeri arka yüzü gösterir.
    const tall = aspect < 0.9;
    const e = outBack(seg(p, 0, 0.4));
    const gap = tall ? height * 0.62 : half * 1.02;
    const off = (1 - e) * 3.4;
    const sway = 0.2 * Math.sin(sec * 1.3);
    return {
      actors: [
        actor(tall ? { x: -off, y: gap, turn: FRONT + sway } : { x: -gap - off, turn: FRONT + sway }),
        actor(tall ? { mug: 1, x: off, y: -gap, turn: sway } : { mug: 1, x: gap + off, turn: sway }),
      ],
      camera: camera({ tilt: 0.12, halfWidth: tall ? half : gap + half, halfHeight: tall ? gap + height * 0.62 : height * 0.68, zoom: lerp(1, 1.04, p) }),
      print: 1,
    };
  },
  gecit: ({ p, mugs, half, aspect, beat, power }) => {
    // Kupalar sırayla ortadan geçer; ortadaki büyür.
    const step = half * 2 * Math.max(0.95, Math.min(1.25, aspect * 1.3));
    const at = p * (mugs - 1);
    const n = Math.floor(at); const here = n + smooth(clamp((at - n - 0.35) / 0.65));
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const d = i - here;
        const near = Math.exp(-d * d * 1.5);
        return actor({ mug: i, x: d * step, z: -0.8 * (1 - near), scale: lerp(0.78, 1, near) * (1 + 0.05 * near * beat.pulse * power), turn: FRONT + d * 0.7 });
      }),
      camera: camera({ tilt: 0.16, zoom: 1.02 }),
      print: 1,
    };
  },
  halka: ({ p, sec, mugs, half, height, aspect }) => {
    const radius = Math.max(0.85, (mugs * 1.15) / TAU) * 1.12;
    const spin = smooth(p) * TAU * 0.8 + sec * 0.12;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const a = (i / mugs) * TAU + spin;
        // Öne gelen kupanın ön yüzü bakana döner.
        return actor({ mug: i, x: Math.sin(a) * radius, z: Math.cos(a) * radius, turn: FRONT + Math.sin(a) * 0.9, scale: 0.92 });
      }),
      camera: camera({ tilt: 0.34, halfWidth: (radius + half * 0.62) * (aspect < 0.9 ? 0.78 : 1), halfHeight: height * 0.95, y: 0.1, fov: 26 }),
      print: 1,
    };
  },
  kalabalik: ({ p, mugs, half, height, aspect, beat, power, count }) => {
    const cols = aspect < 0.9 ? 2 : 3;
    const rows = Math.ceil(mugs / cols);
    const w = half * 1.85; const h = height * 1.32;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const e = outBack(seg(p, i * 0.05, 0.28 + i * 0.05));
        const r = Math.floor(i / cols); const k = i % cols;
        const live = (count + i) % 3 === 0 ? beat.pulse * power : 0;
        return actor({ mug: i, x: (k - (cols - 1) / 2) * w, y: ((rows - 1) / 2 - r) * h, scale: Math.max(0.001, e) * (0.9 + 0.12 * live), turn: FRONT + (1 - e) * 3 + 0.35 * Math.sin(p * 5 + i) });
      }),
      camera: camera({ tilt: 0.08, halfWidth: (cols * w) / 2 + 0.06, halfHeight: (rows * h) / 2, zoom: lerp(1, 1.05, p) }),
      print: 1,
    };
  },
  rampa: ({ p }) => {
    // Hızlı başlar, ortada neredeyse durur, hızlı biter: baskı ağır çekimde okunur.
    const q = p < 0.26 ? 0.5 * out(p / 0.26) : p > 0.8 ? 0.5 + 0.5 * seg(p, 0.8, 1) ** 2.4 : 0.5;
    const slow = lerp(-0.16, 0.16, seg(p, 0.1, 0.9));
    return one({ turn: FRONT + TAU * 2 * (q - 0.5) + slow, y: 0.1 * Math.sin(Math.PI * p) }, { zoom: 0.95 + 0.2 * Math.sin(Math.PI * smooth(p)), tilt: 0.14 });
  },
  sarkac: ({ sec, p, height }) => {
    // Kupa görünmez bir ipin ucunda sallanır.
    const a = 0.34 * Math.cos(sec * 2.3) * (1 - 0.45 * p); const rope = height * 1.5;
    return one({ x: Math.sin(a) * rope * 0.55, y: (1 - Math.cos(a)) * rope, rz: a, turn: FRONT - a * 0.9 }, { tilt: 0.12, zoom: lerp(0.96, 1.04, p) });
  },
  yorunge: ({ p }) => {
    const e = smooth(p);
    return one({ turn: FRONT + lerp(0.75, -0.55, e) }, { roll: lerp(-0.2, 0.16, e), tilt: lerp(0.62, 0.05, e), zoom: 0.98 + 0.14 * Math.sin(Math.PI * p) });
  },
  basamak: (c) => {
    // Her vuruşta bir adım yaklaşır, dördüncüden sonra başa döner.
    const n = ((c.count % 4) + 4) % 4; const e = outExpo(clamp(c.beat.phase * 1.8));
    const at = (k: number) => (k <= 0 ? 0.88 : 0.88 + k * (c.aspect < 0.9 ? 0.17 : 0.3));
    return one({ turn: FRONT + [0.3, -0.22, 0.14, 0][n] }, { zoom: lerp(n ? at(n - 1) : at(1), at(n), e), tilt: 0.12, y: 0.02 * n });
  },
  ayna: (c) => {
    // Aynı kupadan iki tane, birbirinin aynası gibi dans eder.
    const tall = c.aspect < 0.9; const side = lerp(-swing(c.count), swing(c.count), smooth(c.beat.phase));
    const gap = tall ? c.height * 0.64 : c.half * 1.04; const up = 0.12 * c.power * hop(c) - (tall ? 0.24 * c.height : 0); const lean = 0.15 * side;
    return {
      actors: [
        actor(tall ? { x: 0.14 * side, y: gap + up, rz: -lean, turn: FRONT + 0.5 * side } : { x: -gap, y: up, rz: -lean, turn: FRONT + 0.5 * side }),
        actor(tall ? { mug: 1, x: -0.14 * side, y: up - gap, rz: lean, turn: FRONT - 0.5 * side } : { mug: 1, x: gap, y: up, rz: lean, turn: FRONT - 0.5 * side }),
      ],
      camera: camera({ tilt: 0.1, halfWidth: tall ? c.half * 1.12 : gap + c.half, halfHeight: tall ? gap + c.height * 0.86 : c.height * 0.74, zoom: 1 + 0.03 * c.beat.pulse * c.power }),
      print: 1,
    };
  },
  dalgalan: (c) => {
    // Sıradaki kupalar tribün gibi sırayla ayağa kalkar.
    const step = c.half * 1.5; const mid = (c.mugs - 1) / 2; const rows = c.aspect < 0.9;
    const at = c.count + c.beat.phase;
    return {
      actors: Array.from({ length: c.mugs }, (_, i) => {
        const d = (((at - i) % c.mugs) + c.mugs) % c.mugs;
        const up = d < 1.4 ? Math.sin((Math.PI * d) / 1.4) : 0;
        // Dikey kadrajda çapraz iki sıra: hepsi büyük görünür.
        const x = rows ? (i - mid) * step * 0.52 : (i - mid) * step;
        const y = rows ? (i % 2 ? 0.62 : -0.62) * c.height : 0;
        return actor({ mug: i, x, y: y + 0.36 * up, z: rows && i % 2 ? -0.5 : 0, rz: 0.12 * up * swing(i), turn: FRONT + 0.25 * Math.sin(c.sec + i), scale: 0.94 + 0.1 * up });
      }),
      camera: camera({ tilt: 0.1, halfWidth: rows ? mid * step * 0.52 + c.half * 0.9 : mid * step + c.half, halfHeight: rows ? c.height * 1.3 : c.height * 0.85 }),
      print: 1,
    };
  },
  sarmal: ({ p, sec, mugs, height, half }) => {
    const radius = 1.05; const rise = height * 0.52; const mid = (mugs - 1) / 2;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const a = i * 1.9 + sec * 1.1; const e = out(seg(p, i * 0.04, 0.35 + i * 0.04));
        return actor({ mug: i, x: Math.sin(a) * radius * e, z: Math.cos(a) * radius * e, y: ((i - mid) * rise - 0.3 * height) * e, turn: FRONT + Math.sin(a) * 0.8, scale: 0.35 + 0.5 * e });
      }),
      camera: camera({ tilt: 0.16, halfWidth: radius * 0.72 + half * 0.7, halfHeight: mid * rise + height * 0.95, fov: 28, zoom: lerp(0.98, 1.06, p) }),
      print: 1,
    };
  },
  davul: (c) => {
    // Kupa davulcudur: her gerçek vuruşta yere iner, ezilir ve yeniden kalkar; ezgi vurunca yana yatar.
    const { bass, mid } = c.beat; const up = leap(bass); const press = spring(bass) * c.power;
    return one({ y: 0.46 * up * c.power, sy: 1 - 0.2 * press + 0.07 * up, sx: 1 + 0.12 * press, rz: 0.17 * mid.s * c.power, turn: FRONT + 0.42 * swing(bass.i) * (1 - 2 * Math.exp(-bass.since * 9)) }, { tilt: 0.14, zoom: 0.92 + 0.05 * bass.k * c.power, y: 0.14 });
  },
  orkestra: (c) => {
    // Beş kupa beş çalgıdır: ortadaki davulu, yanındakiler ezgiyi, uçtakiler zili çalar.
    const tall = c.aspect < 0.9; const { bass, mid, high } = c.beat; const w = c.half;
    const seats: [x: number, y: number, z: number, v: Voice, scale: number][] = tall
      ? [[0, -0.62, 0.7, bass, 1.12], [-w * 0.8, 0.42, -0.3, mid, 0.86], [w * 0.8, 0.42, -0.3, mid, 0.86], [-w * 0.72, 1.42, -1, high, 0.74], [w * 0.72, 1.42, -1, high, 0.74]].map(([a, b, z, v, s]) => [a, (b as number) * c.height, z, v, s] as [number, number, number, Voice, number])
      : [[0, 0, 0.7, bass, 1.12], [-w * 1.5, 0.08, -0.1, mid, 0.92], [w * 1.5, 0.08, -0.1, mid, 0.92], [-w * 2.75, 0.2, -0.8, high, 0.84], [w * 2.75, 0.2, -0.8, high, 0.84]];
    return {
      actors: seats.map(([x, y, z, v, scale], i) => {
        const side = i % 2 ? 1 : -1; const press = spring(v) * c.power;
        return actor({ mug: i, x, y: y + (i ? 0.34 : 0.42) * leap(v) * c.power, z, scale, sy: 1 - 0.17 * press, sx: 1 + 0.1 * press, rz: (i ? 0.2 * side * v.k : 0.12 * v.s) * c.power, turn: FRONT + (i ? -0.22 * side : 0) + 0.3 * v.s });
      }),
      camera: camera({ tilt: 0.14, y: tall ? 0.42 * c.height : 0.1, halfWidth: tall ? w * 1.75 : w * 3.4, halfHeight: tall ? c.height * 1.75 : c.height * 0.95, zoom: 1 + 0.03 * bass.k * c.power, roll: 0.025 * bass.s * c.power }),
      print: 1,
    };
  },
  sutun: (c) => {
    // Kupaların boyu bantların gücüdür: soldan sağa pesten tize.
    const tall = c.aspect < 0.9; const list = tall ? [0, 2, 4] : [0, 1, 2, 3, 4]; const mid = (list.length - 1) / 2; const step = c.half * (tall ? 1.04 : 1.5);
    return {
      actors: list.map((band, i) => {
        const v = c.beat.bands[band] ?? 0; const e = outBack(seg(c.p, i * 0.03, 0.2 + i * 0.03));
        return actor({ mug: i, x: (i - mid) * step, z: tall && i === mid ? 0.9 : 0, y: (v * 1.25 * (0.35 + 0.65 * c.power) - 0.5) * c.height * e - (1 - e) * c.height * 3, sy: 0.94 + 0.14 * v, sx: 1.03 - 0.05 * v, turn: FRONT - (i - mid) * 0.16 + 0.12 * Math.sin(c.sec * 1.2 + i) });
      }),
      camera: camera({ tilt: 0.08, halfWidth: mid * step + c.half * (tall ? 0.8 : 1.02), halfHeight: c.height * 1.05, y: 0.06 }),
      print: 1,
    };
  },
  plak: (c) => {
    // Plak gibi döner; ezgi vurunca DJ plağı geri çeker.
    const { bass, mid } = c.beat; 
    return one({ turn: FRONT + 0.75 * Math.sin(c.sec * 1.7) - 0.85 * mid.s * c.power, y: 0.05 * bass.k, sy: 1 - 0.1 * spring(bass) * c.power, sx: 1 + 0.06 * spring(bass) * c.power }, { tilt: 0.5 - 0.1 * bass.k, zoom: 1.04 + 0.07 * bass.k * c.power, roll: 0.09 * mid.s * c.power });
  },
  konusan: (c) => {
    // Kupa sesi kendi söylüyormuş gibi uzar, her hecede başını sallar, susunca durur.
    const { energy, mid, bass } = c.beat; const open = energy * c.power; const who = clampOne(mid.s + 0.6 * bass.s);
    // Dört hecede bir başka yana bakar.
    const n = Math.max(0, c.count); const to = (k: number) => [0, 0.42, -0.42][Math.floor(Math.max(0, k) / 4) % 3];
    return one({ sy: 0.95 + 0.24 * open, sx: 1.02 - 0.08 * open, y: 0.05 * open, rx: -0.13 * open + 0.07 * Math.max(mid.k, bass.k), rz: 0.09 * who * c.power, turn: FRONT + lerp(to(n - 1), to(n), smooth(c.beat.phase)) + 0.12 * who }, { tilt: 0.12, zoom: lerp(1, 1.12, c.p) + 0.03 * open });
  },
  yanki: (c) => {
    // Arkadaki kopyalar sesi biraz geç duyar: hareket yankılanır.
    const { mugs } = c; const wide = c.aspect < 0.9 ? 0.2 : 0.42;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const b = c.at?.(-0.13 * i) ?? c.beat; const press = spring(b.bass) * c.power; const side = i % 2 ? 1 : -1; const row = Math.ceil(i / 2);
        return actor({ mug: i, x: side * row * wide * (0.7 + 0.9 * b.energy), y: 0.4 * leap(b.bass) * c.power + row * 0.3, z: -0.75 * i, scale: 1 - 0.07 * i, sy: 1 - 0.16 * press, sx: 1 + 0.1 * press, rz: 0.2 * b.mid.s * c.power - side * row * 0.07, turn: FRONT + 0.3 * b.bass.s });
      }),
      camera: camera({ tilt: 0.1, y: 0.16, halfWidth: c.half * (c.aspect < 0.9 ? 1.2 : 1.6), halfHeight: c.height * 0.86, zoom: 1 + 0.03 * c.beat.bass.k }),
      print: 1,
    };
  },
  kule: ({ p, mugs, height, half, sec }) => {
    const step = height * 0.98;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        const from = i * 0.2;
        const e = bounce(seg(p, from, from + 0.26));
        return actor({ mug: i, y: i * step + (1 - e) * 5, turn: FRONT + (i % 2 ? 0.35 : -0.3) + 0.12 * Math.sin(sec * 1.4 + i), rz: (1 - e) * 0.3 * swing(i) });
      }),
      camera: camera({ tilt: 0.1, y: ((mugs - 1) * step) / 2, halfWidth: half, halfHeight: (mugs * step) / 2 + 0.2, zoom: lerp(0.98, 1.05, p) }),
      print: 1,
    };
  },
};

// Hook hareketleri ilk karede kupayı kadrajda gösterir: video kapağı da odur.
const HOOK_MOVE: Record<'carpma' | 'siluet' | 'patlama' | 'yagmur' | 'imza', (c: MoveContext) => Frame> = {
  carpma: ({ p, sec }) => {
    // Kupa ekranın dibinden geri seker, titreyip durur.
    const e = outExpo(clamp(sec / 0.55)); const damp = Math.exp(-sec * 3.4);
    return one({ turn: FRONT + 0.9 * damp * Math.cos(sec * 9), rz: 0.34 * damp * Math.cos(sec * 13) }, { zoom: lerp(2.3, 1, e) + 0.1 * p, roll: 0.07 * damp * Math.sin(sec * 24), tilt: lerp(0.5, 0.16, e) });
  },
  siluet: ({ p, sec }) => ({ ...one({ turn: FRONT + lerp(1.1, 0, smooth(seg(p, 0, 0.75))), y: 0.02 * Math.sin(sec * 3) }, { zoom: lerp(1.3, 1, smooth(p)), tilt: 0.1 }), dark: 1 - outExpo(seg(p, 0.55, 0.72)) }),
  patlama: ({ sec, p, mugs, half, height, aspect }) => {
    // Kupalar ortadan dört yana fırlar; asıl kupa önde kalır.
    const e = out(clamp((sec + 0.12) / 0.6));
    const wide = Math.max(0.75, Math.min(1.5, aspect * 1.3));
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        if (!i) return actor({ z: 0.6, turn: FRONT + 0.5 * (1 - e), scale: 0.8 + 0.3 * outBack(clamp((sec + 0.12) / 0.5)) });
        const a = (i / (mugs - 1)) * TAU + 0.5;
        return actor({ mug: i, x: Math.cos(a) * 1.35 * wide * e, y: Math.sin(a) * (1.25 / Math.sqrt(wide)) * e, z: -0.9, rz: Math.cos(a) * 0.5 * e + p * 0.3 * swing(i), turn: FRONT + (1 - e) * 4 + 0.3 * swing(i), scale: 0.72 });
      }),
      camera: camera({ tilt: 0.06, halfWidth: half + 0.55 * wide, halfHeight: height * 0.62 + 0.5, zoom: lerp(1.05, 1, p) }),
      print: 1,
    };
  },
  yagmur: ({ sec, p, mugs, half, height, aspect }) => {
    // Asıl kupa ortada sakin durur, ötekiler arkasından yağar.
    const wide = Math.max(0.8, Math.min(1.7, aspect * 1.4)); const span = height * 5.2;
    return {
      actors: Array.from({ length: mugs }, (_, i) => {
        if (!i) return actor({ z: 0.7, turn: FRONT + lerp(-0.35, 0.3, smooth(p)), y: 0.04 * Math.sin(sec * 2.2) });
        const y = span / 2 - ((sec * (1.7 + 0.3 * (i % 3)) + (i / (mugs - 1)) * span) % span);
        return actor({ mug: i, x: ((i * 2) / (mugs - 1) - 1.2) * 1.15 * wide + 0.1 * swing(i), y, z: -1.1 - 0.4 * (i % 2), rz: sec * (0.9 + 0.2 * i) * swing(i), turn: FRONT + sec * 1.4 + i, scale: 0.62 });
      }),
      camera: camera({ tilt: 0.05, halfWidth: half + 0.35 * wide, halfHeight: height * 0.62 + 0.35, zoom: lerp(1, 1.06, p) }),
      print: 1,
    };
  },
  imza: ({ sec, height, half }) => {
    // İki kupa hızlanarak gelir, ağızları değer, hafifçe geri yaylanır.
    const go = clamp(sec / CLINK) ** 2.2;
    const after = Math.max(0, sec - CLINK); const damp = Math.exp(-after * 3.2);
    const lean = 0.24 * go * (after ? 0.35 + 0.65 * damp : 1);
    // Ağız kenarları tam değer: yarı çap ve yatmanın getirdiği pay.
    const contact = 0.49 * Math.cos(lean) + height * 0.5 * Math.sin(lean);
    const x = contact + (1 - go) * 2.6 + (after ? 0.16 * damp * Math.abs(Math.sin(after * 9)) : 0);
    const y = after ? 0.1 * damp * Math.abs(Math.sin(after * 6)) : 0.12 * Math.sin(Math.PI * go);
    return {
      // Sağdakinin kulbu arkada kalır; iki kupa birbirine bakar.
      actors: [actor({ x: -x, y, rz: -lean, turn: FRONT + 0.3 }), actor({ mug: 1, x, y, rz: lean, turn: FRONT - 0.55 })],
      camera: camera({ tilt: 0.12, halfWidth: Math.max(0.6 + half * 0.95, height * 0.8), halfHeight: height * 0.84, zoom: 1 + 0.05 * damp * (after ? 1 : 0) }),
      print: 1,
    };
  },
};

export const poseOf = (move: MoveId, c: MoveContext): Frame => ({ ...MOVE, ...HOOK_MOVE })[move](c);
