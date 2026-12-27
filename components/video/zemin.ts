// Videonun zeminleri ve uçuşan parçacıkları: aynı an her zaman aynı kareyi verir (önizleme = indirilen dosya).
import { BackgroundId, PHOTOS, ParticleId, PhotoId } from '@/lib/video/model';
import { photoOf } from './resim';
import { BANDS, Beat, Hit, Rhythm, bigHits, meanOf, topHits } from '@/lib/video/ritim';

export interface Paint {
  ctx: CanvasRenderingContext2D;
  w: number; h: number;
  /** Videonun saniyesi. */
  t: number;
  beat: Beat;
  rhythm: Rhythm;
  /** Videonun uzunluğu (saniye). */
  seconds: number;
  power: number;
  /** Hikâye: zeminin önünde kupanın durduğu masa vardır. */
  masa?: boolean;
  a: string; b: string;
  accent: string;
}

/** `t` anından önceki `span` saniyede duyulan vuruşlar, eskiden yeniye; `i` vuruşun sırasıdır. */
function heard(r: Rhythm, t: number, span: number, voices: Hit['voice'][]): { h: Hit; i: number; age: number }[] {
  const out: { h: Hit; i: number; age: number }[] = [];
  for (let i = 0; i < r.hits.length; i += 1) {
    const h = r.hits[i];
    if (h.t > t) break;
    if (t - h.t <= span && voices.includes(h.voice)) out.push({ h, i, age: t - h.t });
  }
  return out;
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

/** Sekiz köşeli yıldız: üst üste iki kare. */
function star8(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  for (let k = 0; k < 16; k += 1) {
    const q = k % 2 ? r * 0.765 : r; const n = (k / 16) * TAU;
    if (k) ctx.lineTo(x + Math.cos(n) * q, y + Math.sin(n) * q); else ctx.moveTo(x + q, y);
  }
  ctx.closePath();
}
/** Dolgulu hilal: dış yayı `r`, açıklığı sağa bakar. */
function crescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const bx = x + r * 0.36; const ir = r * 0.8;
  const cut = Math.acos((0.36 * 0.36 + 1 - 0.64) / (2 * 0.36));
  ctx.moveTo(x + Math.cos(cut) * r, y + Math.sin(cut) * r);
  ctx.arc(x, y, r, cut, TAU - cut);
  const back = Math.atan2(-Math.sin(cut) * r, x + Math.cos(cut) * r - bx);
  ctx.arc(bx, y, ir, back, -back, true);
  ctx.closePath();
}
/** Sivri kemer; `x` orta, `y` taban. */
function arch(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, spring: number, rise: number) {
  ctx.moveTo(x - half, y); ctx.lineTo(x - half, y - spring);
  ctx.bezierCurveTo(x - half, y - spring - rise * 0.55, x - half * 0.42, y - spring - rise * 0.78, x, y - spring - rise);
  ctx.bezierCurveTo(x + half * 0.42, y - spring - rise * 0.78, x + half, y - spring - rise * 0.55, x + half, y - spring);
  ctx.lineTo(x + half, y);
}
/** Zincirli kandil; (0,0) camın ortasıdır. */
function lamp(ctx: CanvasRenderingContext2D, s: number, metal: string, glass: string) {
  ctx.fillStyle = metal; ctx.strokeStyle = metal; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); for (const k of [-1, 0, 1]) { ctx.moveTo(0, -s * 2.1); ctx.lineTo(k * s * 0.5, -s * 0.82); } ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -s * 2.15, s * 0.13, 0, TAU); ctx.fill();
  ctx.fillRect(-s * 0.62, -s * 0.9, s * 1.24, s * 0.16);
  ctx.fillStyle = glass; ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.74);
  ctx.bezierCurveTo(-s * 0.2, -s * 0.3, -s * 0.95, -s * 0.1, -s * 0.72, s * 0.38); ctx.quadraticCurveTo(-s * 0.5, s * 0.85, 0, s * 0.88);
  ctx.quadraticCurveTo(s * 0.5, s * 0.85, s * 0.72, s * 0.38); ctx.bezierCurveTo(s * 0.95, -s * 0.1, s * 0.2, -s * 0.3, s * 0.55, -s * 0.74); ctx.fill();
  ctx.fillStyle = metal; ctx.fillRect(-s * 0.3, s * 0.86, s * 0.6, s * 0.13); ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.98); ctx.lineTo(s * 0.12, s * 0.98); ctx.lineTo(0, s * 1.35); ctx.fill();
}
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string, power: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(hex, power)); g.addColorStop(1, alpha(hex, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** Gökyüzünde kımıldamayan, usulca parlayan yıldızlar. */
function nightStars({ ctx, w, h, t }: Paint, count: number, low: number) {
  const m = Math.min(w, h); ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < count; i += 1) {
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * (0.5 + noise(i + 9)) + i));
    ctx.beginPath(); ctx.arc(noise(i) * w, noise(i + 50) * h * low, m * (0.0015 + 0.003 * noise(i + 7)), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Aydınlık fotoğraflar beyaz yazı için daha çok koyulaşır; ötekiler olduğu gibi kalır. */
const BRIGHT: PhotoId[] = ['r-avlu', 'r-sabah', 'r-pencere', 'r-dukkan', 'r-hastane', 'r-sinif', 'r-kitaplik', 'r-sofra', 'r-kapi', 'r-koy', 'r-zeytin', 'r-durak', 'r-sahil', 'r-park', 'r-kudus'];

/** Fotoğraf: çok yavaş yaklaşır; yazının geldiği üst bölüm zemin rengiyle koyulaşır. */
const photo = (kind: PhotoId) => ({ ctx, w, h, t, seconds, a, masa }: Paint) => {
  const image = photoOf(kind, masa);
  if (!image) return;
  const run = Math.min(1, t / Math.max(1, seconds));
  const k = Math.max(w / image.naturalWidth, h / image.naturalHeight) * (masa ? 1.02 + 0.04 * run : 1.03 + 0.1 * run);
  const iw = image.naturalWidth * k; const ih = image.naturalHeight * k;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, (w - iw) / 2 + (run - 0.5) * w * 0.02, (h - ih) / 2, iw, ih);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const dim = (BRIGHT.includes(kind) ? 1 : 0.4) * (masa ? 0.7 : 1);
  g.addColorStop(0, alpha(a, 0.5 * dim)); g.addColorStop(0.36, alpha(a, 0.4 * dim)); g.addColorStop(0.62, alpha(a, 0.1 * dim)); g.addColorStop(1, alpha(a, (masa ? 0.15 : 0.4) * dim));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
};

/** Kanat çırpan kuş sürüsü: `y` sürünün ortası, `spread` dağılımı, `size` boyu (oran). */
function flock({ ctx, w, h, t, rhythm, power }: Paint, count: number, y: number, spread: number, color: string, size: number) {
  const m = Math.min(w, h); const pace = (rhythm.bpm / 60) * (power > 0.4 ? 1 : 0.5);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const deep = 0.55 + 0.45 * noise(i + 8); const x = ((noise(i) * 1.3 + t * (0.03 + 0.022 * deep)) % 1.3 - 0.15) * w;
    const cy = h * (y + spread * (noise(i + 5) - 0.3)) - x * 0.05 + Math.sin(t * 0.9 + i) * m * 0.012; const s = m * 0.034 * size * deep;
    const f = Math.sin(t * pace * TAU + i * 2.1); const tip = -s * (0.25 + 0.75 * f);
    ctx.save(); ctx.translate(x, cy); ctx.rotate(-0.1); ctx.globalAlpha = 0.5 + 0.5 * deep;
    ctx.beginPath(); ctx.moveTo(-s * 0.75, s * 0.1); ctx.quadraticCurveTo(0, -s * 0.2, s * 0.62, -s * 0.08); ctx.quadraticCurveTo(s * 0.2, s * 0.24, -s * 0.75, s * 0.1); ctx.fill();
    for (const k of [1, 0.72]) { ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.04); ctx.quadraticCurveTo(s * 0.12 * k, tip * 0.7, -s * 0.45 * k, tip * 1.15 * k); ctx.quadraticCurveTo(-s * 0.2, tip * 0.3, -s * 0.22, s * 0.05); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
}

const DRAW: Record<BackgroundId, (p: Paint, art: CanvasImageSource | null) => void> = {
  ...(Object.fromEntries((Object.keys(PHOTOS) as PhotoId[]).map((id) => [id, photo(id)])) as Record<PhotoId, ReturnType<typeof photo>>),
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
  ekolayzer: ({ ctx, w, h, t, b, beat, power, rhythm }) => {
    // Ortada pes, kenarda tiz; her çubuk kendi bandının sesiyle uzar, ses kenarlara doğru yayılır.
    const n = w > h ? 28 : 16; const s = w / n; ctx.fillStyle = b;
    for (let i = 0; i < n; i += 1) {
      const far = Math.abs((i + 0.5) / n - 0.5) * 2; const at = far * (BANDS - 1); const k = Math.floor(at);
      const e = Math.max(0, t - far * 0.09) * 60; const level = (band: number) => rhythm.bands[Math.min(BANDS - 1, band)]?.[Math.min(rhythm.energy.length - 1, Math.round(e))] ?? 0;
      const v = (1 - 0.45 * far) * (0.1 + (0.15 + 0.62 * power) * (level(k) * (1 - at + k) + level(k + 1) * (at - k)) * (0.8 + 0.2 * noise(i)) + 0.08 * beat.pulse * power);
      ctx.fillRect(i * s + s * 0.14, h / 2 - (h * v) / 2, s * 0.72, h * v);
    }
  },
  ses: ({ ctx, w, h, t, b, accent, power, rhythm }) => {
    // Sesin kendi dalgası akar: çalınan kısım vurgu renginde geride kalır, gelecek olan karşıdan gelir.
    const n = w > h ? 90 : 54; const s = w / n; const span = 2.6; const step = span / n; const first = Math.floor((t - span / 2) / step);
    for (let k = 0; k <= n + 1; k += 1) {
      const at = (first + k) * step; const x = ((at - t) / span + 0.5) * w; const v = at < 0 ? 0.02 : Math.max(0.02, meanOf(rhythm.energy, at, at + step));
      const near = Math.exp(-(((x - w / 2) / (w * 0.16)) ** 2)); const y = h * (0.05 + 0.4 * power) * v * (0.75 + 0.35 * near);
      ctx.fillStyle = at <= t ? accent : b; ctx.fillRect(x + s * 0.16, h * 0.5 - y / 2 - s * 0.3, s * 0.68, y + s * 0.6);
    }
  },
  iz: ({ ctx, w, h, t, b, accent, beat, power, rhythm, seconds }) => {
    // Bütün videonun sesi kupanın çevresinde bir halkadır: her sesin halkası başka görünür, çalındıkça dolar.
    const n = 132; const m = Math.min(w, h); const r = m * (0.36 + 0.012 * beat.pulse * power); const now = t / seconds;
    ctx.translate(w / 2, h * 0.52); ctx.lineCap = 'round'; ctx.lineWidth = m * 0.0095;
    for (let i = 0; i < n; i += 1) {
      const p = i / n; const a = p * TAU - Math.PI / 2; const v = meanOf(rhythm.energy, p * seconds, (p + 1 / n) * seconds); const close = Math.exp(-((((p - now) * n) / 2.5) ** 2));
      const reach = r + m * (0.012 + 0.12 * v + 0.07 * close * beat.energy); ctx.strokeStyle = p <= now ? accent : b;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach); ctx.stroke();
    }
  },
  sok: ({ ctx, w, h, t, b, accent, beat, power, rhythm }) => {
    // Her davul vuruşu kupadan yayılan bir halkadır; ezgi ince, davul kalın halka bırakır.
    const max = Math.hypot(w, h) * 0.62; ctx.translate(w / 2, h * 0.52);
    const glow = max * (0.3 + 0.07 * beat.pulse * power); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, glow, 0, TAU); ctx.fill();
    heard(rhythm, t, 1.5, [0, 1]).forEach(({ h: x, age }) => {
      const e = 1 - (1 - age / 1.5) ** 2; ctx.strokeStyle = alpha(x.voice ? b : accent, (1 - age / 1.5) * (x.voice ? 0.8 : 0.95));
      ctx.lineWidth = Math.max(1, max * (x.voice ? 0.02 : 0.07) * x.power * (1 - age / 1.5)); ctx.beginPath(); ctx.arc(0, 0, glow * 0.8 + e * max, 0, TAU); ctx.stroke();
    });
  },
  pist: ({ ctx, w, h, t, a, b, accent, power, rhythm }) => {
    // Işıklı dans pisti: vuruş karoları yakar, sönerken yenileri yanar. Göz güvenliği için sık vuruşlar yalnız birkaç karo yakar.
    const s = Math.min(w, h) / 6; const cols = Math.ceil(w / s); const rows = Math.ceil(h / s); const lit = heard(rhythm, t, 0.9, [0, 1, 2]); const big = bigHits(rhythm);
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const id = y * 31 + x; let v = 0; let c = b;
      lit.forEach(({ h: hit, i, age }) => { if (noise(id * 1.7 + i * 13.3) < (big.has(i) ? 0.8 : 0.96)) return; const k = hit.power * Math.exp(-age * 4); if (k > v) { v = k; c = hit.voice === 1 ? accent : hit.voice ? mix(b, '#FFFFFF', 0.55) : b; } });
      ctx.fillStyle = mix(a, c, Math.min(1, 0.1 + 0.9 * v * (0.4 + 0.6 * power))); ctx.fillRect(x * s + s * 0.04, y * s + s * 0.04, s * 0.92, s * 0.92);
    }
  },
  tablo: ({ ctx, w, h, t, a, b, accent, rhythm }) => {
    // Ses resim yapar: her vuruş bir boya lekesi bırakır, video bitince o sese ait tek bir tablo kalır.
    const m = Math.min(w, h); const inks = [b, accent, mix(b, accent, 0.5), mix(b, '#FFFFFF', 0.35), mix(accent, a, 0.35)];
    const kept = topHits(rhythm, 150);
    heard(rhythm, t, 999, [0, 1, 2]).forEach(({ h: x, i, age }) => {
      if (!kept.has(i)) return;
      const e = Math.min(1, age / 0.14); const size = m * (x.voice === 0 ? 0.13 : x.voice === 1 ? 0.075 : 0.03) * (0.45 + 0.75 * x.power) * (1 - (1 - e) ** 3);
      // Pes sesler aşağıya, tizler yukarıya düşer.
      const px = w * (0.04 + 0.92 * noise(i * 3.1 + 5)); const py = h * (x.voice === 0 ? 0.5 + 0.48 * noise(i + 17) : x.voice === 1 ? 0.2 + 0.7 * noise(i + 17) : 0.03 + 0.9 * noise(i + 17));
      ctx.fillStyle = inks[Math.floor(noise(i + 3) * inks.length)]; ctx.beginPath();
      for (let k = 0; k < 26; k += 1) { const n = (k / 26) * TAU; const r = size * (0.78 + 0.3 * noise(i * 7 + k)); ctx.lineTo(px + Math.cos(n) * r, py + Math.sin(n) * r); }
      ctx.closePath(); ctx.fill();
      for (let k = 0; k < 5; k += 1) { const n = noise(i * 11 + k) * TAU; const d = size * (1.2 + 0.9 * noise(i * 5 + k)) * e; const r = size * 0.16 * noise(i * 9 + k); ctx.beginPath(); ctx.arc(px + Math.cos(n) * d, py + Math.sin(n) * d, r, 0, TAU); ctx.fill(); }
    });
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
  girih: ({ ctx, w, h, t, b, beat, power }) => {
    // Sekiz köşeli yıldız ve haç bezemesi: karo karo, çok yavaş kayar; ortası kupaya yer bırakmak için söner.
    const m = Math.min(w, h); const s = m / 4.4; const drift = (t * m * 0.012) % s;
    ctx.strokeStyle = b; ctx.lineWidth = m * 0.0065; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let y = -1; y < h / s + 2; y += 1) for (let x = -1; x < w / s + 2; x += 1) {
      const cx = x * s - drift; const cy = y * s - drift;
      star8(ctx, cx, cy, s * 0.5); star8(ctx, cx, cy, s * 0.27);
      ctx.moveTo(cx + s * 0.5, cy + s * 0.27); ctx.lineTo(cx + s * 0.73, cy + s * 0.5); ctx.lineTo(cx + s * 0.5, cy + s * 0.73); ctx.lineTo(cx + s * 0.27, cy + s * 0.5); ctx.closePath();
    }
    ctx.stroke();
    glow(ctx, w / 2, h * 0.52, Math.max(w, h) * 0.42, b, 0.55 + 0.1 * beat.pulse * power);
  },
  hilal: (p) => {
    const { ctx, w, h, t, b, accent } = p; const m = Math.min(w, h); const tall = h > w * 1.2;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(b, 0)); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    nightStars(p, 70, 0.75);
    const x = w * (tall ? 0.5 : 0.8); const y = h * (tall ? 0.6 : 0.58); const r = m * (tall ? 0.44 : 0.27);
    glow(ctx, x, y, r * 1.9, accent, 0.22 + 0.04 * Math.sin(t * 0.9));
    ctx.translate(x, y); ctx.rotate(-0.5 + 0.03 * Math.sin(t * 0.4)); ctx.fillStyle = accent; ctx.globalAlpha = tall ? 0.8 : 1; ctx.beginPath(); crescent(ctx, 0, 0, r); ctx.fill();
  },
  cami: (p) => {
    const { ctx, w, h, t, a, b, accent } = p; const m = Math.min(w, h);
    const g = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.86); g.addColorStop(0, alpha(accent, 0)); g.addColorStop(1, alpha(accent, 0.62)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (luma(a) < 0.35) nightStars(p, 34, 0.35);
    glow(ctx, w * 0.5, h * 0.7, m * 0.7, accent, 0.4 + 0.05 * Math.sin(t * 0.7));
    // Kuşlar.
    ctx.strokeStyle = alpha(b, 0.85); ctx.lineWidth = m * 0.005; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const x = ((noise(i) + t * (0.018 + 0.01 * noise(i + 2))) % 1.2 - 0.1) * w; const y = h * (0.36 + 0.12 * noise(i + 5)) + Math.sin(t + i) * m * 0.01; const s = m * (0.014 + 0.01 * noise(i + 8)); const f = Math.sin(t * 5 + i * 2) * s * 0.5;
      ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - f);
    }
    ctx.stroke();
    const mosque = (cx: number, base: number, s: number, color: string) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.rect(cx - s * 1.25, base - s * 0.62, s * 2.5, h);
      const dome = (x: number, y: number, r: number) => { ctx.moveTo(x - r, y); ctx.bezierCurveTo(x - r * 1.02, y - r * 0.75, x - r * 0.45, y - r * 1.02, x, y - r * 1.14); ctx.bezierCurveTo(x + r * 0.45, y - r * 1.02, x + r * 1.02, y - r * 0.75, x + r, y); ctx.closePath(); };
      ctx.rect(cx - s * 0.66, base - s * 0.98, s * 1.32, s * 0.5);
      dome(cx, base - s * 0.96, s * 0.6);
      for (const k of [-1, 1]) {
        dome(cx + k * s * 0.86, base - s * 0.61, s * 0.32);
        const x = cx + k * s * 1.45; ctx.rect(x - s * 0.075, base - s * 1.75, s * 0.15, h); ctx.rect(x - s * 0.13, base - s * 1.3, s * 0.26, s * 0.06); ctx.rect(x - s * 0.13, base - s * 1.72, s * 0.26, s * 0.06);
        ctx.moveTo(x - s * 0.085, base - s * 1.74); ctx.lineTo(x, base - s * 2.25); ctx.lineTo(x + s * 0.085, base - s * 1.74); ctx.closePath();
      }
      ctx.rect(cx - s * 0.012, base - s * 1.86, s * 0.024, s * 0.24);
      ctx.fill();
      ctx.save(); ctx.translate(cx, base - s * 1.93); ctx.rotate(-Math.PI / 2); ctx.beginPath(); crescent(ctx, 0, 0, s * 0.075); ctx.fill(); ctx.restore();
    };
    // Dikey videoda kupa ortadadır: cami altında, görünür yerde durur.
    const ground = h > w * 1.2 ? 0.95 : 0.8;
    mosque(w * 0.5, h * ground, Math.min(w * 0.33, h * 0.24), mix(b, a, 0.32));
    ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * (ground + 0.02));
    for (let i = 0; i <= 24; i += 1) { const x = (i / 24) * w; const y = h * (ground + 0.015 - 0.028 * noise(Math.floor(i / 2) + 3)); ctx.lineTo(x, y); if (i % 2) ctx.lineTo(x, h * (ground + 0.015 - 0.028 * noise(Math.floor((i + 1) / 2) + 3))); }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  },
  kandil: (p) => {
    const { ctx, w, h, t, b, accent, beat, power } = p; const m = Math.min(w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(b, 0)); g.addColorStop(1, alpha(b, 0.9)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const spots: [number, number, number][] = [[0.1, 0.4, 0.062], [0.9, 0.37, 0.066], [0.26, 0.13, 0.04], [0.74, 0.115, 0.042], [0.03, 0.7, 0.044], [0.97, 0.68, 0.046]];
    spots.forEach(([x, y, size], i) => {
      // Kare ve yatayda yazı yukarıdadır; ortadaki iki kandil ona karışmasın.
      if (h < w * 1.2 && (i === 2 || i === 3)) return;
      const s = m * size; const top = 0; const len = h * y; const swing = 0.035 * Math.sin(t * (0.9 + 0.15 * i) + i * 1.3);
      ctx.save(); ctx.translate(w * x, top); ctx.rotate(swing);
      ctx.strokeStyle = alpha(accent, 0.55); ctx.lineWidth = m * 0.0025; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len - s * 2.1); ctx.stroke();
      ctx.translate(0, len); const light = 0.85 + 0.15 * Math.sin(t * 6 + i * 2) * Math.sin(t * 2.3 + i) + 0.15 * beat.pulse * power;
      glow(ctx, 0, 0, s * 4.6, accent, 0.42 * light); lamp(ctx, s, mix(accent, '#5A3A10', 0.45), mix(accent, '#FFFFFF', 0.45)); glow(ctx, 0, s * 0.15, s * 0.8, '#FFFFFF', 0.85 * light);
      ctx.restore();
    });
  },
  kemer: ({ ctx, w, h, t, a, b, accent, beat, power }) => {
    // İç içe mihrap kemerleri; ortadan ışık gelir.
    const m = Math.min(w, h); const x = w / 2; const base = h * 1.02;
    const steps = [mix(a, b, 0.4), mix(a, b, 0.75), b];
    steps.forEach((color, i) => { const k = 1 - i * 0.13; ctx.fillStyle = color; ctx.beginPath(); arch(ctx, x, base, Math.min(w * 0.47, h * 0.42) * k, h * 0.6 * k, h * 0.3 * k); ctx.closePath(); ctx.fill(); });
    ctx.save(); ctx.beginPath(); arch(ctx, x, base, Math.min(w * 0.47, h * 0.42) * 0.74, h * 0.6 * 0.74, h * 0.3 * 0.74); ctx.closePath(); ctx.clip();
    glow(ctx, x, h * 0.5, m * (0.62 + 0.03 * beat.pulse * power), accent, 0.4 + 0.05 * Math.sin(t * 0.8)); ctx.restore();
    ctx.strokeStyle = accent; ctx.lineWidth = m * 0.006; ctx.beginPath(); arch(ctx, x, base, Math.min(w * 0.47, h * 0.42) * 0.93, h * 0.6 * 0.93, h * 0.3 * 0.93); ctx.stroke();
    ctx.fillStyle = accent; for (const k of [-1, 1]) { ctx.beginPath(); star8(ctx, x + k * w * 0.42, h * 0.075, m * 0.035); ctx.fill(); }
  },
  cini: ({ ctx, w, h, t, a, b, accent }) => {
    // Kenarlarda çini çiçekleri; orta kupa ve yazı için boştur.
    const m = Math.min(w, h); const s = m / 6.4; const dim = mix(a, b, 0.72);
    const flower = (x: number, y: number, r: number, turn: number, i: number) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
      for (let k = 0; k < 8; k += 1) { ctx.rotate(TAU / 8); ctx.fillStyle = k % 2 ? dim : b; ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.quadraticCurveTo(r * 0.42, -r * 0.62, 0, -r); ctx.quadraticCurveTo(-r * 0.42, -r * 0.62, 0, -r * 0.2); ctx.fill(); }
      ctx.fillStyle = i % 2 ? accent : b; ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, TAU); ctx.fill(); ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, TAU); ctx.fill();
      ctx.restore();
    };
    for (let y = -1; y <= h / s + 1; y += 1) for (let x = -1; x <= w / s + 1; x += 1) {
      const px = x * s + (w % s) / 2; const py = y * s + (h % s) / 2; const edge = Math.max(Math.abs(px - w / 2) / (w / 2), Math.abs(py - h / 2) / (h / 2));
      // Yazının geldiği şeritlerde kenar boş kalır.
      const row = py / h; if (h > w * 1.2 && ((row > 0.1 && row < 0.39) || (row > 0.68 && row < 0.92))) continue;
      const k = Math.min(1, Math.max(0, (edge - 0.72) / 0.14)); if (!k) continue;
      ctx.globalAlpha = k; const i = x + y;
      if ((x + y) % 2 === 0) flower(px, py, s * 0.52, 0.12 * Math.sin(t * 0.5 + i), i / 2);
      else { ctx.strokeStyle = dim; ctx.lineWidth = m * 0.006; ctx.beginPath(); ctx.arc(px, py, s * 0.16, 0, TAU); ctx.stroke(); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(px, py, s * 0.06, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1; glow(ctx, w / 2, h * 0.52, m * 0.6, mix(a, '#FFFFFF', 0.5), 0.5);
  },
  nur: ({ ctx, w, h, t, b, beat, power }) => {
    // Yukarıdan inen ışık huzmeleri.
    const r = Math.hypot(w, h); const x = w / 2; const y = -h * 0.08;
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 11; i += 1) {
      const n = Math.PI / 2 + (i - 5) * 0.155 + 0.03 * Math.sin(t * 0.35 + i * 1.7); const half = 0.028 + 0.03 * noise(i);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); const p = (0.3 + 0.3 * Math.abs(Math.sin(t * 0.4 + i * 0.9))) * (1 + 0.15 * beat.pulse * power);
      g.addColorStop(0, alpha(b, p)); g.addColorStop(0.75, alpha(b, p * 0.35)); g.addColorStop(1, alpha(b, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, n - half, n + half); ctx.closePath(); ctx.fill();
    }
    glow(ctx, x, y, h * 0.6, b, 0.8); glow(ctx, x, h * 0.55, Math.min(w, h) * 0.6, b, 0.45);
  },
  kabe: (p) => {
    // Gece, boş mermer avlu ve Kâbe; insan çizilmez. Örtüsü yazının arkasına, altın kuşağı yazı ile kupanın arasına gelir.
    const { ctx, w, h, t, a, b, accent, beat, power } = p; const m = Math.min(w, h); const tall = h > w * 1.2;
    const base = h * (tall ? 0.5 : 0.62); const s = m * (tall ? 0.46 : 0.4); const x = w * (tall ? 0.46 : 0.82);
    const sky = ctx.createLinearGradient(0, 0, 0, base); sky.addColorStop(0, a); sky.addColorStop(1, b); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, base + 1);
    nightStars(p, 60, 0.4);
    glow(ctx, x, base - s * 0.4, s * 2.6, accent, 0.3 + 0.05 * beat.pulse * power);
    // Revak: ışıklı kemer dizisi ufukta.
    const n = Math.ceil(w / (m * 0.075)); const step = w / n; const top = base - m * 0.075;
    ctx.fillStyle = mix(b, '#FFFFFF', 0.22); ctx.fillRect(0, top, w, base - top);
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = mix(accent, '#FFFFFF', 0.15 + 0.2 * noise(i) + 0.12 * Math.sin(t * 1.3 + i)); ctx.beginPath(); arch(ctx, (i + 0.5) * step, base, step * 0.3, m * 0.055, m * 0.028); ctx.closePath(); ctx.fill();
    }
    for (const k of [0.07, 0.93]) { ctx.fillStyle = mix(b, '#FFFFFF', 0.4); const u = m * 0.018; ctx.fillRect(w * k - u, base - m * 0.56, u * 2, m * 0.56); for (const q of [0.3, 0.46]) ctx.fillRect(w * k - u * 1.7, base - m * q, u * 3.4, u * 0.7); ctx.beginPath(); ctx.moveTo(w * k - u, base - m * 0.56); ctx.lineTo(w * k, base - m * 0.66); ctx.lineTo(w * k + u, base - m * 0.56); ctx.closePath(); ctx.fill(); }
    const floor = ctx.createLinearGradient(0, base, 0, h); floor.addColorStop(0, mix(b, '#FFFFFF', 0.62)); floor.addColorStop(0.35, mix(b, '#FFFFFF', 0.2)); floor.addColorStop(1, mix(a, b, 0.5)); ctx.fillStyle = floor; ctx.fillRect(0, base, w, h - base);
    // Mermer halkalar avluda.
    ctx.strokeStyle = alpha('#FFFFFF', 0.22); ctx.lineWidth = m * 0.003;
    for (let i = 1; i < 8; i += 1) { ctx.beginPath(); ctx.ellipse(x, base + s * 0.12, s * (0.6 + i * 0.4), s * (0.12 + i * 0.16), 0, 0, Math.PI); ctx.stroke(); }
    // Kâbe: iki yüzü görünen küp, altın kuşak ve kapı.
    const y = base + s * 0.12; const side = s * 0.34;
    ctx.fillStyle = '#0B0B0D'; ctx.fillRect(x - s * 0.62, y - s * 1.12, s * 0.9, s * 1.12);
    ctx.fillStyle = '#1B1B20'; ctx.beginPath(); ctx.moveTo(x + s * 0.28, y - s * 1.12); ctx.lineTo(x + s * 0.28 + side, y - s * 1.05); ctx.lineTo(x + s * 0.28 + side, y - s * 0.07); ctx.lineTo(x + s * 0.28, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(x - s * 0.62, y - s * 0.85, s * 0.9, s * 0.1);
    ctx.beginPath(); ctx.moveTo(x + s * 0.28, y - s * 0.85); ctx.lineTo(x + s * 0.28 + side, y - s * 0.81); ctx.lineTo(x + s * 0.28 + side, y - s * 0.72); ctx.lineTo(x + s * 0.28, y - s * 0.75); ctx.closePath(); ctx.fill();
    // Kapı, kapı yüzüne bakınca sol köşeye (Hacerülesved) yakındır.
    ctx.fillRect(x - s * 0.46, y - s * 0.55, s * 0.17, s * 0.4);
  },
  kubbe: (p) => {
    // Tan vakti Yeşil Kubbe ve minareler; kuşlar tempoyla kanat çırpar.
    const { ctx, w, h, t, a, b, accent } = p; const m = Math.min(w, h); const tall = h > w * 1.2;
    const base = h * (tall ? 0.45 : 0.72); const s = m * (tall ? 0.31 : 0.24); const x = w * (tall ? 0.24 : 0.2);
    const sky = ctx.createLinearGradient(0, 0, 0, base); sky.addColorStop(0, a); sky.addColorStop(0.55, mix(a, b, 0.55)); sky.addColorStop(1, b); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    nightStars(p, 26, 0.25); glow(ctx, w * 0.62, base, m * 0.8, mix(b, '#FFF2D0', 0.6), 0.5);
    flock(p, 7, 0.3, 0.12, mix(b, '#FFFFFF', 0.75), 0.9);
    const wall = mix(b, '#2A2030', 0.55);
    const tower = (cx: number, k: number, up: number) => {
      const u = s * 0.085 * k; const y = base - s * up; ctx.fillStyle = mix(b, '#FFFFFF', 0.35);
      ctx.fillRect(cx - u, y, u * 2, h - y); for (const q of [0.12, 0.5]) ctx.fillRect(cx - u * 1.7, y + s * q, u * 3.4, u * 0.8);
      ctx.beginPath(); ctx.moveTo(cx - u, y); ctx.lineTo(cx, y - s * 0.36 * k); ctx.lineTo(cx + u, y); ctx.closePath(); ctx.fill();
    };
    tower(w * 0.9, 1, 1.75); tower(w * 0.72, 0.7, 1.05);
    ctx.fillStyle = wall; ctx.fillRect(0, base, w, h - base);
    for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.arc(w * (i + 0.5) / 9, base, w / 26, Math.PI, TAU); ctx.fill(); }
    ctx.fillStyle = mix('#1F8A5B', wall, 0.25); ctx.fillRect(x - s * 0.56, base - s * 0.34, s * 1.12, s * 0.4);
    const dome = ctx.createLinearGradient(x - s * 0.6, 0, x + s * 0.6, 0); dome.addColorStop(0, '#14694A'); dome.addColorStop(0.6, '#2FA873'); dome.addColorStop(1, '#1B7A55'); ctx.fillStyle = dome;
    const y = base - s * 0.32; const r = s * 0.6; ctx.beginPath(); ctx.moveTo(x - r * 0.94, y); ctx.bezierCurveTo(x - r * 1.15, y - r * 0.8, x - r * 0.5, y - r * 1.12, x, y - r * 1.32); ctx.bezierCurveTo(x + r * 0.5, y - r * 1.12, x + r * 1.15, y - r * 0.8, x + r * 0.94, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(x - s * 0.012, y - r * 1.62, s * 0.024, r * 0.34); ctx.save(); ctx.translate(x, y - r * 1.72); ctx.rotate(-Math.PI / 2); ctx.beginPath(); crescent(ctx, 0, 0, s * 0.075); ctx.fill(); ctx.restore();
    const shade = ctx.createLinearGradient(0, base, 0, h); shade.addColorStop(0, alpha(a, 0)); shade.addColorStop(1, alpha(a, 0.75)); ctx.fillStyle = shade; ctx.fillRect(0, base, w, h - base);
    glow(ctx, x, y - r * 0.5, s * 1.3, '#FFFFFF', 0.08 + 0.04 * Math.sin(t * 0.9));
  },
  kuslar: (p) => {
    const { ctx, w, h, t, a, b } = p; const m = Math.min(w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, a); sky.addColorStop(1, b); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i += 1) { const y = h * (0.3 + 0.75 * noise(i + 40)); const x = ((noise(i + 4) + t * 0.006 * (1 + noise(i))) % 1.4 - 0.2) * w; for (let k = 0; k < 4; k += 1) glow(ctx, x + (k - 1.5) * m * 0.13, y + noise(i * 4 + k) * m * 0.04, m * (0.13 + 0.07 * noise(i + k)), '#FFFFFF', 0.22); }
    flock(p, 16, 0.3, 0.62, '#FFFFFF', 1.7);
  },
  isiklar: (p) => {
    // Bahçe düğünü: sarkan ışık dizileri; ampuller sırayla vuruşta parlar.
    const { ctx, w, h, t, a, b, accent, beat, power } = p; const m = Math.min(w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(b, 0)); g.addColorStop(1, alpha(b, 0.85)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i += 1) { const x = noise(i + 9) * w; const y = h * (0.45 + 0.55 * noise(i + 77)); ctx.fillStyle = alpha(mix(accent, '#FFFFFF', 0.2), 0.07 + 0.06 * noise(i) + 0.03 * Math.sin(t * 1.1 + i)); ctx.beginPath(); ctx.arc(x, y, m * (0.03 + 0.06 * noise(i + 3)), 0, TAU); ctx.fill(); }
    const rows: [number, number, number][] = [[0.0, 0.07, 0.07], [0.035, 0.33, 0.06], [0.36, 0.05, 0.09], [0.47, 0.56, 0.07]];
    rows.forEach(([l, r, sag], k) => {
      const swing = 0.008 * Math.sin(t * 0.8 + k * 2); const at = (q: number): [number, number] => [w * q, h * (l + (r - l) * q + (sag + swing) * 4 * q * (1 - q))];
      ctx.strokeStyle = alpha(mix(a, '#000000', 0.4), 0.9); ctx.lineWidth = m * 0.004; ctx.beginPath(); for (let i = 0; i <= 30; i += 1) { const [x, y] = at(i / 30); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
      for (let i = 0; i < 9; i += 1) { const [x, y] = at((i + 0.5) / 9); const on = (i + k + beat.index) % 3 === 0 ? 1 : 0.55; const lit = Math.min(1, on * (0.7 + 0.5 * beat.pulse * power)); const s = m * 0.017; glow(ctx, x, y + s, s * 5.5, accent, 0.5 * lit); ctx.fillStyle = mix(accent, '#FFFFFF', 0.45 + 0.45 * lit); ctx.beginPath(); ctx.arc(x, y + s, s, 0, TAU); ctx.fill(); }
    });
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
const SHAPE: Record<Exclude<ParticleId, 'yok' | 'nota' | 'kivilcim'>, (ctx: CanvasRenderingContext2D, s: number, i: number, p: Paint) => void> = {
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
  hilal: (ctx, s, i, p) => { ctx.fillStyle = i % 3 ? p.accent : mix(p.accent, '#FFFFFF', 0.5); ctx.rotate(-0.4); ctx.beginPath(); crescent(ctx, 0, 0, s); ctx.fill(); },
  kandil: (ctx, s, i, p) => { ctx.globalAlpha *= 0.95; glow(ctx, 0, 0, s * 3, p.accent, 0.35 + 0.15 * Math.sin(p.t * 5 + i)); lamp(ctx, s, mix(p.accent, '#5A3A10', 0.45), mix(p.accent, '#FFFFFF', 0.5)); },
  yildiz8: (ctx, s, i, p) => { ctx.fillStyle = i % 2 ? p.accent : mix(p.accent, '#FFFFFF', 0.55); ctx.globalAlpha *= 0.55 + 0.45 * Math.abs(Math.sin(p.t * 1.4 + i)); ctx.beginPath(); star8(ctx, 0, 0, s * 0.85); ctx.fill(); },
  gul: (ctx, s, i) => {
    ctx.fillStyle = ['#C2243F', '#E05A74', '#A3172F', '#F08FA2'][i % 4]; ctx.beginPath(); ctx.moveTo(0, s); ctx.bezierCurveTo(-s * 1.3, s * 0.3, -s, -s, -s * 0.15, -s * 0.8); ctx.quadraticCurveTo(0, -s * 0.6, s * 0.2, -s * 0.85); ctx.bezierCurveTo(s * 1.1, -s * 0.9, s * 1.2, s * 0.4, 0, s); ctx.fill();
  },
  yaprak: (ctx, s, i) => {
    ctx.fillStyle = ['#D9822B', '#B5482A', '#E3B23C', '#7C9A4B'][i % 4]; ctx.beginPath(); ctx.moveTo(0, -s * 1.2); ctx.quadraticCurveTo(s, -s * 0.2, 0, s * 1.2); ctx.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.2); ctx.fill();
  },
};

/** Yalnız ses çıkınca doğan parçacıklar: susulan yerde hiçbir şey uçmaz. */
const BORN: Record<'nota' | 'kivilcim', (p: Paint, front: boolean) => void> = {
  nota: ({ ctx, w, h, t, accent, b, rhythm }, front) => {
    const m = Math.min(w, h);
    heard(rhythm, t, 2.4, [1, 2]).forEach(({ h: x, i, age }) => {
      if ((i % 3 === 0) !== front) return;
      const s = m * (front ? 0.034 : 0.026) * (0.6 + 0.7 * x.power); const side = i % 2 ? 1 : -1; const k = age / 2.4;
      ctx.save(); ctx.globalAlpha = Math.min(1, age * 12) * Math.min(1, (1 - k) * 3);
      ctx.translate(w / 2 + side * m * (0.3 + 0.16 * noise(i) + 0.07 * Math.sin(age * 4 + i)), h * (0.62 - 0.42 * k - 0.1 * noise(i + 4))); ctx.rotate(0.22 * Math.sin(age * 5 + i));
      ctx.fillStyle = i % 2 ? accent : mix(b, '#FFFFFF', 0.5); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = s * 0.24;
      const two = x.voice === 1 && i % 4 < 2; const gap = s * 1.7;
      for (let n = 0; n < (two ? 2 : 1); n += 1) { ctx.beginPath(); ctx.ellipse(n * gap, 0, s * 0.62, s * 0.45, -0.35, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(n * gap + s * 0.5, 0); ctx.lineTo(n * gap + s * 0.5, -s * 2.1); ctx.stroke(); }
      ctx.beginPath(); if (two) { ctx.lineWidth = s * 0.42; ctx.moveTo(s * 0.4, -s * 2); ctx.lineTo(gap + s * 0.6, -s * 2); } else { ctx.moveTo(s * 0.5, -s * 2.1); ctx.quadraticCurveTo(s * 1.5, -s * 1.5, s * 0.95, -s * 0.8); }
      ctx.stroke(); ctx.restore();
    });
  },
  kivilcim: ({ ctx, w, h, t, accent, b, rhythm }, front) => {
    if (front) return;
    const m = Math.min(w, h); ctx.save(); ctx.lineCap = 'round';
    heard(rhythm, t, 0.85, [0, 1]).forEach(({ h: x, i, age }) => {
      const n = Math.round((x.voice ? 8 : 16) * x.power) + 3; const k = age / 0.85;
      for (let q = 0; q < n; q += 1) {
        const a = noise(i * 17 + q) * TAU; const v = m * (0.5 + 0.7 * noise(i * 13 + q)) * x.power; const at = (s: number) => [w / 2 + Math.cos(a) * (m * 0.2 + v * s), h * 0.52 + Math.sin(a) * (m * 0.2 + v * s) + m * 0.9 * s * s];
        const [x0, y0] = at(Math.max(0, age - 0.05)); const [x1, y1] = at(age);
        ctx.strokeStyle = alpha(q % 3 ? accent : mix(b, '#FFFFFF', 0.6), 1 - k); ctx.lineWidth = m * 0.009 * (1 - 0.6 * k); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    });
    ctx.restore();
  },
};

/** Sesin patladığı an: zemini ne olursa olsun kupadan bir ışık halkası yayılır. */
export function drawBurst({ ctx, w, h, beat, accent, power }: Paint) {
  if (beat.drop < 0.05) return;
  const e = 1 - beat.drop; const r = Math.hypot(w, h) * 0.6 * (1 - (1 - e) ** 2);
  ctx.save(); ctx.strokeStyle = alpha(accent, beat.drop * power); ctx.lineWidth = Math.min(w, h) * 0.16 * beat.drop;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.52, r, 0, TAU); ctx.stroke(); ctx.restore();
}

/** Az sayıda, ağır süzülen parçacıklar. */
const CALM = new Set<ParticleId>(['hilal', 'kandil', 'yildiz8']);
const RISING = new Set<ParticleId>(['balon', 'kalp']);

/** `front`: kupanın önünden geçen az sayıda büyük parça; değilse arkadaki küçükler. */
export function drawParticles(kind: ParticleId, p: Paint, front: boolean) {
  if (kind === 'yok') return;
  if (kind === 'nota' || kind === 'kivilcim') { BORN[kind](p, front); return; }
  const { ctx, w, h, t, beat, power } = p;
  const m = Math.min(w, h);
  const calm = CALM.has(kind);
  const count = kind === 'balon' ? (front ? 3 : 9) : calm ? (front ? 3 : 12) : front ? 9 : 34;
  for (let n = 0; n < count; n += 1) {
    const i = n + (front ? 500 : 0);
    const s = m * (front ? 0.02 : 0.011) * (0.6 + 0.9 * noise(i)) * (kind === 'balon' ? 1.9 : calm ? 1.35 : 1) * (1 + 0.25 * beat.pulse * power);
    const speed = (0.1 + 0.12 * noise(i + 3)) * (front ? 1.5 : 1) * (calm ? 0.3 : kind === 'kar' || kind === 'sim' || kind === 'gul' ? 0.6 : 1);
    const pad = m * 0.2; const span = h + 2 * pad;
    const run = (noise(i + 11) * span + t * speed * h) % span;
    const y = RISING.has(kind) ? h + pad - run : run - pad;
    // Öndekiler kenarlarda kalır, baskıyı örtmez.
    const base = front ? (n % 2 ? 0.02 + 0.13 * noise(i + 5) : 0.85 + 0.13 * noise(i + 5)) : noise(i + 5);
    const x = base * w + Math.sin(t * (0.7 + noise(i + 8)) + i) * m * 0.035;
    ctx.save();
    ctx.globalAlpha = front ? 0.95 : 0.85;
    ctx.translate(x, y);
    if (kind !== 'balon') ctx.rotate(kind === 'kalp' || calm ? (calm ? 0.12 : 0.3) * Math.sin(t * (calm ? 0.9 : 2) + i) : kind === 'gul' ? 0.9 * Math.sin(t + i) + i : t * (noise(i + 2) - 0.5) * 4 + i);
    SHAPE[kind](ctx, s, i, p);
    ctx.restore();
  }
}
