// Sitenin kendi boyanabilir şekilleri (set 'kt'): bant, mühür, çerçeve, kurdele…
// Tuvale doğrudan çizilir; dosya indirilmez, her çözünürlükte keskindir ve `wide` ile uzatılabilir.
// Her çizim, merkezi (0,0) olan w×h kutusuna yapılır. Renk çağıran tarafından atanır.

type Ctx = CanvasRenderingContext2D;
type Draw = (c: Ctx, w: number, h: number) => void;

const TAU = Math.PI * 2;

function poly(c: Ctx, points: [number, number][]) {
  c.beginPath();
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
function rays(c: Ctx, w: number, h: number, points: number, inner: number) {
  poly(c, Array.from({ length: points * 2 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const k = i % 2 ? inner : 1;
    return [(Math.cos(a) * w * k) / 2, (Math.sin(a) * h * k) / 2];
  }));
}

/** Çizgi kalınlığı yüksekliğe bağlıdır: uzatılan çerçevenin kenarları eşit kalır. */
const stroke = (c: Ctx, width: number) => { c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

const ring = (c: Ctx, w: number, h: number, t: number) => { oval(c, 0, 0, w / 2 - t / 2, h / 2 - t / 2); stroke(c, t); };

/** Sabit tohumlu sayı üreteci: konfeti her çizimde aynı görünür. */
function seeded(seed: number) {
  let n = seed;
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}

const CONFETTI = ['#CF3128', '#F2B200', '#1D47C4', '#2E8B3D', '#E0306E', '#F26A1B', '#6A2C91', '#1D9BD8'];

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
};

export const BASIC_SHAPES = Object.keys(SHAPES);
export const basicShapeName = (name: string) => SHAPES[name]?.ad ?? name;
export const isBasicShape = (name: string) => name in SHAPES;

/** Tuvalin dolgu ve çizgi rengiyle şekli çizer. Bilinmeyen ad çizilmez. */
export function drawBasicShape(ctx: Ctx, name: string, w: number, h: number, color: string) {
  const shape = SHAPES[name];
  if (!shape) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  shape.draw(ctx, w, h);
  ctx.restore();
}
