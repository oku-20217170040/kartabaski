// Sitenin kendi boyanabilir şekilleri (set 'kt'): bant, mühür, çerçeve, kurdele…
// Tuvale doğrudan çizilir; dosya indirilmez, her çözünürlükte keskindir ve `wide` ile uzatılabilir.
// Her çizim, merkezi (0,0) olan w×h kutusuna yapılır. Renk çağıran tarafından atanır.

import { CalSpec, MONTHS, WEEKDAYS, calendarTitle, monthWeeks, parseCalendar } from './takvim';

type Ctx = CanvasRenderingContext2D;
type Draw = (c: Ctx, w: number, h: number) => void;

const TAU = Math.PI * 2;

function poly(c: Ctx, points: [number, number][], keep = false) {
  if (!keep) c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, turn = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
};

/** Merkezden dışa, dönüşümlü iki yarıçaplı çokgen (yıldız, patlama). */
function rays(c: Ctx, w: number, h: number, points: number, inner: number, keep = false) {
  // `keep`: bileşik şekillerde aynı yola ikinci bir halka eklenir.
  poly(c, Array.from({ length: points * 2 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const k = i % 2 ? inner : 1;
    return [(Math.cos(a) * w * k) / 2, (Math.sin(a) * h * k) / 2];
  }), keep);
}

/** Çizgi kalınlığı yüksekliğe bağlıdır: uzatılan çerçevenin kenarları eşit kalır. */
const stroke = (c: Ctx, width: number) => { c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

const ring = (c: Ctx, w: number, h: number, t: number) => { oval(c, 0, 0, w / 2 - t / 2, h / 2 - t / 2); stroke(c, t); };

/** Tepeden saat yönünde dolu daire dilimi. */
function wedge(c: Ctx, w: number, h: number, share: number) {
  c.beginPath();
  c.moveTo(0, 0);
  c.ellipse(0, 0, w / 2, h / 2, 0, -Math.PI / 2, -Math.PI / 2 + TAU * share);
  c.closePath();
  c.fill();
}

/** Sabit tohumlu sayı üreteci: konfeti her çizimde aynı görünür. */
function seeded(seed: number) {
  let n = seed;
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}

const CONFETTI = ['#CF3128', '#F2B200', '#1D47C4', '#2E8B3D', '#E0306E', '#F26A1B', '#6A2C91', '#1D9BD8'];

/** Siluetler 0–1 biriminde çizilir: kutunun sol üstü (0,0), sağ altı (1,1). */
function unit(c: Ctx, w: number, h: number, draw: () => void) {
  c.save();
  c.translate(-w / 2, -h / 2);
  c.scale(w, h);
  draw();
  c.restore();
}

const rect = (c: Ctx, x: number, y: number, w: number, h: number) => { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); };

/** Kemerli pencere boşluğu (yol içinde ikinci halka). */
function archHole(c: Ctx, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  c.moveTo(x, y + h);
  c.lineTo(x, y + r);
  c.ellipse(x + r, y + r, r, r * 0.9, 0, Math.PI, TAU);
  c.lineTo(x + w, y + h);
  c.closePath();
}

/** Kubbe ya da minare tepesindeki alem: ince direk ve hilal. */
function finial(c: Ctx, x: number, top: number, len: number) {
  c.beginPath(); rect(c, x - 0.006, top - len, 0.012, len); c.fill();
  c.beginPath(); c.ellipse(x, top - len * 0.45, 0.014, 0.014, 0, 0, TAU); c.fill();
  c.beginPath();
  c.ellipse(x, top - len - 0.02, 0.026, 0.026, 0, 0, TAU);
  c.ellipse(x + 0.008, top - len - 0.024, 0.017, 0.017, 0, 0, TAU);
  c.fill('evenodd');
}

/** Kalem minare: gövde, şerefeler ve külah. */
function minaret(c: Ctx, x: number, top: number, bottom: number, t: number, ...balconies: number[]) {
  c.beginPath(); rect(c, x - t / 2, top + 0.06, t, bottom - top - 0.06); c.fill();
  for (const b of balconies) { c.beginPath(); rect(c, x - t * 0.85, b, t * 1.7, 0.018); c.fill(); }
  c.beginPath(); poly(c, [[x - t * 0.62, top + 0.07], [x, top - 0.02], [x + t * 0.62, top + 0.07]], true); c.fill();
  c.beginPath(); rect(c, x - 0.003, top - 0.045, 0.006, 0.03); c.fill();
}

const SHAPES: Record<string, { ad: string; draw: Draw }> = {
  band: { ad: 'Bant', draw: (c, w, h) => { c.fillRect(-w / 2, -h / 2, w, h); } },
  rounded: { ad: 'Yuvarlak köşeli kutu', draw: (c, w, h) => { roundRect(c, -w / 2, -h / 2, w, h, h * 0.18); c.fill(); } },
  pill: { ad: 'Hap', draw: (c, w, h) => { roundRect(c, -w / 2, -h / 2, w, h, h / 2); c.fill(); } },
  circle: { ad: 'Daire', draw: (c, w, h) => { oval(c, 0, 0, w / 2, h / 2); c.fill(); } },
  ring: { ad: 'Halka', draw: (c, w, h) => ring(c, w, h, h * 0.05) },
  'double-ring': { ad: 'Çift halka', draw: (c, w, h) => { ring(c, w, h, h * 0.04); ring(c, w - h * 0.14, h * 0.86, h * 0.018); } },
  'dotted-ring': {
    ad: 'Noktalı halka',
    draw: (c, w, h) => {
      for (let i = 0; i < 36; i += 1) {
        const a = (i * TAU) / 36;
        oval(c, Math.cos(a) * (w / 2 - h * 0.03), Math.sin(a) * (h / 2 - h * 0.03), h * 0.022, h * 0.022);
        c.fill();
      }
    },
  },
  seal: {
    ad: 'Mühür',
    draw: (c, w, h) => {
      oval(c, 0, 0, w * 0.45, h * 0.45); c.fill();
      for (let i = 0; i < 24; i += 1) {
        const a = (i * TAU) / 24;
        oval(c, Math.cos(a) * w * 0.44, Math.sin(a) * h * 0.44, w * 0.058, h * 0.058); c.fill();
      }
    },
  },
  burst: { ad: 'Patlama', draw: (c, w, h) => { rays(c, w, h, 18, 0.8); c.fill(); } },
  sunburst: {
    ad: 'Güneş ışınları',
    draw: (c, w, h) => {
      for (let i = 0; i < 24; i += 2) {
        const a = (i * TAU) / 24;
        const b = ((i + 1) * TAU) / 24;
        poly(c, [[0, 0], [(Math.cos(a) * w) / 2, (Math.sin(a) * h) / 2], [(Math.cos(b) * w) / 2, (Math.sin(b) * h) / 2]]);
        c.fill();
      }
    },
  },
  star: { ad: 'Yıldız', draw: (c, w, h) => { rays(c, w, h, 5, 0.46); c.fill(); } },
  sparkle: {
    ad: 'Parıltı',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(0, -h / 2);
      c.quadraticCurveTo(w * 0.06, -h * 0.06, w / 2, 0);
      c.quadraticCurveTo(w * 0.06, h * 0.06, 0, h / 2);
      c.quadraticCurveTo(-w * 0.06, h * 0.06, -w / 2, 0);
      c.quadraticCurveTo(-w * 0.06, -h * 0.06, 0, -h / 2);
      c.fill();
    },
  },
  heart: {
    ad: 'Kalp',
    draw: (c, w, h) => {
      const x = (u: number) => (u - 0.5) * w;
      const y = (v: number) => (v - 0.5) * h;
      c.beginPath();
      c.moveTo(x(0.5), y(0.22));
      c.bezierCurveTo(x(0.62), y(-0.04), x(1), y(0), x(1), y(0.32));
      c.bezierCurveTo(x(1), y(0.58), x(0.72), y(0.76), x(0.5), y(1));
      c.bezierCurveTo(x(0.28), y(0.76), x(0), y(0.58), x(0), y(0.32));
      c.bezierCurveTo(x(0), y(0), x(0.38), y(-0.04), x(0.5), y(0.22));
      c.fill();
    },
  },
  ribbon: {
    ad: 'Kurdele',
    draw: (c, w, h) => {
      const n = Math.min(h * 0.55, w * 0.12);
      poly(c, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - n, 0], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 + n, 0]]);
      c.fill();
    },
  },
  banner: {
    ad: 'Katlı kurdele',
    draw: (c, w, h) => {
      const tail = Math.min(h * 0.9, w * 0.16);
      // Kuyruklar orta banttan aşağı kayık durur.
      for (const s of [-1, 1]) {
        poly(c, [[s * (w / 2 - tail * 1.15), -h * 0.2], [s * (w / 2), -h * 0.2], [s * (w / 2 - tail * 0.45), h * 0.15], [s * (w / 2), h / 2], [s * (w / 2 - tail * 1.15), h / 2]]);
        c.fill();
      }
      c.fillRect(-(w / 2 - tail * 0.8), -h / 2, w - tail * 1.6, h * 0.76);
    },
  },
  tape: {
    ad: 'Yapışkan bant',
    draw: (c, w, h) => {
      const t = h * 0.12;
      const left: [number, number][] = Array.from({ length: 7 }, (_, i) => [-w / 2 + (i % 2 ? t : 0), h / 2 - (i * h) / 6]);
      const right: [number, number][] = Array.from({ length: 7 }, (_, i) => [w / 2 - (i % 2 ? t : 0), -h / 2 + (i * h) / 6]);
      poly(c, [...left, ...right]);
      c.fill();
    },
  },
  bubble: {
    ad: 'Konuşma balonu',
    draw: (c, w, h) => {
      roundRect(c, -w / 2, -h / 2, w, h * 0.8, h * 0.22); c.fill();
      poly(c, [[-w * 0.22, h * 0.26], [-w * 0.3, h / 2], [-w * 0.05, h * 0.28]]); c.fill();
    },
  },
  'bubble-round': {
    ad: 'Yuvarlak balon',
    draw: (c, w, h) => {
      oval(c, 0, -h * 0.07, w / 2, h * 0.43); c.fill();
      poly(c, [[-w * 0.26, h * 0.25], [-w * 0.34, h / 2], [-w * 0.08, h * 0.32]]); c.fill();
    },
  },
  'bubble-line': {
    ad: 'Çizgili balon',
    draw: (c, w, h) => {
      const t = h * 0.045;
      const x = -w / 2 + t; const y = -h / 2 + t; const bw = w - t * 2; const bh = h * 0.76; const r = h * 0.2;
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + bw, y, x + bw, y + bh, r);
      c.arcTo(x + bw, y + bh, x, y + bh, r);
      c.lineTo(-w * 0.06, y + bh);
      c.lineTo(-w * 0.28, h / 2 - t);
      c.lineTo(-w * 0.24, y + bh);
      c.arcTo(x, y + bh, x, y, r);
      c.arcTo(x, y, x + bw, y, r);
      c.closePath();
      stroke(c, t);
    },
  },
  frame: { ad: 'Çerçeve', draw: (c, w, h) => { const t = h * 0.035; roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.04); stroke(c, t); } },
  'double-frame': {
    ad: 'Çift çerçeve',
    draw: (c, w, h) => {
      const t = h * 0.032;
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.03); stroke(c, t);
      roundRect(c, -w / 2 + h * 0.07, -h / 2 + h * 0.07, w - h * 0.14, h * 0.86, h * 0.02); stroke(c, t * 0.4);
    },
  },
  'dashed-frame': {
    ad: 'Kesik çerçeve',
    draw: (c, w, h) => {
      const t = h * 0.032;
      c.setLineDash([h * 0.08, h * 0.07]);
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.1); stroke(c, t);
      c.setLineDash([]);
    },
  },
  corners: {
    ad: 'Köşe süsleri',
    draw: (c, w, h) => {
      const t = h * 0.045; const l = h * 0.2;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const x = sx * (w / 2 - t / 2); const y = sy * (h / 2 - t / 2);
          c.beginPath(); c.moveTo(x - sx * l, y); c.lineTo(x, y); c.lineTo(x, y - sy * l); stroke(c, t);
        }
      }
    },
  },
  ticket: {
    ad: 'Bilet',
    draw: (c, w, h) => {
      const r = h * 0.14;
      c.beginPath();
      c.moveTo(-w / 2, -h / 2);
      c.lineTo(w / 2, -h / 2);
      c.arc(w / 2, 0, r, -Math.PI / 2, Math.PI / 2, true);
      c.lineTo(w / 2, h / 2);
      c.lineTo(-w / 2, h / 2);
      c.arc(-w / 2, 0, r, Math.PI / 2, -Math.PI / 2, true);
      c.closePath();
      c.fill();
    },
  },
  stamp: {
    ad: 'Pul',
    draw: (c, w, h) => {
      c.fillRect(-w / 2 + h * 0.05, -h / 2 + h * 0.05, w - h * 0.1, h * 0.9);
      const r = h * 0.045;
      const across = Math.max(2, Math.round((w - h * 0.1) / (h * 0.12)));
      for (let i = 0; i <= across; i += 1) {
        const x = -w / 2 + h * 0.05 + (i * (w - h * 0.1)) / across;
        for (const y of [-h / 2 + h * 0.05, h / 2 - h * 0.05]) { oval(c, x, y, r, r); c.fill(); }
      }
      for (let i = 1; i < 8; i += 1) {
        const y = -h / 2 + h * 0.05 + (i * h * 0.9) / 8;
        for (const x of [-w / 2 + h * 0.05, w / 2 - h * 0.05]) { oval(c, x, y, r, r); c.fill(); }
      }
    },
  },
  plate: {
    ad: 'Plaka',
    draw: (c, w, h) => {
      const t = h * 0.07;
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.14); stroke(c, t);
      roundRect(c, -w / 2 + t, -h / 2 + t, h * 0.38, h - t * 2, h * 0.09); c.fill();
    },
  },
  shield: {
    ad: 'Arma',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(-w / 2, -h / 2);
      c.lineTo(w / 2, -h / 2);
      c.lineTo(w / 2, h * 0.05);
      c.quadraticCurveTo(w * 0.45, h * 0.35, 0, h / 2);
      c.quadraticCurveTo(-w * 0.45, h * 0.35, -w / 2, h * 0.05);
      c.closePath();
      c.fill();
    },
  },
  arch: {
    ad: 'Kemer',
    draw: (c, w, h) => {
      const rise = Math.min(w / 2, h);
      const spring = -h / 2 + rise;
      c.beginPath();
      c.moveTo(-w / 2, h / 2);
      c.lineTo(-w / 2, spring);
      c.ellipse(0, spring, w / 2, rise, 0, Math.PI, TAU);
      c.lineTo(w / 2, h / 2);
      c.closePath();
      c.fill();
    },
  },
  octagram: {
    ad: 'Sekiz köşeli yıldız',
    draw: (c, w, h) => {
      // İki kare üst üste: İslam süslemesindeki sekiz köşeli yıldız.
      const k = 0.5 / Math.SQRT2;
      poly(c, [[-k * w, -k * h], [k * w, -k * h], [k * w, k * h], [-k * w, k * h]]);
      c.fill();
      poly(c, [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]);
      c.fill();
    },
  },
  crescent: {
    ad: 'Hilal',
    draw: (c, w, h) => {
      // Dış dairenin sol yayı ile içteki dairenin yayı arasında kalan ay.
      const d = 0.42;
      const r = 0.86;
      const x = (1 - r * r + d * d) / (2 * d);
      const y = Math.sqrt(Math.max(0, 1 - x * x));
      const a = Math.atan2(y, x);
      const b = Math.atan2(y, x - d);
      c.save();
      c.scale(w / 2, h / 2);
      c.rotate(-0.35);
      c.beginPath();
      c.arc(0, 0, 1, a, TAU - a);
      c.arc(d, 0, r, -b, b, true);
      c.closePath();
      c.restore();
      c.fill();
    },
  },
  'half-circle': { ad: 'Yarım daire', draw: (c, w, h) => { c.beginPath(); c.ellipse(0, h / 2, w / 2, h, 0, Math.PI, TAU); c.closePath(); c.fill(); } },
  hexagon: { ad: 'Altıgen', draw: (c, w, h) => { poly(c, [[0, -h / 2], [w / 2, -h / 4], [w / 2, h / 4], [0, h / 2], [-w / 2, h / 4], [-w / 2, -h / 4]]); c.fill(); } },
  diamond: { ad: 'Baklava', draw: (c, w, h) => { poly(c, [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]); c.fill(); } },
  triangle: { ad: 'Üçgen', draw: (c, w, h) => { poly(c, [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]); c.fill(); } },
  cloud: {
    ad: 'Bulut',
    draw: (c, w, h) => {
      for (const [x, y, rx, ry] of [[-0.24, 0.12, 0.24, 0.32], [0.02, -0.08, 0.27, 0.42], [0.27, 0.12, 0.23, 0.3]]) { oval(c, x * w, y * h, rx * w, ry * h); c.fill(); }
      c.fillRect(-w * 0.26, h * 0.1, w * 0.54, h * 0.32);
    },
  },
  blob: {
    ad: 'Leke',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(0, -h * 0.48);
      c.bezierCurveTo(w * 0.34, -h * 0.52, w * 0.52, -h * 0.18, w * 0.46, h * 0.08);
      c.bezierCurveTo(w * 0.42, h * 0.38, w * 0.14, h * 0.52, -w * 0.12, h * 0.46);
      c.bezierCurveTo(-w * 0.42, h * 0.4, -w * 0.52, h * 0.14, -w * 0.45, -h * 0.14);
      c.bezierCurveTo(-w * 0.38, -h * 0.42, -w * 0.2, -h * 0.46, 0, -h * 0.48);
      c.fill();
    },
  },
  line: { ad: 'Çizgi', draw: (c, w, h) => { roundRect(c, -w / 2, -h * 0.14, w, h * 0.28, h * 0.14); c.fill(); } },
  'double-line': { ad: 'Çift çizgi', draw: (c, w, h) => { c.fillRect(-w / 2, -h * 0.3, w, h * 0.18); c.fillRect(-w / 2, h * 0.14, w, h * 0.09); } },
  'dashed-line': {
    ad: 'Kesik çizgi',
    draw: (c, w, h) => { c.setLineDash([h * 0.6, h * 0.55]); c.beginPath(); c.moveTo(-w / 2 + h * 0.1, 0); c.lineTo(w / 2 - h * 0.1, 0); stroke(c, h * 0.2); c.setLineDash([]); },
  },
  dots: {
    ad: 'Noktalar',
    draw: (c, w, h) => {
      const n = Math.max(3, Math.round(w / h));
      for (let i = 0; i < n; i += 1) { oval(c, -w / 2 + h * 0.3 + (i * (w - h * 0.6)) / (n - 1), 0, h * 0.22, h * 0.22); c.fill(); }
    },
  },
  wave: {
    ad: 'Dalga',
    draw: (c, w, h) => {
      const n = Math.max(2, Math.round(w / h));
      const step = (w - h * 0.2) / n;
      c.beginPath();
      c.moveTo(-w / 2 + h * 0.1, 0);
      for (let i = 0; i < n; i += 1) {
        const x = -w / 2 + h * 0.1 + i * step;
        c.quadraticCurveTo(x + step / 2, i % 2 ? h * 0.62 : -h * 0.62, x + step, 0);
      }
      stroke(c, h * 0.18);
    },
  },
  zigzag: {
    ad: 'Zikzak',
    draw: (c, w, h) => {
      const n = Math.max(4, Math.round((w / h) * 1.6));
      c.beginPath();
      for (let i = 0; i <= n; i += 1) {
        const x = -w / 2 + h * 0.1 + (i * (w - h * 0.2)) / n;
        if (i) c.lineTo(x, i % 2 ? h * 0.3 : -h * 0.3); else c.moveTo(x, -h * 0.3);
      }
      stroke(c, h * 0.16);
    },
  },
  brush: {
    ad: 'Fırça izi',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(-w / 2, h * 0.12);
      c.bezierCurveTo(-w * 0.25, -h * 0.42, w * 0.18, -h * 0.5, w / 2, -h * 0.22);
      c.lineTo(w * 0.47, -h * 0.02);
      c.bezierCurveTo(w * 0.16, -h * 0.16, -w * 0.18, h * 0.02, -w * 0.44, h * 0.48);
      c.closePath();
      c.fill();
    },
  },
  laurel: {
    ad: 'Defne dalı',
    draw: (c, w, h) => {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(0, 0, w * 0.42, h * 0.42, 0, Math.PI / 2, Math.PI / 2 + s * Math.PI * 0.78, s < 0);
        stroke(c, h * 0.018);
        for (let i = 1; i <= 8; i += 1) {
          const a = Math.PI / 2 + s * i * Math.PI * 0.095;
          const x = Math.cos(a) * w * 0.42;
          const y = Math.sin(a) * h * 0.42;
          for (const side of [-1, 1]) {
            const turn = a + (s * Math.PI) / 2 + side * s * 0.65;
            oval(c, x + Math.cos(turn) * h * 0.055, y + Math.sin(turn) * h * 0.055, h * 0.062, h * 0.024, turn);
            c.fill();
          }
        }
      }
    },
  },
  confetti: {
    ad: 'Konfeti',
    draw: (c, w, h) => {
      const next = seeded(7);
      const count = Math.round(36 * Math.max(1, w / h));
      for (let i = 0; i < count; i += 1) {
        // Orta boş kalsın: yazı okunur.
        let u = next() - 0.5;
        const v = next() - 0.5;
        if (Math.abs(u) < 0.3 && Math.abs(v) < 0.28) u += u < 0 ? -0.2 : 0.2;
        c.save();
        c.translate(u * w * 0.98, v * h * 0.96);
        c.rotate(next() * TAU);
        c.fillStyle = CONFETTI[i % CONFETTI.length];
        const size = h * (0.018 + next() * 0.02);
        if (i % 3 === 0) { oval(c, 0, 0, size, size); c.fill(); } else if (i % 3 === 1) c.fillRect(-size * 1.6, -size * 0.5, size * 3.2, size); else { poly(c, [[0, -size * 1.4], [size * 1.2, size], [-size * 1.2, size]]); c.fill(); }
        c.restore();
      }
    },
  },
  checkbox: { ad: 'Boş kutu', draw: (c, w, h) => { const t = h * 0.1; roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.18); stroke(c, t); } },
  'checkbox-on': {
    ad: 'İşaretli kutu',
    draw: (c, w, h) => {
      const t = h * 0.1;
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h * 0.18); stroke(c, t);
      c.beginPath(); c.moveTo(-w * 0.24, h * 0.02); c.lineTo(-w * 0.04, h * 0.22); c.lineTo(w * 0.3, -h * 0.2); stroke(c, h * 0.13);
    },
  },
  progress: { ad: 'Yükleme çubuğu', draw: (c, w, h) => { const t = h * 0.12; roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, h / 2); stroke(c, t); } },
  'pie-10': { ad: 'Dilim %10', draw: (c, w, h) => wedge(c, w, h, 0.1) },
  'pie-25': { ad: 'Dilim %25', draw: (c, w, h) => wedge(c, w, h, 0.25) },
  'pie-35': { ad: 'Dilim %35', draw: (c, w, h) => wedge(c, w, h, 0.35) },
  'pie-50': { ad: 'Dilim %50', draw: (c, w, h) => wedge(c, w, h, 0.5) },
  'pie-65': { ad: 'Dilim %65', draw: (c, w, h) => wedge(c, w, h, 0.65) },
  'pie-75': { ad: 'Dilim %75', draw: (c, w, h) => wedge(c, w, h, 0.75) },
  'pie-90': { ad: 'Dilim %90', draw: (c, w, h) => wedge(c, w, h, 0.9) },
  arc: {
    ad: 'Yay',
    draw: (c, w, h) => {
      const t = h * 0.14;
      c.beginPath();
      c.ellipse(0, h / 2, w / 2 - t / 2, h - t / 2, 0, Math.PI, TAU);
      c.lineWidth = t;
      c.lineCap = 'butt';
      c.stroke();
    },
  },
  barcode: {
    ad: 'Barkod',
    draw: (c, w, h) => {
      const next = seeded(11);
      const unit = w / 95;
      for (let x = 0; x < 95;) {
        const bar = 1 + Math.floor(next() * 3);
        c.fillRect(-w / 2 + x * unit, -h / 2, Math.min(bar, 95 - x) * unit, h);
        x += bar + 1 + Math.floor(next() * 2);
      }
    },
  },
  pulse: {
    ad: 'Kalp atışı',
    draw: (c, w, h) => {
      const points: [number, number][] = [[-0.5, 0], [-0.22, 0], [-0.17, -0.18], [-0.12, 0], [-0.07, 0], [-0.03, 0.34], [0.02, -0.46], [0.07, 0.26], [0.1, 0], [0.18, 0], [0.23, -0.24], [0.28, 0], [0.5, 0]];
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x * (w - h * 0.1), y * h) : c.moveTo(x * (w - h * 0.1), y * h)));
      stroke(c, h * 0.07);
    },
  },
  constellation: {
    ad: 'Takımyıldız',
    draw: (c, w, h) => {
      const points: [number, number][] = [[-0.46, 0.28], [-0.3, -0.12], [-0.1, 0.06], [0.04, -0.38], [0.22, -0.08], [0.45, -0.28], [0.3, 0.34]];
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
      c.lineTo(points[4][0] * w, points[4][1] * h);
      stroke(c, h * 0.012);
      points.forEach(([x, y], i) => { oval(c, x * w, y * h, h * (i % 2 ? 0.03 : 0.045), h * (i % 2 ? 0.03 : 0.045)); c.fill(); });
    },
  },
  battery: {
    ad: 'Pil',
    draw: (c, w, h) => {
      const t = h * 0.1;
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w * 0.92 - t, h - t, h * 0.18); stroke(c, t);
      roundRect(c, w * 0.43, -h * 0.2, w * 0.07, h * 0.4, h * 0.08); c.fill();
    },
  },
  gauge: {
    ad: 'Gösterge',
    draw: (c, w, h) => {
      const t = h * 0.13;
      c.beginPath();
      c.ellipse(0, h * 0.4, w / 2 - t / 2, h * 0.9 - t / 2, 0, Math.PI, TAU);
      stroke(c, t);
      for (let i = 0; i <= 6; i += 1) {
        const a = Math.PI + (i * Math.PI) / 6;
        c.beginPath();
        c.moveTo(Math.cos(a) * w * 0.3, h * 0.4 + Math.sin(a) * h * 0.54);
        c.lineTo(Math.cos(a) * w * 0.35, h * 0.4 + Math.sin(a) * h * 0.63);
        stroke(c, h * 0.03);
      }
      oval(c, 0, h * 0.4, h * 0.09, h * 0.09); c.fill();
    },
  },
  stripes: {
    ad: 'Uyarı şeridi',
    draw: (c, w, h) => {
      const step = h * 0.9;
      for (let x = -w / 2; x < w / 2; x += step) {
        const x1 = Math.min(w / 2, x + step * 0.5);
        poly(c, [[x, h / 2], [Math.min(w / 2, x + h * 0.6), -h / 2], [Math.min(w / 2, x1 + h * 0.6), -h / 2], [x1, h / 2]]);
        c.fill();
      }
    },
  },
  sunset: {
    ad: 'Retro güneş',
    draw: (c, w, h) => {
      // Alttan üste incelen boşluklarla dilimlenmiş yarım daire.
      let y = h / 2;
      let gap = h * 0.075;
      let band = h * 0.1;
      while (y > -h / 2) {
        const top = Math.max(-h / 2, y - band);
        const half = (v: number) => (w / 2) * Math.sqrt(Math.max(0, 1 - ((h / 2 - v) / h) ** 2));
        poly(c, [[-half(y), y], [-half((y + top) / 2), (y + top) / 2], [-half(top), top], [half(top), top], [half((y + top) / 2), (y + top) / 2], [half(y), y]]);
        c.fill();
        y = top - gap;
        gap *= 0.78;
        band *= 1.18;
      }
    },
  },
  checker: {
    ad: 'Dama',
    draw: (c, w, h) => {
      const rows = 3;
      const size = h / rows;
      const cols = Math.max(1, Math.round(w / size));
      const sw = w / cols;
      for (let r = 0; r < rows; r += 1) for (let i = r % 2; i < cols; i += 2) c.fillRect(-w / 2 + i * sw, -h / 2 + r * size, sw, size);
    },
  },
  mountains: {
    ad: 'Dağlar',
    draw: (c, w, h) => {
      poly(c, [[-w / 2, h / 2], [-w * 0.2, -h * 0.26], [-w * 0.06, h * 0.04], [w * 0.16, -h / 2], [w / 2, h / 2]]);
      c.fill();
    },
  },
  arrow: {
    ad: 'Kıvrık ok',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(-w * 0.46, h * 0.28);
      c.bezierCurveTo(-w * 0.2, -h * 0.5, w * 0.16, -h * 0.34, w * 0.4, h * 0.1);
      stroke(c, h * 0.08);
      c.beginPath();
      c.moveTo(w * 0.18, h * 0.1); c.lineTo(w * 0.41, h * 0.12); c.lineTo(w * 0.42, -h * 0.2);
      stroke(c, h * 0.08);
    },
  },
  underline: {
    ad: 'Karalama çizgi',
    draw: (c, w, h) => {
      c.beginPath();
      c.moveTo(-w * 0.49, h * 0.02);
      c.quadraticCurveTo(-w * 0.1, -h * 0.34, w * 0.47, -h * 0.12);
      c.quadraticCurveTo(w * 0.05, -h * 0.08, -w * 0.32, h * 0.34);
      stroke(c, h * 0.14);
    },
  },
  scribble: {
    ad: 'Karalama halka',
    draw: (c, w, h) => {
      c.beginPath();
      for (let i = 0; i <= 80; i += 1) {
        const a = -Math.PI * 0.8 + (i / 80) * Math.PI * 2.25;
        const k = 0.94 + 0.05 * Math.sin(a * 2.3) + (i / 80) * 0.04;
        const x = Math.cos(a) * (w / 2) * k * 0.96;
        const y = Math.sin(a) * (h / 2) * k * 0.92;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      stroke(c, h * 0.035);
    },
  },
  bolt: { ad: 'Şimşek', draw: (c, w, h) => { poly(c, [[w * 0.14, -h / 2], [-w * 0.4, h * 0.08], [-w * 0.04, h * 0.08], [-w * 0.16, h / 2], [w * 0.4, -h * 0.1], [w * 0.04, -h * 0.1]]); c.fill(); } },
  torn: {
    ad: 'Yırtık kâğıt',
    draw: (c, w, h) => {
      const next = seeded(23);
      const n = Math.max(12, Math.round((w / h) * 9));
      const top = Array.from({ length: n + 1 }, (_, i): [number, number] => [-w / 2 + (i * w) / n, -h / 2 + next() * h * 0.09]);
      const bottom = Array.from({ length: n + 1 }, (_, i): [number, number] => [w / 2 - (i * w) / n, h / 2 - next() * h * 0.09]);
      poly(c, [...top, ...bottom]);
      c.fill();
    },
  },
  receipt: {
    ad: 'Fiş',
    draw: (c, w, h) => {
      const teeth = 12;
      const tooth = h * 0.035;
      const edge = (y: number, dir: number) => Array.from({ length: teeth * 2 + 1 }, (_, i): [number, number] => [(-w / 2 + (i * w) / (teeth * 2)) * dir, y + (i % 2 ? -tooth * Math.sign(y) : 0)]);
      poly(c, [...edge(-h / 2, 1), ...edge(h / 2, -1)]);
      c.fill();
    },
  },
  halftone: {
    ad: 'Nokta geçişi',
    draw: (c, w, h) => {
      const rows = 7;
      const step = h / rows;
      const cols = Math.max(2, Math.round(w / step));
      const sw = w / cols;
      for (let r = 0; r < rows; r += 1) {
        const size = step * 0.08 + (step * 0.4 * (r + 1)) / rows;
        for (let i = 0; i < cols; i += 1) { oval(c, -w / 2 + sw * (i + 0.5), -h / 2 + step * (r + 0.5), size, size); c.fill(); }
      }
    },
  },
  tag: { ad: 'Etiket', draw: (c, w, h) => { poly(c, [[-w / 2, 0], [-w / 2 + h * 0.42, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2 + h * 0.42, h / 2]]); c.fill(); } },
  equalizer: {
    ad: 'Ses dalgası',
    draw: (c, w, h) => {
      const next = seeded(5);
      const n = Math.max(7, Math.round((w / h) * 5));
      const sw = w / n;
      for (let i = 0; i < n; i += 1) {
        const tall = h * (0.2 + next() * 0.8);
        roundRect(c, -w / 2 + sw * i + sw * 0.18, -tall / 2, sw * 0.64, tall, sw * 0.32);
        c.fill();
      }
    },
  },
  'chat-left': {
    ad: 'Gelen mesaj',
    draw: (c, w, h) => {
      roundRect(c, -w / 2 + h * 0.14, -h / 2, w - h * 0.14, h, h * 0.4); c.fill();
      poly(c, [[-w / 2, h / 2], [-w / 2 + h * 0.4, h * 0.12], [-w / 2 + h * 0.52, h * 0.46]]); c.fill();
    },
  },
  'chat-right': {
    ad: 'Giden mesaj',
    draw: (c, w, h) => {
      roundRect(c, -w / 2, -h / 2, w - h * 0.14, h, h * 0.4); c.fill();
      poly(c, [[w / 2, h / 2], [w / 2 - h * 0.4, h * 0.12], [w / 2 - h * 0.52, h * 0.46]]); c.fill();
    },
  },
  phone: {
    ad: 'Telefon',
    draw: (c, w, h) => {
      const t = h * 0.045;
      roundRect(c, -w / 2 + t / 2, -h / 2 + t / 2, w - t, h - t, w * 0.16); stroke(c, t);
      roundRect(c, -w * 0.18, -h / 2 + t, w * 0.36, h * 0.055, h * 0.027); c.fill();
    },
  },
  'screen-lines': {
    ad: 'Çizgili zemin',
    draw: (c, w, h) => { for (let i = 0; i < 6; i += 1) c.fillRect(-w / 2, -h / 2 + (h * i) / 5.5, w, h * 0.018); },
  },  // Kutsal mekânlar ve İslam süslemesi: tek renk siluetler; pencere ve kemerler boşluk olarak kalır.
  kabe: {
    ad: 'Kâbe',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath();
      rect(c, 0.16, 0.16, 0.68, 0.8);
      rect(c, 0.16, 0.3, 0.68, 0.07);
      rect(c, 0.6, 0.52, 0.12, 0.3);
      c.fill('evenodd');
      c.beginPath(); rect(c, 0.19, 0.32, 0.62, 0.03); c.fill();
    }),
  },
  'kubbetus-sahra': {
    ad: 'Kubbetü’s-Sahra',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath();
      rect(c, 0.04, 0.6, 0.92, 0.36);
      for (let i = 0; i < 6; i += 1) archHole(c, 0.1 + i * 0.145, 0.7, 0.07, 0.17);
      c.fill('evenodd');
      c.beginPath(); rect(c, 0.02, 0.56, 0.96, 0.05); c.fill();
      c.beginPath();
      rect(c, 0.29, 0.4, 0.42, 0.17);
      for (let i = 0; i < 4; i += 1) archHole(c, 0.335 + i * 0.09, 0.44, 0.04, 0.09);
      c.fill('evenodd');
      c.beginPath(); c.moveTo(0.26, 0.42); c.bezierCurveTo(0.26, 0.22, 0.4, 0.13, 0.5, 0.12); c.bezierCurveTo(0.6, 0.13, 0.74, 0.22, 0.74, 0.42); c.closePath(); c.fill();
      finial(c, 0.5, 0.12, 0.1);
    }),
  },
  'mescid-i-aksa': {
    ad: 'Mescid-i Aksa',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath();
      rect(c, 0.02, 0.56, 0.96, 0.4);
      for (let i = 0; i < 7; i += 1) archHole(c, 0.07 + i * 0.13, 0.68, 0.08, 0.24);
      c.fill('evenodd');
      c.beginPath(); poly(c, [[0, 0.57], [0.5, 0.5], [1, 0.57]]); c.fill();
      c.beginPath(); rect(c, 0.5, 0.36, 0.24, 0.17); c.fill();
      c.beginPath(); c.ellipse(0.62, 0.37, 0.15, 0.17, 0, Math.PI, TAU); c.closePath(); c.fill();
      finial(c, 0.62, 0.2, 0.09);
    }),
  },
  ayasofya: {
    ad: 'Ayasofya',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath(); rect(c, 0.12, 0.64, 0.76, 0.32);
      for (let i = 0; i < 5; i += 1) archHole(c, 0.2 + i * 0.13, 0.74, 0.06, 0.14);
      c.fill('evenodd');
      c.beginPath(); rect(c, 0.2, 0.5, 0.6, 0.15); c.fill();
      for (const x of [0.3, 0.7]) { c.beginPath(); c.ellipse(x, 0.51, 0.13, 0.09, 0, Math.PI, TAU); c.closePath(); c.fill(); }
      c.beginPath(); rect(c, 0.32, 0.38, 0.36, 0.13);
      for (let i = 0; i < 7; i += 1) rect(c, 0.345 + i * 0.047, 0.41, 0.02, 0.06);
      c.fill('evenodd');
      c.beginPath(); c.ellipse(0.5, 0.39, 0.2, 0.14, 0, Math.PI, TAU); c.closePath(); c.fill();
      finial(c, 0.5, 0.25, 0.08);
      for (const [x, t] of [[0.05, 0.034], [0.16, 0.026], [0.84, 0.026], [0.95, 0.034]] as const) minaret(c, x, 0.12, 0.96, t, 0.45);
    }),
  },
  'yesil-kubbe': {
    ad: 'Yeşil Kubbe',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath(); rect(c, 0.14, 0.72, 0.72, 0.24);
      for (let i = 0; i < 5; i += 1) archHole(c, 0.2 + i * 0.125, 0.78, 0.07, 0.15);
      c.fill('evenodd');
      c.beginPath(); rect(c, 0.34, 0.5, 0.32, 0.23); c.fill();
      c.beginPath(); c.moveTo(0.31, 0.52); c.bezierCurveTo(0.29, 0.34, 0.44, 0.3, 0.5, 0.17); c.bezierCurveTo(0.56, 0.3, 0.71, 0.34, 0.69, 0.52); c.closePath(); c.fill();
      finial(c, 0.5, 0.17, 0.09);
      minaret(c, 0.08, 0.06, 0.96, 0.05, 0.32, 0.55);
      minaret(c, 0.92, 0.06, 0.96, 0.05, 0.32, 0.55);
    }),
  },
  sultanahmet: {
    ad: 'Sultanahmet',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath(); rect(c, 0.16, 0.72, 0.68, 0.24);
      for (let i = 0; i < 6; i += 1) archHole(c, 0.21 + i * 0.1, 0.8, 0.05, 0.12);
      c.fill('evenodd');
      for (const x of [0.25, 0.75]) { c.beginPath(); c.ellipse(x, 0.73, 0.08, 0.07, 0, Math.PI, TAU); c.closePath(); c.fill(); }
      for (const x of [0.36, 0.64]) { c.beginPath(); c.ellipse(x, 0.63, 0.1, 0.09, 0, Math.PI, TAU); c.closePath(); c.fill(); }
      c.beginPath(); rect(c, 0.29, 0.62, 0.42, 0.11); c.fill();
      c.beginPath(); rect(c, 0.39, 0.47, 0.22, 0.16); c.fill();
      c.beginPath(); c.ellipse(0.5, 0.48, 0.15, 0.13, 0, Math.PI, TAU); c.closePath(); c.fill();
      finial(c, 0.5, 0.35, 0.07);
      for (const x of [0.12, 0.88]) minaret(c, x, 0.1, 0.96, 0.03, 0.35, 0.55);
      for (const x of [0.03, 0.97]) minaret(c, x, 0.26, 0.96, 0.026, 0.48);
    }),
  },
  lale: {
    ad: 'Lale',
    draw: (c, w, h) => unit(c, w, h, () => {
      c.beginPath();
      c.moveTo(0.5, 0.52); c.bezierCurveTo(0.3, 0.5, 0.22, 0.3, 0.27, 0.06); c.bezierCurveTo(0.34, 0.18, 0.42, 0.24, 0.47, 0.3); c.closePath();
      c.moveTo(0.5, 0.52); c.bezierCurveTo(0.7, 0.5, 0.78, 0.3, 0.73, 0.06); c.bezierCurveTo(0.66, 0.18, 0.58, 0.24, 0.53, 0.3); c.closePath();
      c.moveTo(0.5, 0.5); c.bezierCurveTo(0.4, 0.4, 0.42, 0.16, 0.5, 0.02); c.bezierCurveTo(0.58, 0.16, 0.6, 0.4, 0.5, 0.5); c.closePath();
      c.fill();
      c.beginPath(); c.moveTo(0.485, 0.5); c.quadraticCurveTo(0.47, 0.75, 0.5, 0.98); c.lineTo(0.515, 0.98); c.quadraticCurveTo(0.5, 0.75, 0.515, 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0.49, 0.92); c.bezierCurveTo(0.38, 0.86, 0.24, 0.74, 0.2, 0.56); c.bezierCurveTo(0.3, 0.64, 0.42, 0.72, 0.5, 0.86); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0.51, 0.95); c.bezierCurveTo(0.62, 0.9, 0.76, 0.8, 0.8, 0.62); c.bezierCurveTo(0.7, 0.7, 0.58, 0.78, 0.5, 0.9); c.closePath(); c.fill();
    }),
  },
  'yildiz-gecme': {
    ad: 'Geçme yıldız',
    draw: (c, w, h) => {
      // Sekiz kollu yıldız halkası, ortada dolu daire: Selçuklu ve Osmanlı süslemesi.
      c.beginPath();
      rays(c, w, h, 8, 0.765, true);
      rays(c, w * 0.7, h * 0.7, 8, 0.765, true);
      c.ellipse(0, 0, w * 0.17, h * 0.17, 0, 0, TAU);
      c.fill('evenodd');
    },
  },
  'onlu-yildiz': {
    ad: 'On kollu yıldız',
    draw: (c, w, h) => {
      c.beginPath();
      rays(c, w, h, 10, 0.72, true);
      rays(c, w * 0.66, h * 0.66, 10, 0.72, true);
      poly(c, Array.from({ length: 10 }, (_, i): [number, number] => [Math.cos((i * TAU) / 10) * w * 0.2, Math.sin((i * TAU) / 10) * h * 0.2]), true);
      c.fill('evenodd');
    },
  },
};

export const BASIC_SHAPES = Object.keys(SHAPES);
export const basicShapeName = (name: string) => SHAPES[name]?.ad ?? (parseCalendar(name) ? 'Takvim' : name);
export const isBasicShape = (name: string) => name in SHAPES || parseCalendar(name) !== null;

// ── Takvim ────────────────────────────────────────────────────────────────────

const CAL_FONT = "'Archivo Variable', Archivo, system-ui, sans-serif";

/** Koyu zemine beyaz, açık zemine koyu yazı. */
function contrast(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? '#17171A' : '#FFFFFF';
}

function markAt(c: Ctx, mark: CalSpec['mark'], x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  if (mark === 'kalp') { c.translate(0, size * 0.04); SHAPES.heart.draw(c, size * 1.08, size); }
  else if (mark === 'yildiz') { c.translate(0, size * 0.06); SHAPES.star.draw(c, size * 1.34, size * 1.34); }
  else { c.beginPath(); c.ellipse(0, 0, size / 2, size / 2, 0, 0, TAU); c.fill(); }
  c.restore();
}

function label(c: Ctx, text: string, x: number, y: number, size: number, weight: number) {
  c.font = `${weight} ${Math.max(1, size)}px ${CAL_FONT}`;
  c.fillText(text, x, y);
}

/** Bir ayın ızgarası; (x, y) sol üst köşe. */
function drawMonth(c: Ctx, color: string, year: number, month: number, marks: Set<number>, mark: CalSpec['mark'], x: number, y: number, w: number, h: number, title?: string) {
  const weeks = monthWeeks(year, month);
  const titleH = title ? h * 0.15 : 0;
  const headH = h * (title ? 0.1 : 0.12);
  const rows = 6;
  const rowH = (h - titleH - headH) / rows;
  const colW = w / 7;
  if (title) label(c, title, x + w / 2, y + titleH * 0.5, Math.min(titleH * 0.7, (w / title.length) * 1.6), 800);
  c.globalAlpha = 0.72;
  WEEKDAYS.forEach((d, i) => label(c, title ? d : d[0], x + colW * (i + 0.5), y + titleH + headH * 0.45, Math.min(headH * 0.55, colW * 0.5), 700));
  c.globalAlpha = 1;
  c.fillRect(x + colW * 0.15, y + titleH + headH * 0.86, w - colW * 0.3, Math.max(0.5, h * 0.006));
  const num = Math.min(rowH * (title ? 0.5 : 0.6), colW * (title ? 0.46 : 0.52));
  const ink = contrast(color);
  weeks.forEach((week, r) => week.forEach((day, i) => {
    if (!day) return;
    const cx = x + colW * (i + 0.5);
    const cy = y + titleH + headH + rowH * (r + 0.5);
    if (marks.has(day)) {
      markAt(c, mark, cx, cy, Math.min(rowH, colW) * 0.94);
      c.fillStyle = ink;
      label(c, String(day), cx, cy + num * 0.04, num, 800);
      c.fillStyle = color;
    } else {
      label(c, String(day), cx, cy, num, i >= 5 ? 700 : 500);
    }
  }));
}

function drawCalendar(c: Ctx, spec: CalSpec, w: number, h: number, color: string) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const left = -w / 2;
  const top = -h / 2;
  const upper = (t: string) => t.toLocaleUpperCase('tr-TR');
  if (spec.kind === 'ay') {
    drawMonth(c, color, spec.year, spec.month, new Set(spec.days), spec.mark, left, top, w, h, upper(calendarTitle(spec)));
    return;
  }
  const titleH = h * 0.13;
  label(c, String(spec.year), 0, top + titleH * 0.5, titleH * 0.78, 800);
  const gap = w * 0.025;
  const cellW = (w - gap * 3) / 4;
  const cellH = (h - titleH - gap * 2) / 3;
  for (let m = 1; m <= 12; m += 1) {
    const cx = left + ((m - 1) % 4) * (cellW + gap);
    const cy = top + titleH + Math.floor((m - 1) / 4) * (cellH + gap);
    const nameH = cellH * 0.17;
    label(c, upper(MONTHS[m - 1]), cx + cellW / 2, cy + nameH * 0.5, Math.min(nameH * 0.72, cellW / 6), 800);
    const marks = new Set(spec.days.filter((d) => Math.floor(d / 100) === m).map((d) => d % 100));
    drawMonth(c, color, spec.year, m, marks, spec.mark, cx, cy + nameH, cellW, cellH - nameH);
  }
}

/** Tuvalin dolgu ve çizgi rengiyle şekli çizer. Bilinmeyen ad çizilmez. */
export function drawBasicShape(ctx: Ctx, name: string, w: number, h: number, color: string) {
  const shape = SHAPES[name];
  const calendar = shape ? null : parseCalendar(name);
  if (!shape && !calendar) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (shape) shape.draw(ctx, w, h);
  else drawCalendar(ctx, calendar!, w, h, color);
  ctx.restore();
}
