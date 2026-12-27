// Katman çizimi: yazı, çıkartma ve üst görüntü; giriş, çıkış ve süren hareketler. `boxOf` sahnede tutulacak alanı verir.
import { printedText } from '@/lib/tasarim/noktali-i';
import { drawBasicShape } from '@/lib/tasarim/sekiller';
import { isArabic } from '@/lib/video/model';
import { bounce, out, outBack } from '@/lib/video/hareket';
import type { Layer, TextProps } from '@/lib/video/kurgu/proje';
import { TEXT_STYLES, TextStyle } from '@/lib/video/kurgu/katalog';
import { fitText } from '../yazi';
import { videoFont } from '../use-studyo';

const css = (f: { style?: string; weight: string | number; family: string }, px: number) => `${f.style === 'italic' ? 'italic ' : ''}${f.weight} ${px}px ${f.family}`;
export const styleOf = (id: string): TextStyle => TEXT_STYLES[id] ?? TEXT_STYLES.duz;

interface Laid { size: number; lines: string[]; widths: number[]; leading: number; font: string; arabic: boolean; script: boolean; w: number; h: number }
const laid = new Map<string, Laid>();
/** Yazı tipi inince ölçüler yenilenir. */
export const forgetText = () => laid.clear();

/** Yazının satırları ve puntosu; kadrajın kısa kenarına göre. */
export function layText(ctx: CanvasRenderingContext2D, x: TextProps, W: number, H: number): Laid {
  const key = `${x.text}|${x.font}|${x.style}|${x.size}|${W}x${H}`;
  const had = laid.get(key);
  if (had) return had;
  const chosen = videoFont(x.font); const arabic = isArabic(x.text); const st = styleOf(x.style);
  const face = arabic && chosen.arabic ? chosen.arabic : chosen;
  const raw = st.upper && !arabic ? x.text.toLocaleUpperCase('tr-TR') : x.text;
  const text = arabic ? raw : raw.split('\n').map((l) => printedText(l, face)).join('\n');
  ctx.save();
  ctx.font = css(face, 100);
  const tail = (ctx.measureText('ç').actualBoundingBoxDescent + ctx.measureText('d').actualBoundingBoxAscent) / 100;
  const leading = arabic ? 1.62 : Math.min(1.4, Math.max(1.12, tail + 0.05)) + (st.box ? 0.1 : 0);
  const m = Math.min(W, H); const cap = m * 0.105 * x.size;
  const pad = st.box ? (st.pad ?? 0.2) * 2 : 0.1;
  // Satır sonu elle verilmişse ona uyulur; verilmemişse yazı en çok dört satıra bölünür.
  const rows = text.split('\n').filter((l) => l.trim());
  let size = cap; let lines = rows;
  const room = W * 0.9;
  if (rows.length > 1) { const wide = Math.max(1, ...rows.map((l) => ctx.measureText(l).width / 100)); size = Math.min(cap, room / (wide + pad)); } else if (rows.length) {
    const fit = fitText(ctx, rows[0], face, room - cap * pad, H * 0.6, 6, cap, leading);
    size = fit.size; lines = fit.lines;
  }
  ctx.font = css(face, size);
  const widths = lines.map((l) => ctx.measureText(l).width);
  ctx.restore();
  const made = { size, lines, widths, leading, font: css(face, size), arabic, script: arabic || chosen.script, w: Math.max(size, ...widths) + size * pad, h: Math.max(1, lines.length) * size * leading + size * (st.box ? 0.2 : 0) };
  if (laid.size > 240) laid.clear();
  laid.set(key, made);
  return made;
}

export interface Picture { image: CanvasImageSource; w: number; h: number }
const isFlat = (name: string) => /line|wave|zigzag|dots|brush|ribbon|banner|tape|pill|plate|ticket|progress|band|pulse|barcode|stripes|checker|underline|torn|equalizer|chat|tag|arc$|screen/.test(name);

/** Katmanın döndürülmemiş kutusu (piksel). */
export function boxOf(ctx: CanvasRenderingContext2D, l: Layer, W: number, H: number, picture: Picture | null): { w: number; h: number } {
  const m = Math.min(W, H); const k = l.place.scale;
  if (l.text) { const x = layText(ctx, l.text, W, H); return { w: x.w * k, h: x.h * k }; }
  if (l.sticker) { const s = m * 0.28 * k; return { w: s, h: l.sticker.set === 'kt' && isFlat(l.sticker.name) ? s * 0.4 : s }; }
  const ratio = picture ? picture.w / picture.h : 1; const s = m * 0.5 * k;
  return ratio > 1 ? { w: s, h: s / ratio } : { w: s * ratio, h: s };
}

/** Girişin 0…1 ilerlemesinden kayma, büyüklük, dönme ve görünürlük. */
function motion(kind: string, e: number, leaving: boolean) {
  const o = { x: 0, y: 0, k: 1, r: 0, a: 1, wipe: 1, blur: 0 };
  if (e >= 1 || kind === 'yok') return o;
  const s = out(e); const far = 1 - s;
  switch (kind) {
    case 'buyu': o.k = leaving ? s : Math.max(0.01, outBack(e)); o.a = Math.min(1, e * 3); break;
    case 'kay': o.y = far * 0.14; o.a = Math.min(1, e * 2.4); break;
    case 'ust': o.y = -far * 0.14; o.a = Math.min(1, e * 2.4); break;
    case 'sol': o.x = -far * 0.6; o.a = Math.min(1, e * 2.4); break;
    case 'sag': o.x = far * 0.6; o.a = Math.min(1, e * 2.4); break;
    case 'don': o.r = -far * 2.6; o.k = Math.max(0.01, s); break;
    case 'zipla': o.y = -(1 - bounce(e)) * 0.3; o.a = Math.min(1, e * 4); break;
    case 'carp': o.k = 1 + far * 2.2; o.a = Math.min(1, e * 2); break;
    case 'silme': o.wipe = s; break;
    case 'bulanik': o.blur = far; o.a = e; break;
    default: o.a = s;
  }
  return o;
}
function living(kind: string, t: number, beat: number) {
  const o = { x: 0, y: 0, k: 1, r: 0, a: 1 };
  if (kind === 'nabiz') o.k = 1 + 0.06 * Math.sin(t * 5.6);
  if (kind === 'salla') o.r = 0.09 * Math.sin(t * 4.2);
  if (kind === 'suzul') o.y = 0.012 * Math.sin(t * 2.4);
  if (kind === 'titre') { o.x = 0.004 * Math.sin(t * 61); o.y = 0.004 * Math.cos(t * 53); }
  if (kind === 'don') o.r = t * 1.5;
  if (kind === 'yanson') o.a = 0.45 + 0.55 * (Math.sin(t * 5) > -0.2 ? 1 : 0);
  if (kind === 'vurus') o.k = 1 + 0.15 * beat;
  return o;
}

const ENTER_SECONDS = 0.45;

export interface LayerJob { ctx: CanvasRenderingContext2D; W: number; H: number; t: number; beat: number; picture: Picture | null; /** Düzenlenen öğe hareketsiz ve tam görünür. */ still?: boolean }

export function drawLayer({ ctx, W, H, t, beat, picture, still }: LayerJob, l: Layer) {
  const since = t - l.at; const left = l.at + l.len - t;
  if (since < -1e-6 || left <= 0) return;
  const box = boxOf(ctx, l, W, H, picture);
  const span = Math.min(ENTER_SECONDS, l.len * 0.4);
  const inn = still ? 1 : Math.min(1, since / span); const off = still ? 1 : Math.min(1, left / Math.min(0.3, l.len * 0.35));
  const letters = l.text && ['daktilo', 'kelime', 'harf', 'dalga'].includes(l.enter);
  const a = motion(letters ? 'yok' : l.enter, inn, false); const b = motion(l.leave, off, true); const c = still ? living('yok', 0, 0) : living(l.loop, since, beat);
  ctx.save();
  ctx.globalAlpha = l.opacity * a.a * b.a * c.a;
  const m = Math.min(W, H);
  ctx.translate(l.place.x * W + a.x * W + b.x * W + c.x * m, l.place.y * H + (a.y + b.y) * H + c.y * H);
  ctx.rotate(l.place.rot + a.r + b.r + c.r);
  const k = a.k * b.k * c.k;
  ctx.scale(k * (l.place.flip ? -1 : 1), k);
  if (a.wipe < 1 || b.wipe < 1) { ctx.beginPath(); ctx.rect(-box.w * 0.55, -box.h * 0.7, box.w * 1.1 * Math.min(a.wipe, b.wipe), box.h * 1.4); ctx.clip(); }
  if (l.text) drawWords(ctx, l, W, H, still ? 99 : since, a.blur, beat);
  else if (l.sticker?.set === 'kt') drawBasicShape(ctx, l.sticker.name, box.w, box.h, l.sticker.color);
  else if (picture) ctx.drawImage(picture.image, 0, 0, picture.w, picture.h, -box.w / 2, -box.h / 2, box.w, box.h);
  ctx.restore();
}

function drawWords(ctx: CanvasRenderingContext2D, l: Layer, W: number, H: number, since: number, blur: number, beat: number) {
  const x = l.text!; const st = styleOf(x.style); const L = layText(ctx, x, W, H);
  if (!L.lines.length) return;
  const { size } = L; const pick = (c?: string) => (c === 'vurgu' ? x.accent : c);
  ctx.scale(l.place.scale, l.place.scale);
  if (st.skew) ctx.transform(1, 0, st.skew, 1, 0, 0);
  ctx.font = L.font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.direction = L.arabic ? 'rtl' : 'ltr'; ctx.lineJoin = 'round';
  const gap = size * L.leading; const wide = Math.max(...L.widths);
  const at = L.lines.map((_, i) => ({ x: x.align === 'sol' ? -wide / 2 : x.align === 'sag' ? wide / 2 - L.widths[i] : -L.widths[i] / 2, y: (i - (L.lines.length - 1) / 2) * gap + size * 0.34 }));

  if (st.box) {
    const pad = (st.pad ?? 0.2) * size;
    ctx.fillStyle = pick(st.box)!;
    at.forEach((p, i) => {
      const e = Math.min(1, Math.max(0, (since - i * 0.07) / 0.26));
      const w = (L.widths[i] + pad * 2) * out(e); const h = size * (L.arabic ? 1.6 : 1.24); const y = p.y - size * (L.arabic ? 1.12 : 0.92);
      const r = Math.min((st.radius ?? 0) * size, h / 2, w / 2);
      ctx.beginPath();
      if (r > 1 && ctx.roundRect) ctx.roundRect(p.x - pad, y, w, h, r); else ctx.rect(p.x - pad, y, w, h);
      ctx.fill();
    });
  }
  const fill = pick(st.fill) ?? x.color;
  const paint = (s: string, px: number, py: number) => {
    const clear = () => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; };
    if (st.depth) { ctx.fillStyle = pick(st.shadow)!; for (let i = st.depth; i > 0; i -= 1) ctx.fillText(s, px + i * size * 0.011, py + i * size * 0.011); }
    if (st.shadow && st.offset) { ctx.fillStyle = pick(st.shadow)!; ctx.fillText(s, px + st.offset[0] * size, py + st.offset[1] * size); if (st.stroke) { ctx.strokeStyle = pick(st.shadow)!; ctx.lineWidth = (st.strokeWidth ?? 0.1) * size; ctx.strokeText(s, px + st.offset[0] * size, py + st.offset[1] * size); } }
    if (blur > 0.02 || st.blur) { ctx.shadowColor = blur > 0.02 ? fill : pick(st.shadow)!; ctx.shadowBlur = size * (blur > 0.02 ? blur * 0.9 : st.blur!); }
    if (st.hollow) { ctx.strokeStyle = fill; ctx.lineWidth = Math.max(2, (st.strokeWidth ?? 0.05) * size); ctx.strokeText(s, px, py); clear(); return; }
    if (st.stroke) { ctx.strokeStyle = pick(st.stroke)!; ctx.lineWidth = (st.strokeWidth ?? 0.1) * size; ctx.strokeText(s, px, py); }
    ctx.fillStyle = fill; ctx.fillText(s, px, py);
    // Işık ve gölge iki kez basılınca belirginleşir.
    if (st.blur && st.blur > 0.3) ctx.fillText(s, px, py);
    clear();
  };
  if (st.line) {
    const e = out(Math.min(1, since / 0.5)); ctx.fillStyle = x.accent;
    at.forEach((p, i) => ctx.fillRect(p.x, p.y + size * 0.16, L.widths[i] * e, size * 0.09));
  }

  const mode = l.enter;
  const total = L.lines.reduce((n, s) => n + Array.from(s).length, 0);
  if (mode === 'daktilo' && !L.arabic) {
    let show = Math.floor((since / Math.min(l.len * 0.7, total * 0.055)) * total) + 1;
    L.lines.forEach((line, i) => { const chars = Array.from(line); if (show > 0) paint(chars.slice(0, show).join(''), at[i].x, at[i].y); show -= chars.length; });
    return;
  }
  if (mode === 'kelime' || ((mode === 'harf' || mode === 'dalga') && !L.arabic)) {
    // Bitişik el yazısında harfler ayrılmaz.
    const single = mode !== 'kelime' && !L.script;
    const count = single ? total : L.lines.reduce((n, s) => n + s.split(' ').length, 0);
    const step = Math.min(single ? 0.045 : 0.16, (l.len * 0.45) / Math.max(1, count)); let order = 0;
    L.lines.forEach((line, i) => {
      let used = '';
      (single ? Array.from(line) : line.split(' ')).forEach((s) => {
        const before = ctx.measureText(used).width; const own = ctx.measureText(s).width;
        used += single ? s : `${s} `;
        const e = Math.min(1, Math.max(0, (since - order * step) / 0.32)); order += 1;
        if (!s.trim() || e <= 0) return;
        const px = L.arabic ? at[i].x + L.widths[i] - before - own : at[i].x + before; const k = outBack(e);
        const sway = mode === 'dalga' ? Math.sin(since * 5 - order * 0.5) * size * 0.07 : beat * 0;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, e * 3);
        ctx.translate(px + own / 2, at[i].y - size * 0.34 + (1 - k) * size * 0.45 + sway); ctx.scale(Math.max(0.01, k), Math.max(0.01, k));
        paint(s, -own / 2, size * 0.34);
        ctx.restore();
      });
    });
    return;
  }
  L.lines.forEach((line, i) => paint(line, at[i].x, at[i].y));
}
