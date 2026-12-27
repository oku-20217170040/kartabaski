/**
 * Kurgu masasının ressamı: çizelgenin `t` anındaki karesi. Önizleme, küçük resim, kapak ve indirilen dosya aynı işlevi kullanır.
 * Sıra: klip (varsa geçişteki iki klip) → filtre ve efekt → geçiş → katmanlar → site adı.
 */
import { MUG_MODELS, MugModelId, printSize } from '@/lib/mug3d';
import type { PrintContent } from '@/lib/mug-print';
import { RATIOS, photosOf } from '@/lib/video/model';
import { SIGN_SECONDS, signScene } from '@/lib/video/imza';
import { smooth } from '@/lib/video/hareket';
import { Clip, Layer, Look, Place, Project, clipAt, isEmpty, lengthOf, startsOf } from '@/lib/video/kurgu/proje';
import type { Pulse } from '@/lib/video/kurgu/sesler';
import { mugPlan } from '@/lib/video/kurgu/oto-kurgu';
import { loadFont } from '@/lib/tasarim/yazi-tipleri';
import { isArabic } from '@/lib/video/model';
import { Cut, Engine, createEngine } from '../motor';
import { readyPhoto } from '../resim';
import { drawWatermark } from '../yazi';
import { readyFont, videoFont } from '../use-studyo';
import { getMedia } from './depo';
import { Mixer, createMixer, isPlain } from './gl';
import { Picture, boxOf, drawLayer, forgetText } from './katman';
import type { Frames } from './kaynak';

export interface StageMug { slug: string; title: string; model: MugModelId; colors: string[] }
const COLORS = 6;
/** Telefonlar aynı anda birkaç WebGL tuvalinden fazlasını tutmaz. */
const MAX_ENGINES = 3;

export const frameSize = (p: Pick<Project, 'ratio'>, side: number) => { const { w, h } = RATIOS[p.ratio]; const k = side / Math.min(w, h); const even = (n: number) => Math.round((n * k) / 2) * 2; return { width: even(w), height: even(h) }; };

interface Slot { engine: Engine; key: string; colors: string; job: Promise<void>; ready: boolean; moves: Set<string>; used: number }

async function printOf(p: Project, id: string | null, side: 'front' | 'back', model: MugModelId): Promise<PrintContent | null> {
  const media = id ? p.designs[id]?.[side] : undefined;
  const file = media && await getMedia(media);
  if (!file) return null;
  const photo = new Image(); photo.src = URL.createObjectURL(file); await photo.decode();
  // Fotoğraf kutusu alanın üçte ikisidir; tam baskı alanı kenardan kenara gelsin.
  const s = printSize(MUG_MODELS[model], 1200); const w = photo.naturalWidth; const h = photo.naturalHeight;
  const whole = Math.min(s.width / w, s.height / h) / Math.min((s.width * 0.66) / w, s.height / h);
  return { text: '', font: 'duz', photo, placement: { x: 0, y: 0, scale: p.designs[id!].full ? whole : Math.min(whole, 1.2) * 0.92, rotate: 0 } };
}

export function createStage(mugs: StageMug[], onReady: () => void) {
  const slots = new Map<string, Slot>(); let clock = 0; let dead = false;
  const mixer: Mixer | null = (() => { try { return createMixer(); } catch { return null; } })();
  const board = () => document.createElement('canvas');
  const [one, two, spare, tiny, part] = [board(), board(), board(), board(), board()];
  const loads = new Map<string, Promise<unknown>>();
  let slow = false; let error = '';

  /** Kupanın renkleri altışarlık sabit takımlara bölünür: her takım bir motordur, proje değişse de aynı kalır. */
  const groupOf = (c: Clip) => {
    const { slug, design, color } = c.mug!; const mug = mugs.find((m) => m.slug === slug) ?? mugs[0]; const all = mug?.colors ?? [];
    const g = Math.floor(Math.max(0, all.indexOf(color)) / COLORS); const list = all.slice(g * COLORS, g * COLORS + COLORS);
    return { mug, key: `${slug}|${design ?? ''}|${g}`, colors: list.length ? list : [color], design };
  };
  const signSlot = (p: Project) => { const c = p.clips.find((x) => x.mug); return c ? groupOf(c) : mugs[0] ? { mug: mugs[0], key: `${mugs[0].slug}||0`, colors: mugs[0].colors.slice(0, COLORS), design: null } : null; };

  const ensure = (p: Project, c: Clip): Slot | null => {
    const g = c.mug ? groupOf(c) : signSlot(p);
    if (!g?.mug) return null;
    const { mug, key, design } = g; const colors = g.colors.join('|'); clock += 1;
    let s = slots.get(key);
    if (!s) {
      if (slots.size >= MAX_ENGINES) { const old = Array.from(slots.values()).sort((a, b) => a.used - b.used)[0]; old.engine.dispose(); slots.delete(old.key); }
      try { s = { engine: createEngine(), key, colors: '', job: Promise.resolve(), ready: false, moves: new Set(), used: clock }; } catch { error = 'Cihazınız üç boyutlu görüntüyü desteklemiyor.'; return null; }
      slow = s.engine.slow; slots.set(key, s);
    }
    s.used = clock;
    const slot = s;
    if (slot.colors !== colors) {
      slot.colors = colors; slot.moves.clear();
      slot.job = slot.job.then(async () => {
        const [front, back] = await Promise.all([printOf(p, design, 'front', mug.model), printOf(p, design, 'back', mug.model)]);
        if (dead || slot.colors !== colors) return;
        await slot.engine.load({ model: MUG_MODELS[mug.model], color: g.colors[0], colors: g.colors, front: front ?? { text: '', font: 'duz', photo: null }, back });
        slot.ready = true; onReady();
      }).catch((e) => { console.error('[kurgu]', e); });
    }
    const scenes = c.mug?.plan.scenes ?? [signScene]; const tag = `${scenes[0].move}|${c.mug?.color ?? ''}`;
    if (!slot.moves.has(tag)) {
      slot.moves.add(tag);
      slot.job = slot.job.then(async () => { if (!dead && slots.get(key) === slot) { await slot.engine.prepare({ scenes }, slot.engine.tintOf(c.mug?.color ?? '')); onReady(); } }).catch(() => undefined);
    }
    return slot;
  };
  /** Yazı tipleri ve zemin fotoğrafları; inmekte olanlar da beklenir. */
  const assets = (p: Project): Promise<unknown> => {
    const jobs: Promise<unknown>[] = [];
    const need = (key: string, make: () => Promise<unknown>) => { let j = loads.get(key); if (!j) { j = make().then(() => { forgetText(); onReady(); }).catch(() => { loads.delete(key); }); loads.set(key, j); } jobs.push(j); };
    [...p.layers, ...(p.cover?.layers ?? [])].forEach((l) => l.text && [l.text.font, ...(isArabic(l.text.text) ? ['amiri'] : [])].forEach((f) => need(`tip:${f}`, () => loadFont(f))));
    p.clips.forEach((c) => {
      if (!c.mug) return;
      const { plan } = c.mug; const masa = Boolean(plan.hikaye);
      photosOf(plan).forEach((g) => need(`zemin:${g}|${masa}`, () => readyPhoto(g, masa)));
      if (plan.scenes[0].text) need(`tip:${plan.font}`, () => readyFont(plan));
    });
    return Promise.all(jobs);
  };

  const cuts = new WeakMap<Clip, { pulse: Pulse; from: number; cut: Cut }>();
  const cutOf = (c: Clip, from: number, pulse: Pulse): Cut => {
    const had = cuts.get(c);
    if (had && had.pulse === pulse && had.from === from) return had.cut;
    const total = Math.max(0.2, c.total);
    const plan = c.mug ? { ...c.mug.plan, seconds: total } : mugPlan({ move: 'kapak', ground: 'duz', a: '#1D47C4', b: '#1D47C4', ink: '#FFFFFF', accent: '#FFC51B' }, SIGN_SECONDS, '9:16');
    const scene = c.mug ? plan.scenes[0] : signScene; const seconds = c.mug ? total : SIGN_SECONDS;
    // Hızı değişen klibin kendi saati müzikle örtüşmez: düz tempoyla oynar.
    const rhythm = pulse.slice(c.speed === 1 ? from - c.in : -9, seconds);
    const cut: Cut = { plan, rhythm, slots: [{ scene, index: 0, from: 0, to: seconds }], font: videoFont(plan.font), room: c.mug?.room };
    cuts.set(c, { pulse, from, cut });
    return cut;
  };

  const place = (ctx: CanvasRenderingContext2D, pic: Picture, W: number, H: number, fit: Clip['fit'], at: Place, extra = { x: 0, y: 0, k: 1, r: 0 }) => {
    const k = (fit === 'sigdir' ? Math.min(W / pic.w, H / pic.h) : Math.max(W / pic.w, H / pic.h)) * at.scale * extra.k;
    ctx.save();
    ctx.translate((at.x + extra.x) * W, (at.y + extra.y) * H); ctx.rotate(at.rot + extra.r); ctx.scale(at.flip ? -k : k, k);
    ctx.drawImage(pic.image, 0, 0, pic.w, pic.h, -pic.w / 2, -pic.h / 2, pic.w, pic.h);
    ctx.restore();
  };
  /** Düz ve açık zeminli ürün fotoğrafının zemin rengi; değilse boş. Her görsel için bir kez bakılır. */
  const plains = new WeakMap<object, string>();
  const plainOf = (pic: Picture): string => {
    const had = plains.get(pic.image as object);
    if (had !== undefined) return had;
    let found = '';
    try {
      const c = document.createElement('canvas'); c.width = 16; c.height = 16;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(pic.image, 0, 0, pic.w, pic.h, 0, 0, 16, 16);
      const at = [[0, 0], [15, 0], [0, 15], [15, 15], [8, 0]].map(([x, y]) => Array.from(g.getImageData(x, y, 1, 1).data));
      if (at.every((x) => x[3] > 250 && Math.min(x[0], x[1], x[2]) > 215) && Math.max(...at.map((x) => x[0])) - Math.min(...at.map((x) => x[0])) < 14) found = `rgb(${[0, 1, 2].map((i) => Math.round((at[0][i] + at[1][i]) / 2)).join(',')})`;
    } catch { /* okunamayan görselde buğulu zemin kalır */ }
    plains.set(pic.image as object, found);
    return found;
  };
  const under = (ctx: CanvasRenderingContext2D, p: Project, pic: Picture | null, W: number, H: number, still = false) => {
    ctx.fillStyle = p.back.color; ctx.fillRect(0, 0, W, H);
    if (p.back.kind !== 'bulanik' || !pic) return;
    const plain = still ? plainOf(pic) : '';
    if (plain) { ctx.fillStyle = plain; ctx.fillRect(0, 0, W, H); return; }
    // Küçücük çizilip büyütülen görüntü kendiliğinden buğulanır; her tarayıcıda çalışır.
    tiny.width = 24; tiny.height = Math.max(4, Math.round((24 * H) / W));
    const t = tiny.getContext('2d')!; place(t, pic, tiny.width, tiny.height, 'doldur', { x: 0.5, y: 0.5, scale: 1.1, rot: 0, flip: false });
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tiny, 0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 0, W, H);
  };
  const MOTION: Record<string, (e: number, beat: number) => { x: number; y: number; k: number; r: number }> = {
    yaklas: (e) => ({ x: 0, y: 0, k: 1 + 0.16 * e, r: 0 }), uzaklas: (e) => ({ x: 0, y: 0, k: 1.16 - 0.16 * e, r: 0 }),
    sola: (e) => ({ x: 0.06 - 0.12 * e, y: 0, k: 1.14, r: 0 }), saga: (e) => ({ x: -0.06 + 0.12 * e, y: 0, k: 1.14, r: 0 }),
    yukari: (e) => ({ x: 0, y: 0.05 - 0.1 * e, k: 1.12, r: 0 }), asagi: (e) => ({ x: 0, y: -0.05 + 0.1 * e, k: 1.12, r: 0 }),
    egik: (e) => ({ x: 0, y: 0, k: 1.12 + 0.14 * e, r: -0.05 + 0.1 * e }), vurus: (e, b) => ({ x: 0, y: 0, k: 1.02 + 0.06 * e + 0.07 * b, r: 0 }),
  };

  /** Klibin kendi görüntüsü `into` tuvaline; `local` klibin başından geçen süredir (geçişte sınırın dışına taşar). */
  const drawClip = (into: HTMLCanvasElement, p: Project, c: Clip, from: number, local: number, W: number, H: number, frames: Frames, pulse: Pulse, edited: boolean): HTMLCanvasElement => {
    if (into.width !== W || into.height !== H) { into.width = W; into.height = H; }
    const ctx = into.getContext('2d')!; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    const beat = pulse.at(from + local);
    if (c.mug || c.kind === 'imza') {
      const slot = ensure(p, c); const cut = cutOf(c, from, pulse);
      if (!slot?.ready) { ctx.fillStyle = cut.plan.background.a; ctx.fillRect(0, 0, W, H); } else {
        const at = Math.min(Math.max(0, c.in + local * c.speed), (c.mug ? c.total : SIGN_SECONDS) - 1e-3); const { x, y, scale, rot, flip } = c.place;
        const plain = scale === 1 && x === 0.5 && y === 0.5 && !rot && !flip;
        cut.tint = c.mug ? slot.engine.tintOf(c.mug.color) : 0;
        if (plain) slot.engine.render(into, cut, at);
        else {
          if (spare.width !== W || spare.height !== H) { spare.width = W; spare.height = H; }
          slot.engine.render(spare, cut, at);
          const pic = { image: spare, w: W, h: H }; under(ctx, p, pic, W, H); place(ctx, pic, W, H, 'doldur', c.place);
        }
      }
    } else {
      const pic = c.media ? frames.get(c.id, c.media, c.kind === 'video') : null;
      under(ctx, p, pic, W, H, c.kind === 'foto');
      if (pic) place(ctx, pic, W, H, c.fit, c.place, edited ? undefined : MOTION[c.motion]?.(smooth(Math.min(1, Math.max(0, local / c.len))), beat));
    }
    if (isPlain(c.look) || !mixer) return into;
    const done = mixer.look(into, c.look, from + local, beat);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.drawImage(done, 0, 0);
    return into;
  };

  const layerPicture = (l: Layer, frames: Frames, W: number, H: number, t: number, beat: number): Picture | null => {
    if (l.sticker) return frames.sticker(l.sticker);
    const pic = l.media ? frames.get(l.id, l.media, l.kind === 'video') : null;
    if (!pic || !l.look || isPlain(l.look) || !mixer) return pic;
    const k = Math.min(1, (Math.min(W, H) * 0.5 * l.place.scale) / Math.max(pic.w, pic.h));
    part.width = Math.max(2, Math.round(pic.w * k)); part.height = Math.max(2, Math.round(pic.h * k));
    const ctx = part.getContext('2d')!; ctx.drawImage(pic.image, 0, 0, pic.w, pic.h, 0, 0, part.width, part.height);
    const done = mixer.look(part, l.look, t, beat);
    ctx.clearRect(0, 0, part.width, part.height); ctx.drawImage(done, 0, 0);
    return { image: part, w: part.width, h: part.height };
  };

  const render = (canvas: HTMLCanvasElement, p: Project, time: number, frames: Frames, pulse: Pulse, edit: string | null = null) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || dead) return;
    const W = canvas.width; const H = canvas.height; const total = lengthOf(p); const t = Math.min(Math.max(0, time), total - 1e-3);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    const hit = clipAt(p, t);
    if (!hit) { ctx.fillStyle = p.back.color; ctx.fillRect(0, 0, W, H); } else {
      const starts = startsOf(p.clips); const { clip, index, from } = hit; const local = t - from;
      // Geçiş sınırın iki yanına yayılır; kliplerin yarısından uzun olamaz.
      const reach = (i: number) => { const c = p.clips[i]; const b = p.clips[i - 1]; return c && b && c.join.kind !== 'kesme' ? Math.min(c.join.seconds / 2, c.len * 0.48, b.len * 0.48) : 0; };
      const inn = reach(index); const off = reach(index + 1);
      const cross = inn && local < inn ? { i: index, p: 0.5 + local / inn / 2 } : off && clip.len - local < off ? { i: index + 1, p: 0.5 - (clip.len - local) / off / 2 } : null;
      if (!cross) ctx.drawImage(drawClip(one, p, clip, from, local, W, H, frames, pulse, edit === clip.id), 0, 0);
      else {
        const a = p.clips[cross.i - 1]; const b = p.clips[cross.i];
        const A = drawClip(one, p, a, starts[cross.i - 1], t - starts[cross.i - 1], W, H, frames, pulse, false);
        const B = drawClip(two, p, b, starts[cross.i], t - starts[cross.i], W, H, frames, pulse, false);
        const paint = b.kind === 'imza' ? '#FFC51B' : b.mug?.plan.accent ?? a.mug?.plan.accent ?? '#FFC51B';
        if (mixer) ctx.drawImage(mixer.join(A, B, b.join.kind, cross.p, paint), 0, 0);
        else { ctx.drawImage(A, 0, 0); ctx.globalAlpha = smooth(cross.p); ctx.drawImage(B, 0, 0); ctx.globalAlpha = 1; }
      }
    }
    const beat = pulse.at(t);
    p.layers.forEach((l) => { if (t >= l.at - 1e-6 && t < l.at + l.len) drawLayer({ ctx, W, H, t, beat, picture: l.text ? null : layerPicture(l, frames, W, H, t, beat), still: edit === l.id }, l); });
    if (p.mark && hit?.clip.kind !== 'imza' && !isEmpty(p)) drawWatermark(ctx, W, H, 'alt');
  };

  /** Kapak: seçilen kare ya da görsel, üstünde kendi yazılarıyla. */
  const cover = (canvas: HTMLCanvasElement, p: Project, frames: Frames, pulse: Pulse) => {
      const c = p.cover; if (!c) return;
      const ctx = canvas.getContext('2d')!; const W = canvas.width; const H = canvas.height;
      const pic = c.media ? frames.get('kapak', c.media, false) : null;
      if (c.media) { ctx.setTransform(1, 0, 0, 1, 0, 0); under(ctx, p, pic, W, H); if (pic) place(ctx, pic, W, H, 'doldur', { x: 0.5, y: 0.5, scale: 1, rot: 0, flip: false }); } else render(canvas, { ...p, layers: [], mark: false }, c.t, frames, pulse);
      c.layers.forEach((l) => drawLayer({ ctx, W, H, t: l.at, beat: 0, picture: l.text ? null : layerPicture(l, frames, W, H, 0, 0), still: true }, l));
  };
  const measure = board().getContext('2d')!;

  return {
    cover,
    /** Videonun `t` karesi; istenirse ilk an kapaktır. */
    render(canvas: HTMLCanvasElement, p: Project, t: number, frames: Frames, pulse: Pulse, edit: string | null = null) { if (p.cover?.first && t < 0.1 && !edit) cover(canvas, p, frames, pulse); else render(canvas, p, t, frames, pulse, edit); },
    /** Yazısız, filigransız kare: küçük resimler bununla çizilir. */
    still(canvas: HTMLCanvasElement, p: Project, t: number, frames: Frames, pulse: Pulse) { render(canvas, { ...p, layers: [], mark: false }, t, frames, pulse); },
    /** Katmanın kutusu, verilen kadraja göre. */
    box: (l: Layer, frames: Frames, W: number, H: number) => boxOf(measure, l, W, H, l.sticker ? frames.sticker(l.sticker) : l.media ? frames.get(l.id, l.media, l.kind === 'video') : null),
    /** Filtre, efekt ve geçiş seçeneklerinin örnek karesi. */
    sampleLook(canvas: HTMLCanvasElement, from: HTMLCanvasElement, look: Look, t = 0.3) { canvas.getContext('2d')!.drawImage(mixer && !isPlain(look) ? mixer.look(from, look, t, 0.8) : from, 0, 0, canvas.width, canvas.height); },
    sampleJoin(canvas: HTMLCanvasElement, a: HTMLCanvasElement, b: HTMLCanvasElement, kind: string, part: number) { canvas.getContext('2d')!.drawImage(mixer ? mixer.join(a, b, kind, part, '#FFC51B') : part < 0.5 ? a : b, 0, 0, canvas.width, canvas.height); },
    /** `t` civarındaki kupaları şimdiden hazırlar. */
    warm(p: Project, t: number, ahead = 3) {
      void assets(p); const starts = startsOf(p.clips); let n = 0;
      p.clips.forEach((c, i) => { if ((c.mug || c.kind === 'imza') && t + ahead >= starts[i] && t - 0.5 < starts[i] + c.len && n < MAX_ENGINES) { n += 1; ensure(p, c); } });
    },
    /** Dışa aktarmada o karenin her şeyi hazır olana dek bekler. */
    async settle(p: Project, t: number) {
      await assets(p); const starts = startsOf(p.clips);
      const now = p.clips.filter((c, i) => (c.mug || c.kind === 'imza') && t >= starts[i] - (i ? c.join.seconds : 0) && t <= starts[i] + c.len + (p.clips[i + 1]?.join.seconds ?? 0));
      const list = now.map((c) => ensure(p, c));
      if (now.length && list.some((s) => !s)) throw new Error(error || 'Kupa hazırlanamadı.');
      await Promise.all(list.map((s) => s!.job));
    },
    ready(p: Project, t: number) { const h = clipAt(p, t); return !h || !(h.clip.mug || h.clip.kind === 'imza') || Boolean(ensure(p, h.clip)?.ready); },
    exact(on: boolean) { slots.forEach((s) => s.engine.exact(on)); },
    get slow() { return slow; }, get error() { return error; },
    dispose() { dead = true; slots.forEach((s) => s.engine.dispose()); slots.clear(); mixer?.dispose(); },
  };
}
export type Stage = ReturnType<typeof createStage>;
