// Videonun zeminleri ve uçuşan parçacıkları: aynı an her zaman aynı kareyi verir (önizleme = indirilen dosya).
import type { BackgroundId, ParticleId } from '@/lib/video/model';
import type { Beat } from '@/lib/video/ritim';

export interface Paint {
  ctx: CanvasRenderingContext2D;
  w: number; h: number;
  /** Videonun saniyesi. */
  t: number;
  beat: Beat;
  power: number;
  a: string; b: string;
  accent: string;
}

const TAU = Math.PI * 2;
/** Sabit tohumlu 0–1 sayı. */
export const noise = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const alpha = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`; };
export function mix(x: string, y: string, t: number): string {
  const p = rgb(x); const q = rgb(y);
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
/** 0 koyu – 1 açık. */
export const luma = (hex: string) => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

const DRAW: Record<BackgroundId, (p: Paint, art: CanvasImageSource | null) => void> = {
  duz: () => {},
  isik: ({ ctx, w, h, b, beat, power }) => {
    const r = Math.max(w, h) * (0.52 + 0.06 * beat.pulse * power);
    const g = ctx.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h * 0.46, r);
    g.addColorStop(0, b); g.addColorStop(0.45, alpha(b, 0.55)); g.addColorStop(1, alpha(b, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  },
  gunes: ({ ctx, w, h, t, b, beat, power }) => {
    const n = 14; const r = Math.hypot(w, h);
    ctx.fillStyle = b; ctx.translate(w / 2, h * 0.5); ctx.rotate(t * 0.16 + 0.04 * beat.pulse * power);
    ctx.beginPath();
    for (let i = 0; i < n; i += 1) { ctx.moveTo(0, 0); ctx.arc(0, 0, r, (i / n) * TAU, ((i + 0.5) / n) * TAU); ctx.closePath(); }
    ctx.fill();
  },
  serit: ({ ctx, w, h, t, b }) => {
    const s = Math.min(w, h) * 0.17; const r = Math.hypot(w, h);
    ctx.fillStyle = b; ctx.translate(w / 2, h / 2); ctx.rotate(-0.5);
    for (let x = -r + ((t * s * 0.55) % (2 * s)) - 2 * s; x < r; x += 2 * s) ctx.fillRect(x, -r, s, 2 * r);
  },
  nokta: ({ ctx, w, h, t, b, beat, power }) => {
    const s = Math.min(w, h) / 11; ctx.fillStyle = b; ctx.beginPath();
    for (let y = -1; y < h / s + 1; y += 1) for (let x = -1; x < w / s + 1; x += 1) {
      const px = (x + (y % 2 ? 0.5 : 0)) * s; const py = y * s;
      const d = Math.hypot(px - w / 2, py - h / 2) / Math.max(w, h);
      const r = s * (0.1 + 0.3 * d + 0.09 * Math.sin(t * 2 - d * 14) + 0.12 * beat.pulse * power);
      if (r > 0) { ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
    }
    ctx.fill();
  },
  halka: ({ ctx, w, h, t, b, beat, power }) => {
    const step = Math.min(w, h) * 0.22; const max = Math.hypot(w, h) / 2 + step;
    ctx.strokeStyle = b; ctx.lineWidth = step * (0.42 + 0.14 * beat.pulse * power);
    for (let r = (t * step * 0.6) % step; r < max; r += step) { ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(1, r), 0, TAU); ctx.stroke(); }
  },
  dalga: ({ ctx, w, h, t, a, b, beat, power }) => {
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = mix(a, b, (i + 1) / 5);
      const y0 = h * (0.34 + i * 0.15); const amp = h * 0.028 * (1 + 0.8 * beat.energy * power);
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 48) ctx.lineTo(x, y0 + Math.sin((x / w) * TAU * (1 + i * 0.22) + t * (0.8 + i * 0.25) + i * 1.7) * amp);
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    }
  },
  ekolayzer: ({ ctx, w, h, t, b, beat, power }) => {
    const n = w > h ? 28 : 16; const s = w / n; ctx.fillStyle = b;
    for (let i = 0; i < n; i += 1) {
      const c = 1 - Math.abs((i + 0.5) / n - 0.5) * 1.1;
      const v = c * (0.12 + 0.5 * beat.energy * power * (0.45 + 0.55 * Math.abs(Math.sin(t * (3.1 + noise(i) * 4) + i))) + 0.22 * beat.pulse * power * noise(i + 9));
      ctx.fillRect(i * s + s * 0.14, h / 2 - (h * v) / 2, s * 0.72, h * v);
    }
  },
  izgara: ({ ctx, w, h, t, a, b, accent, beat, power }) => {
    const y0 = h * 0.6; const r = Math.min(w, h) * 0.36;
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(w / 2, y0 - r * 0.55, r * (1 + 0.04 * beat.pulse * power), 0, TAU); ctx.fill();
    ctx.fillStyle = a;
    for (let i = 0; i < 6; i += 1) ctx.fillRect(0, y0 - r * 0.62 + i * r * 0.17, w, r * (0.02 + i * 0.014));
    ctx.fillStyle = a; ctx.fillRect(0, y0, w, h - y0);
    ctx.strokeStyle = b; ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.0035);
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(w, y0);
    for (let i = -14; i <= 14; i += 1) { ctx.moveTo(w / 2 + i * w * 0.045, y0); ctx.lineTo(w / 2 + i * w * 0.42, h); }
    for (let i = 0; i < 10; i += 1) { const k = ((i + ((t * 0.9) % 1)) / 10) ** 2.4; ctx.moveTo(0, y0 + (h - y0) * k); ctx.lineTo(w, y0 + (h - y0) * k); }
    ctx.stroke();
  },
  kare: ({ ctx, w, h, t, b }) => {
    const s = Math.min(w, h) / 5; const d = (t * s * 0.45) % (2 * s); ctx.fillStyle = b;
    for (let y = -2; y < h / s + 2; y += 1) for (let x = -2; x < w / s + 2; x += 1) if ((x + y) % 2 === 0) ctx.fillRect(x * s + d - s, y * s + d - s, s, s);
  },
  bokeh: ({ ctx, w, h, t, b, accent, beat, power }) => {
    for (let i = 0; i < 22; i += 1) {
      const r = Math.min(w, h) * (0.03 + 0.1 * noise(i)) * (1 + 0.16 * beat.pulse * power);
      const x = w * noise(i + 50) + Math.sin(t * 0.5 + i) * w * 0.04;
      const y = ((h * noise(i + 90) - t * h * 0.02 * (0.5 + noise(i + 7))) % (h + 2 * r) + h + 2 * r) % (h + 2 * r) - r;
      ctx.fillStyle = alpha(i % 3 ? b : accent, 0.12 + 0.24 * noise(i + 20));
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  },
  spot: ({ ctx, w, h, t, b, accent, beat, power }) => {
    // Tavandan inen dört ışık huzmesi müzikle sallanır.
    [0.12, 0.38, 0.62, 0.88].forEach((x, i) => {
      const a = Math.sin(t * (0.9 + 0.15 * i) + i * 1.7) * 0.42; const len = h * 1.25; const half = Math.min(w, h) * (0.15 + 0.05 * beat.pulse * power);
      ctx.save(); ctx.translate(w * x, -h * 0.04); ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, 0, len);
      const c = i % 2 ? accent : b;
      g.addColorStop(0, alpha(c, 0.75)); g.addColorStop(1, alpha(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-half * 0.12, 0); ctx.lineTo(half * 0.12, 0); ctx.lineTo(half, len); ctx.lineTo(-half, len); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  },
  uzay: ({ ctx, w, h, t, b, accent, beat, power }) => {
    // Yıldızlar ortadan bakana doğru akar.
    const r = Math.hypot(w, h) / 2; ctx.translate(w / 2, h * 0.47); ctx.lineCap = 'round';
    for (let i = 0; i < 110; i += 1) {
      const a = noise(i) * TAU; const k = (noise(i + 40) + t * (0.16 + 0.2 * noise(i + 80))) % 1; const d = k * k * r; const tail = Math.max(0, d - r * k * 0.05 * (1 + 1.6 * beat.energy * power));
      ctx.strokeStyle = alpha(i % 6 ? b : accent, 0.25 + 0.75 * k); ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.0055 * k);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * tail, Math.sin(a) * tail); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); ctx.stroke();
    }
  },
  haber: ({ ctx, w, h, t, b, accent }) => {
    // Haber stüdyosu: akan çizgili bantlar ve alttaki kalın şerit.
    const s = h * 0.05; ctx.fillStyle = b;
    for (let i = 0; i < 9; i += 1) { const y = h * (0.06 + i * 0.105); const x = ((noise(i) * 2 * w + t * w * (0.12 + 0.1 * noise(i + 5)) * (i % 2 ? 1 : -1)) % (2 * w) + 2 * w) % (2 * w) - w; ctx.fillRect(x, y, w * 0.85, s * (0.5 + noise(i + 9))); }
    const y = h * 0.8; const c = Math.min(w, h) * 0.09; ctx.fillStyle = accent; ctx.fillRect(0, y, w, c);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y, w, c); ctx.clip(); ctx.fillStyle = alpha(b, 0.55);
    for (let x = -c * 2 - ((t * c * 1.2) % (c * 2)); x < w + c * 2; x += c * 2) { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + c * 1.6, y); ctx.lineTo(x + c * 0.6, y + c); ctx.lineTo(x, y + c); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  },
  film: ({ ctx, w, h, t, b, beat, power }) => {
    // İki yandan akan film delikleri ve ortada hafif ışık.
    const g = ctx.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h * 0.46, Math.max(w, h) * (0.46 + 0.05 * beat.pulse * power));
    g.addColorStop(0, alpha(b, 0.85)); g.addColorStop(1, alpha(b, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const s = Math.min(w, h) * 0.05; const gap = s * 1.9; ctx.fillStyle = alpha(b, 0.9);
    for (let y = -gap + ((t * gap * 1.6) % gap); y < h + gap; y += gap) { ctx.fillRect(s * 0.45, y, s * 0.8, s); ctx.fillRect(w - s * 1.25, y, s * 0.8, s); }
  },
  patlak: ({ ctx, w, h, t, b, accent, beat, power }) => {
    // Çizgi roman: köşeden büyüyen noktalar ve ortada dikenli patlama.
    const s = Math.min(w, h) / 16; ctx.fillStyle = b; ctx.beginPath();
    for (let y = 0; y < h / s + 1; y += 1) for (let x = 0; x < w / s + 1; x += 1) { const r = s * 0.62 * Math.max(0, (x * s) / w * 0.5 + (y * s) / h * 0.6 - 0.18); if (r > 0.5) { const px = (x + (y % 2) / 2) * s; ctx.moveTo(px + r, y * s); ctx.arc(px, y * s, r, 0, TAU); } }
    ctx.fill(); ctx.translate(w / 2, h * 0.52); ctx.rotate(0.05 * Math.sin(t * 2)); ctx.fillStyle = accent; ctx.beginPath();
    const big = Math.min(w, h) * (0.5 + 0.06 * beat.pulse * power);
    for (let i = 0; i < 36; i += 1) { const r = big * (i % 2 ? 0.74 : 0.98 + 0.2 * noise(i + Math.floor(t * 4))); const a = (i / 36) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  },
  foto: ({ ctx, w, h, t, a }, art) => {
    if (!art) return;
    const src = art as HTMLCanvasElement;
    const k = Math.max(w / src.width, h / src.height) * (1.25 + 0.06 * Math.sin(t * 0.4));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, w / 2 - (src.width * k) / 2 + Math.sin(t * 0.3) * w * 0.05, h / 2 - (src.height * k) / 2, src.width * k, src.height * k);
    ctx.fillStyle = alpha(a, 0.45); ctx.fillRect(0, 0, w, h);
  },
};

export function drawBackground(kind: BackgroundId, p: Paint, art: CanvasImageSource | null) {
  const { ctx, w, h } = p;
  ctx.fillStyle = p.a;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  DRAW[kind](p, art);
  ctx.restore();
}

const PARTY = ['#FFC51B', '#1D47C4', '#CF3128', '#55AE58', '#F26A1B', '#F5A9B8'];

/** Bir parçacığın biçimi: merkezde, `s` yarı boyunda çizilir. */
const SHAPE: Record<Exclude<ParticleId, 'yok'>, (ctx: CanvasRenderingContext2D, s: number, i: number, p: Paint) => void> = {
  konfeti: (ctx, s, i, p) => { ctx.fillStyle = [...PARTY, p.accent][i % 7]; ctx.scale(1, Math.cos(p.t * 5 + i)); if (i % 3) ctx.fillRect(-s * 0.5, -s * 0.9, s, s * 1.8); else { ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, TAU); ctx.fill(); } },
  kalp: (ctx, s, i, p) => {
    ctx.fillStyle = i % 3 ? '#E5384F' : p.accent; ctx.beginPath(); ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 1.7, -s * 0.2, -s * 0.8, -s * 1.3, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.8, -s * 1.3, s * 1.7, -s * 0.2, 0, s); ctx.fill();
  },
  yildiz: (ctx, s, i, p) => {
    ctx.fillStyle = i % 2 ? '#FFC51B' : p.accent; ctx.beginPath();
    for (let k = 0; k < 10; k += 1) { const r = k % 2 ? s * 0.45 : s; const a = (k / 10) * TAU - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  },
  kar: (ctx, s, i) => {
    ctx.strokeStyle = '#FFFFFF'; ctx.fillStyle = '#FFFFFF';
    if (i % 2) { ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, TAU); ctx.fill(); return; }
    ctx.lineWidth = s * 0.18; ctx.beginPath();
    for (let k = 0; k < 6; k += 1) { const a = (k / 6) * TAU; const c = Math.cos(a); const n = Math.sin(a); ctx.moveTo(0, 0); ctx.lineTo(c * s, n * s); ctx.moveTo(c * s * 0.6 - n * s * 0.25, n * s * 0.6 + c * s * 0.25); ctx.lineTo(c * s * 0.45, n * s * 0.45); ctx.lineTo(c * s * 0.6 + n * s * 0.25, n * s * 0.6 - c * s * 0.25); }
    ctx.stroke();
  },
  balon: (ctx, s, i, p) => {
    ctx.fillStyle = [...PARTY, p.accent][i % 7]; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.5, s * 1.85, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, s * 1.75); ctx.lineTo(-s * 0.25, s * 2.15); ctx.lineTo(s * 0.25, s * 2.15); ctx.fill();
    ctx.strokeStyle = 'rgba(20,20,24,.35)'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(0, s * 2.1); ctx.quadraticCurveTo(s * 0.5, s * 3.2, 0, s * 4.4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-s * 0.55, -s * 0.7, s * 0.25, s * 0.45, 0.5, 0, TAU); ctx.fill();
  },
  cekirdek: (ctx, s) => {
    ctx.fillStyle = '#5B3220'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s * 1.15, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2E170D'; ctx.lineWidth = s * 0.17; ctx.beginPath(); ctx.moveTo(0, -s); ctx.bezierCurveTo(s * 0.5, -s * 0.35, -s * 0.5, s * 0.35, 0, s); ctx.stroke();
  },
  sim: (ctx, s, i, p) => {
    ctx.globalAlpha *= 0.35 + 0.65 * Math.abs(Math.sin(p.t * (2 + noise(i) * 3) + i)); ctx.fillStyle = i % 3 ? '#FFF3C4' : p.accent;
    ctx.beginPath(); for (let k = 0; k < 8; k += 1) { const r = k % 2 ? s * 0.16 : s; const a = (k / 8) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
  },
  yaprak: (ctx, s, i) => {
    ctx.fillStyle = ['#D9822B', '#B5482A', '#E3B23C', '#7C9A4B'][i % 4]; ctx.beginPath(); ctx.moveTo(0, -s * 1.2); ctx.quadraticCurveTo(s, -s * 0.2, 0, s * 1.2); ctx.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.2); ctx.fill();
  },
};

const RISING = new Set<ParticleId>(['balon', 'kalp']);

/** `front`: kupanın önünden geçen az sayıda büyük parça; değilse arkadaki küçükler. */
export function drawParticles(kind: ParticleId, p: Paint, front: boolean) {
  if (kind === 'yok') return;
  const { ctx, w, h, t, beat, power } = p;
  const m = Math.min(w, h);
  const count = kind === 'balon' ? (front ? 3 : 9) : front ? 9 : 34;
  for (let n = 0; n < count; n += 1) {
    const i = n + (front ? 500 : 0);
    const s = m * (front ? 0.02 : 0.011) * (0.6 + 0.9 * noise(i)) * (kind === 'balon' ? 1.9 : 1) * (1 + 0.25 * beat.pulse * power);
    const speed = (0.1 + 0.12 * noise(i + 3)) * (front ? 1.5 : 1) * (kind === 'kar' || kind === 'sim' ? 0.6 : 1);
    const pad = m * 0.2; const span = h + 2 * pad;
    const run = (noise(i + 11) * span + t * speed * h) % span;
    const y = RISING.has(kind) ? h + pad - run : run - pad;
    // Öndekiler kenarlarda kalır, baskıyı örtmez.
    const base = front ? (n % 2 ? 0.02 + 0.13 * noise(i + 5) : 0.85 + 0.13 * noise(i + 5)) : noise(i + 5);
    const x = base * w + Math.sin(t * (0.7 + noise(i + 8)) + i) * m * 0.035;
    ctx.save();
    ctx.globalAlpha = front ? 0.95 : 0.85;
    ctx.translate(x, y);
    if (kind !== 'balon') ctx.rotate(kind === 'kalp' ? 0.3 * Math.sin(t * 2 + i) : t * (noise(i + 2) - 0.5) * 4 + i);
    SHAPE[kind](ctx, s, i, p);
    ctx.restore();
  }
}
