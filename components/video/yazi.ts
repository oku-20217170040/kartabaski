// Videodaki yazılar: kutuya sığdırma, giriş / çıkış canlandırması ve filigran.
import type { FontSpec } from '@/lib/tasarim/ciz';
import { printedText } from '@/lib/tasarim/noktali-i';
import { isArabic } from '@/lib/video/model';
import type { Corner, TextAnimId, TextPlace, TextStyleId } from '@/lib/video/model';
import { WATERMARK } from '@/lib/video/model';
import { CLINK, SECOND, SIGN_COLORS } from '@/lib/video/imza';
import type { Beat } from '@/lib/video/ritim';
import { out, outBack } from '@/lib/video/hareket';

export interface VideoFont extends FontSpec {
  /** Bitişik el yazısı: harfler tek tek oynatılmaz. */
  script: boolean;
  /** Arapça yazıların tipi; ailenin kendisinde Arapça harf varsa boştur. */
  arabic?: FontSpec;
}

export interface TextJob {
  text: string;
  place: TextPlace;
  anim: TextAnimId;
  style: TextStyleId;
  size: number;
  ink: string;
  accent: string;
  /** Yazının başından beri geçen ve bitmesine kalan süre (saniye). */
  since: number;
  left: number;
  beat: Beat;
  power: number;
  /** Fotoğraf üstündeki düz yazıya yumuşak gölge. */
  soft?: boolean;
}

const cssFont = (f: FontSpec, px: number) => `${f.style === 'italic' ? 'italic ' : ''}${f.weight} ${px}px ${f.family}`;

/** Yerin ortası ve kutusu (kadraja oran). Dikey videoda uygulama düğmelerinin kapladığı üst ve alt boş kalır. */
export function textBox(place: TextPlace, aspect: number) {
  const tall = aspect < 0.7;
  const boxes: Record<TextPlace, { y: number; w: number; h: number; lines: number }> = {
    ust: { y: tall ? 0.2 : aspect > 1.2 ? 0.14 : 0.13, w: 0.86, h: tall ? 0.16 : 0.18, lines: tall ? 3 : 2 },
    alt: { y: tall ? 0.79 : aspect > 1.2 ? 0.84 : 0.86, w: 0.86, h: tall ? 0.14 : 0.16, lines: tall ? 3 : 2 },
    orta: { y: 0.5, w: 0.9, h: tall ? 0.34 : 0.5, lines: 4 },
    dev: { y: tall ? 0.24 : aspect > 1.2 ? 0.2 : 0.19, w: 0.9, h: tall ? 0.24 : 0.28, lines: tall ? 4 : 2 },
    arka: { y: tall ? 0.44 : 0.46, w: 0.98, h: tall ? 0.6 : 0.86, lines: 5 },
  };
  return boxes[place];
}

/** Kelimeleri `count` satıra, en geniş satır olabildiğince dar olacak şekilde böler. */
function split(words: string[], count: number, width: (s: string) => number): string[] {
  let best: string[] = []; let bestWidth = Infinity;
  const go = (from: number, left: number, lines: string[], widest: number) => {
    if (widest >= bestWidth) return;
    if (left === 1) {
      const last = words.slice(from).join(' ');
      const w = Math.max(widest, width(last));
      if (w < bestWidth) { bestWidth = w; best = [...lines, last]; }
      return;
    }
    for (let to = from + 1; to <= words.length - left + 1; to += 1) {
      const line = words.slice(from, to).join(' ');
      go(to, left - 1, [...lines, line], Math.max(widest, width(line)));
    }
  };
  go(0, count, [], 0);
  return best;
}

const LINE = 1.12;
/** Harekeler harfin üstüne ve altına taşar. */
const ARABIC_LINE = 1.62;
/** Kutuya sığan en büyük punto ve satırlar. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, font: FontSpec, boxW: number, boxH: number, maxLines: number, cap: number, leading = LINE) {
  const words = text.split(/\s+/).filter(Boolean);
  ctx.font = cssFont(font, 100);
  const width = (s: string) => ctx.measureText(s).width;
  let best = { size: 0, lines: [] as string[] };
  for (let n = 1; n <= Math.min(maxLines, words.length); n += 1) {
    const lines = split(words, n, width);
    const widest = Math.max(1, ...lines.map(width));
    const size = Math.min(cap, (boxW / widest) * 100, boxH / (n * leading));
    if (size > best.size + 0.5) best = { size, lines };
  }
  return best;
}

/** İki rengin WCAG kontrast oranı (1–21). */
export function contrast(one: string, two: string): number {
  const [a, b] = [one, two].map((hex) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return sum + k * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Zeminde okunmayan yazı rengi koyu ya da beyaza çekilir. */
export function readable(ink: string, on: string): string {
  if (contrast(ink, on) >= 4) return ink;
  return contrast('#17171A', on) > contrast('#FFFFFF', on) ? '#17171A' : '#FFFFFF';
}

export function drawText(ctx: CanvasRenderingContext2D, w: number, h: number, chosen: VideoFont, job: TextJob) {
  const arabic = isArabic(job.text);
  const font: VideoFont = arabic && chosen.arabic ? { ...chosen.arabic, script: true } : chosen;
  const text = arabic ? job.text : printedText(job.text, font);
  if (!text) return;
  const box = textBox(job.place, w / h);
  const m = Math.min(w, h);
  const behind = job.place === 'arka';
  const cap = m * (behind ? 0.42 : job.place === 'orta' || job.place === 'dev' ? 0.17 : 0.145) * job.size;
  // Üst satırın ç / ş kuyruğu alttaki harfe değmesin: dar ve uzun tiplerde satır arası açılır.
  ctx.font = cssFont(font, 100);
  const tail = (ctx.measureText('ç').actualBoundingBoxDescent + ctx.measureText('d').actualBoundingBoxAscent) / 100;
  const leading = arabic ? ARABIC_LINE : Math.min(1.4, Math.max(LINE, tail + 0.05));
  const { size, lines } = fitText(ctx, text, font, w * box.w, h * box.h * Math.max(1, job.size), box.lines, cap, leading);
  if (!size) return;

  ctx.save();
  ctx.font = cssFont(font, size);
  ctx.textAlign = 'left';
  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  // Çıkış: son anda hızla solar.
  ctx.globalAlpha = Math.min(1, Math.max(0, job.left / 0.16));
  const breathe = behind ? 1 + 0.03 * job.beat.pulse * job.power : 1;
  ctx.translate(w / 2, h * box.y);
  ctx.scale(breathe, breathe);

  const gap = size * leading;
  const pieces: { s: string; x: number; y: number; w: number; order: number }[] = [];
  let order = 0;
  const lineBoxes: { x: number; y: number; w: number }[] = [];
  lines.forEach((line, i) => {
    const lw = ctx.measureText(line).width;
    const y = (i - (lines.length - 1) / 2) * gap + size * 0.34;
    lineBoxes.push({ x: -lw / 2, y, w: lw });
    const letters = (job.anim === 'zipla' || job.anim === 'ses') && !font.script && !arabic;
    const parts = letters ? Array.from(line) : line.split(' ');
    let used = '';
    parts.forEach((s) => {
      const before = ctx.measureText(used).width; const own = ctx.measureText(s).width;
      // Arapça sağdan sola dizilir.
      const x = arabic ? lw / 2 - before - own : -lw / 2 + before;
      if (s.trim()) { pieces.push({ s, x, y, w: own, order }); order += 1; }
      used += letters ? s : `${s} `;
    });
  });

  const t = job.since;
  const paint = (s: string, x: number, y: number) => {
    if (job.soft) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = size * 0.32; }
    if (job.style === 'golge') { ctx.fillStyle = job.accent; ctx.fillText(s, x + size * 0.055, y + size * 0.055); }
    if (job.style === 'kontur') {
      ctx.strokeStyle = job.ink; ctx.lineWidth = Math.max(2, size * 0.045); ctx.strokeText(s, x, y);
      return;
    }
    ctx.fillStyle = job.ink; ctx.fillText(s, x, y);
  };
  if (job.style === 'kutu') {
    // Kutular satır satır soldan açılır.
    ctx.fillStyle = job.accent;
    lineBoxes.forEach((b, i) => {
      const e = out(Math.min(1, Math.max(0, (t - i * 0.08) / 0.3)));
      const top = arabic ? 1.12 : 0.9; const tall = arabic ? 1.62 : 1.2;
      ctx.fillRect(b.x - size * 0.22, b.y - size * top, (b.w + size * 0.44) * e, size * tall);
    });
  }

  if (job.anim === 'daktilo' && !arabic) {
    const total = lines.reduce((n, l) => n + Array.from(l).length, 0);
    let show = Math.floor((t / Math.min(1.4, total * 0.055)) * total) + 1;
    lines.forEach((line, i) => {
      const chars = Array.from(line);
      if (show > 0) paint(chars.slice(0, show).join(''), lineBoxes[i].x, lineBoxes[i].y);
      show -= chars.length;
    });
  } else if (job.anim === 'kay' || job.anim === 'sabit' || job.anim === 'buyu') {
    const e = Math.min(1, t / (job.anim === 'sabit' ? 0.6 : 0.42));
    ctx.globalAlpha *= Math.min(1, e * (job.anim === 'sabit' ? 1 : 2));
    if (job.anim === 'kay') ctx.translate(0, (1 - out(e)) * size * 1.3);
    if (job.anim === 'buyu') { const k = Math.max(0.01, outBack(e)); ctx.scale(k, k); }
    lines.forEach((line, i) => paint(line, lineBoxes[i].x, lineBoxes[i].y));
  } else {
    const letters = job.anim === 'zipla' || job.anim === 'ses';
    const sung = job.anim === 'ses';
    const step = Math.min(letters ? 0.05 : 0.17, (letters ? 0.9 : 1) / Math.max(1, order));
    for (const p of pieces) {
      const e = Math.min(1, Math.max(0, (t - p.order * step) / 0.34));
      if (e <= 0) continue;
      const k = outBack(e);
      // "Sesle oynayan": her harf bir bandın sesiyle uzar.
      const tone = sung ? (job.beat.bands[p.order % job.beat.bands.length] ?? 0) * job.power : 0;
      const live = sung ? tone * size * 0.1 : letters ? Math.sin(Math.min(Math.PI, Math.max(0, job.beat.phase * Math.PI * 1.6 - p.order * 0.18))) * size * 0.07 * job.power : 0;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, e * 3);
      ctx.translate(p.x + p.w / 2, p.y - size * 0.34 + (1 - k) * size * 0.5 - live);
      ctx.scale(Math.max(0.01, k), Math.max(0.01, k * (1 + 0.26 * tone)));
      paint(p.s, -p.w / 2, size * 0.34);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Her zeminde okunan site adı: beyaz yazı, koyu kenar. */
export function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, place: Corner) {
  const m = Math.min(w, h);
  const size = m * 0.042;
  const tall = h / w > 1.5;
  const x = place === 'sol' ? w * 0.05 : place === 'sag' ? w * 0.95 : w / 2;
  const y = place === 'ust' ? h * (tall ? 0.085 : 0.05) : h * (tall ? 0.9 : 0.955);
  ctx.save();
  ctx.font = `760 ${size}px 'Archivo Variable', sans-serif`;
  ctx.textAlign = place === 'sol' ? 'left' : place === 'sag' ? 'right' : 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = 'rgba(20,20,24,.62)';
  ctx.strokeText(WATERMARK, x, y);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(WATERMARK, x, y);
  ctx.restore();
}

/** KAR-TA imzasının zemini: tokuşma anında iki kupanın arkasında güneş açılır. */
export function drawSignField(ctx: CanvasRenderingContext2D, w: number, h: number, sec: number) {
  ctx.fillStyle = SIGN_COLORS.field;
  ctx.fillRect(-w * 0.1, -h * 0.1, w * 1.2, h * 1.2);
  const e = Math.min(1, Math.max(0, (sec - CLINK) / 0.36));
  if (!e) return;
  ctx.fillStyle = SIGN_COLORS.sun;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.57, Math.min(w * 0.44, h * 0.34) * Math.max(0, outBack(e)), 0, Math.PI * 2); ctx.fill();
}

/** İlk notada KAR, ikincisinde TA, ardından site adı. */
export function drawSignText(ctx: CanvasRenderingContext2D, w: number, h: number, sec: number) {
  const size = Math.min(w * 0.215, h * 0.19);
  const y = h * (h / w > 1.5 ? 0.25 : 0.17);
  const pop = (from: number, len = 0.24) => outBack(Math.min(1, Math.max(0, (sec - from) / len)));
  ctx.save();
  ctx.font = `900 expanded ${size}px 'Archivo Variable', sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const parts = ['KAR', '-', 'TA'];
  const widths = parts.map((s) => ctx.measureText(s).width);
  const fit = Math.min(1, (w * 0.88) / widths.reduce((a, b) => a + b, 0));
  ctx.translate(w / 2, y); ctx.scale(fit, fit);
  let x = -widths.reduce((a, b) => a + b, 0) / 2;
  ctx.fillStyle = SIGN_COLORS.ink;
  parts.forEach((s, i) => {
    const k = pop(CLINK + (i ? SECOND : 0));
    if (k > 0.01) { ctx.save(); ctx.translate(x + widths[i] / 2, 0); ctx.scale(k, k); ctx.fillText(s, -widths[i] / 2, size * 0.35); ctx.restore(); }
    x += widths[i];
  });
  ctx.restore();

  const k = pop(CLINK + SECOND * 2);
  if (k <= 0.01) return;
  const small = Math.min(w * 0.072, h * 0.066);
  ctx.save();
  ctx.font = `800 ${small}px 'Archivo Variable', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const wide = ctx.measureText(WATERMARK).width + small * 1.1;
  ctx.translate(w / 2, h * (h / w > 1.5 ? 0.83 : 0.91)); ctx.scale(k, k);
  ctx.fillStyle = SIGN_COLORS.dark; ctx.fillRect(-wide / 2, -small * 0.85, wide, small * 1.7);
  ctx.fillStyle = SIGN_COLORS.ink; ctx.fillText(WATERMARK, 0, small * 0.04);
  ctx.restore();
}
