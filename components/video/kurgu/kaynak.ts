// Dosyalardan kare ve ses: önizlemede sessiz <video>, dışa aktarmada kare kare çözücü. Çizim bunlardan yalnız hazır olanı ister.
import { ALL_FORMATS, AudioBufferSink, BlobSource, CanvasSink, Input } from 'mediabunny';
import { shapeUrl } from '@/lib/tasarim/susler';
import type { ShapeSet } from '@/lib/tasarim/model';
import { Clip, Layer, Project, startsOf } from '@/lib/video/kurgu/proje';
import { RATE } from '../ses';
import { getMedia } from './depo';
import type { Picture } from './katman';

const MAX_PHOTO = 2160;
export const isVideo = (f: Pick<File, 'type' | 'name'>) => f.type.startsWith('video/') || (!f.type && /\.(mp4|mov|webm|mkv|m4v)$/i.test(f.name));
export const isImage = (f: Pick<File, 'type' | 'name'>) => f.type.startsWith('image/') || (!f.type && /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name));

const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Görsel açılamadı.')); i.src = src; });

/** Videonun süresi, boyu ve sesi olup olmadığı; tarayıcı görüntüsünü açamıyorsa açıklamalı hata. */
export async function probeVideo(file: File): Promise<{ total: number; w: number; h: number; audio: boolean }> {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error(`${file.name}: içinde görüntü yok.`);
    const total = await video.computeDuration();
    const audio = await input.getPrimaryAudioTrack();
    const el = document.createElement('video');
    const url = URL.createObjectURL(file);
    try {
      const plays = await new Promise<boolean>((ok) => { el.preload = 'metadata'; el.muted = true; el.onloadedmetadata = () => ok(el.videoWidth > 0); el.onerror = () => ok(false); setTimeout(() => ok(false), 8000); el.src = url; });
      if (!plays) throw new Error(`${file.name}: tarayıcınız bu video biçimini açamıyor. Telefonda "En uyumlu" (H.264) biçimiyle çekip deneyin.`);
    } finally { el.removeAttribute('src'); URL.revokeObjectURL(url); }
    return { total: Math.round(total * 1000) / 1000, w: await video.getDisplayWidth(), h: await video.getDisplayHeight(), audio: Boolean(audio) };
  } catch (e) {
    if (e instanceof Error && e.message.startsWith(file.name)) throw e;
    throw new Error(`${file.name}: bu video açılamadı.`);
  } finally { input.dispose(); }
}

/** Bir videonun eşit aralıklı küçük kareleri (zaman çizelgesi). */
export async function filmstrip(id: string, count: number, height = 96): Promise<HTMLCanvasElement | null> {
  const file = await getMedia(id);
  if (!file) return null;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) return null;
    const total = await track.computeDuration(); const from = await track.getFirstTimestamp();
    const width = Math.max(2, Math.round((height * (await track.getDisplayWidth())) / (await track.getDisplayHeight())));
    const out = document.createElement('canvas'); out.width = width * count; out.height = height;
    const ctx = out.getContext('2d')!; let i = 0;
    for await (const f of new CanvasSink(track, { width, height, fit: 'fill', poolSize: 2 }).canvasesAtTimestamps(Array.from({ length: count }, (_, k) => from + ((k + 0.3) / count) * (total - from)))) {
      if (f) ctx.drawImage(f.canvas, i * width, 0);
      i += 1;
    }
    return out;
  } catch { return null; } finally { input.dispose(); }
}

/** Videonun sesinin istenen bölümü, stüdyonun örnek hızında. Sesi yoksa null. */
export async function rangeAudio(file: File, from: number, to: number): Promise<AudioBuffer | null> {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track || !(await track.canDecode())) return null;
    const zero = Math.min(0, await track.getFirstTimestamp());
    const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil((to - from) * RATE)), RATE);
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers(from + zero, to + zero)) {
      const at = timestamp - zero - from; const src = ctx.createBufferSource(); src.buffer = buffer;
      src.connect(ctx.destination); src.start(Math.max(0, at), Math.max(0, -at));
    }
    return await ctx.startRendering();
  } finally { input.dispose(); }
}

/** Kaynağı olan her öğe: klip ya da üst katman. */
export interface Need { key: string; media: string; time: number; speed: number; film: boolean; volume: number }
const sourceTime = (o: { in?: number; speed?: number; total?: number }, local: number) => Math.min(Math.max(0, (o.total ?? 1e9) - 0.04), Math.max(0, (o.in ?? 0) + local * (o.speed ?? 1)));
/** `t` anında ekranda olan (ve `ahead` saniye içinde girecek) videolar ile fotoğraflar. */
export function needsAt(p: Project, t: number, ahead = 0, behind = 0): Need[] {
  const starts = startsOf(p.clips);
  const near = (at: number, len: number) => t + ahead >= at && t - behind < at + len;
  return [
    ...p.clips.flatMap((c: Clip, i): Need[] => {
      if (!c.media || !near(starts[i] - (i ? c.join.seconds / 2 : 0), c.len + (i ? c.join.seconds / 2 : 0) + (p.clips[i + 1]?.join.seconds ?? 0) / 2)) return [];
      return [{ key: c.id, media: c.media, time: sourceTime(c, t - starts[i]), speed: c.speed, film: c.kind === 'video', volume: c.volume }];
    }),
    ...p.layers.flatMap((l: Layer): Need[] => (l.media && near(l.at, l.len) ? [{ key: l.id, media: l.media, time: sourceTime(l, t - l.at), speed: l.speed ?? 1, film: l.kind === 'video', volume: l.volume ?? 1 }] : [])),
  ];
}

interface Film { el: HTMLVideoElement; url: string; media: string; seeking: number }

/** Önizleme kareleri: yakındaki her klip için bir sessiz video öğesi hazır durur. */
export function createFrames(onReady: () => void) {
  const photos = new Map<string, Picture | 'bekle' | 'yok'>();
  const films = new Map<string, Film>();
  let dead = false;

  const photo = (key: string, make: () => Promise<HTMLImageElement | ImageBitmap | HTMLCanvasElement>) => {
    const had = photos.get(key);
    if (had) return typeof had === 'string' ? null : had;
    photos.set(key, 'bekle');
    make().then((image) => {
      if (dead) return;
      const w = 'naturalWidth' in image ? image.naturalWidth || 512 : image.width; const h = 'naturalHeight' in image ? image.naturalHeight || 512 : image.height;
      photos.set(key, { image, w, h }); onReady();
    }, () => { photos.set(key, 'yok'); onReady(); });
    return null;
  };
  /** Büyük fotoğraf bir kez küçültülür: her karede on iki milyon noktayı çizmek telefonu yorar. */
  const media = (id: string) => photo(id, async () => {
    const file = await getMedia(id);
    if (!file) throw new Error('yok');
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url); await image.decode().catch(() => undefined);
      const k = Math.min(1, MAX_PHOTO / Math.max(image.naturalWidth, image.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(image.naturalWidth * k)); c.height = Math.max(1, Math.round(image.naturalHeight * k));
      const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, c.width, c.height);
      return c;
    } finally { URL.revokeObjectURL(url); }
  });
  const sticker = (s: { set: ShapeSet; name: string; color: string }) => (s.set === 'kt' ? null : photo(`sus:${s.set}/${s.name}/${s.set === 'ph' ? s.color : ''}`, async () => {
    const res = await fetch(shapeUrl(s.set, s.name));
    if (!res.ok) throw new Error('yok');
    let svg = await res.text();
    if (s.set === 'ph') svg = svg.split('currentColor').join(s.color);
    // Boyu yazılmamış SVG küçük çizilip büyütülünce bulanır.
    svg = svg.replace(/<svg([^>]*)>/, (_, a: string) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="512" height="512">`);
    return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  }));

  const drop = (key: string) => { const f = films.get(key); if (!f) return; films.delete(key); f.el.pause(); f.el.removeAttribute('src'); f.el.load(); URL.revokeObjectURL(f.url); };
  const openFilm = (n: Need) => {
    const el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.disablePictureInPicture = true;
    const f: Film = { el, url: '', media: n.media, seeking: 0 };
    films.set(n.key, f);
    const ready = () => { if (!dead) onReady(); };
    el.addEventListener('seeked', ready); el.addEventListener('loadeddata', ready);
    void getMedia(n.media).then((file) => { if (!file || films.get(n.key) !== f) return; f.url = URL.createObjectURL(file); el.src = f.url; el.currentTime = n.time; });
    return f;
  };

  return {
    /** Videoları `t` anına getirir; çalarken akar, dururken o karede bekler. */
    sync(p: Project, t: number, playing: boolean) {
      const now = new Set(needsAt(p, t).map((n) => n.key));
      const near = needsAt(p, t, 1.6, 0.4);
      const keep = new Set(near.map((n) => n.key));
      Array.from(films.keys()).forEach((k) => { if (!keep.has(k)) drop(k); });
      near.forEach((n) => {
        if (!n.film) { media(n.media); return; }
        let f = films.get(n.key);
        if (f && f.media !== n.media) { drop(n.key); f = undefined; }
        const { el } = f ?? openFilm(n);
        if (el.readyState < 1) return;
        const want = n.time; const off = Math.abs(el.currentTime - want);
        if (playing && now.has(n.key) && want < el.duration - 0.05) {
          el.playbackRate = Math.min(4, Math.max(0.25, n.speed));
          if (off > 0.22 && !el.seeking) el.currentTime = want;
          if (el.paused) void el.play().catch(() => undefined);
        } else {
          if (!el.paused) el.pause();
          if (off > 0.03 && !el.seeking) el.currentTime = want;
        }
      });
    },
    pause() { films.forEach((f) => f.el.pause()); },
    /** Şu an çizilebilecek kare; hazır değilse null. */
    get(key: string, id: string, film: boolean): Picture | null {
      if (!film) return media(id);
      const el = films.get(key)?.el;
      return el && el.readyState >= 2 && el.videoWidth ? { image: el, w: el.videoWidth, h: el.videoHeight } : null;
    },
    sticker,
    /** Bekleyen fotoğraf ve çıkartma var mı? */
    waiting: () => Array.from(photos.values()).includes('bekle'),
    /** Projenin bütün fotoğraf ve çıkartmaları inene dek bekler; açılamayan varsa hata verir. */
    async preload(p: Project) {
      const want = [...p.clips.filter((c) => c.kind === 'foto').map((c) => c.media), ...[...p.layers, ...(p.cover?.layers ?? [])].filter((l) => l.kind === 'foto').map((l) => l.media), p.cover?.media].filter((x): x is string => Boolean(x));
      const run = () => { want.forEach(media); [...p.layers, ...(p.cover?.layers ?? [])].forEach((l) => l.sticker && sticker(l.sticker)); };
      run();
      for (let i = 0; i < 400 && Array.from(photos.values()).includes('bekle'); i += 1) await new Promise((ok) => { setTimeout(ok, 50); });
      if (want.some((id) => photos.get(id) === 'yok')) throw new Error('Bir fotoğraf bu cihazda açılamadı. Kurgudan çıkarıp yeniden ekleyin.');
    },
    dispose() { dead = true; Array.from(films.keys()).forEach(drop); photos.clear(); },
  };
}
export type Frames = Pick<ReturnType<typeof createFrames>, 'get' | 'sticker'>;

/** Dışa aktarmanın kareleri: `at` söz verince istenen anın karesi `get` ile hazırdır. */
export function createReader(base: ReturnType<typeof createFrames>) {
  interface Reader { input: Input; sink: CanvasSink; zero: number; it: AsyncGenerator<{ canvas: HTMLCanvasElement | OffscreenCanvas; timestamp: number; duration: number }, void, unknown> | null; now: Picture | null; time: number; next: { picture: Picture; time: number } | null }
  const readers = new Map<string, Promise<Reader | HTMLVideoElement | null>>();
  const shown = new Map<string, Picture>();
  const open = async (n: Need): Promise<Reader | HTMLVideoElement | null> => {
    const file = await getMedia(n.media);
    if (!file) return null;
    const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
    const track = await input.getPrimaryVideoTrack();
    if (track && 'VideoDecoder' in window && await track.canDecode()) {
      const w = await track.getDisplayWidth(); const h = await track.getDisplayHeight(); const k = Math.min(1, MAX_PHOTO / Math.max(w, h));
      return { input, sink: new CanvasSink(track, { width: Math.round(w * k), height: Math.round(h * k), fit: 'fill', poolSize: 4 }), zero: await track.getFirstTimestamp(), it: null, now: null, time: -1, next: null };
    }
    // Çözücü yoksa video öğesi kareye getirilir: yavaştır ama aynı sonucu verir.
    input.dispose();
    const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = URL.createObjectURL(file);
    await new Promise<void>((ok) => { el.onloadeddata = () => ok(); el.onerror = () => ok(); setTimeout(ok, 6000); });
    return el;
  };
  const wrap = (c: HTMLCanvasElement | OffscreenCanvas): Picture => ({ image: c, w: c.width, h: c.height });
  const seek = async (r: Reader, want: number) => {
    const t = want + r.zero;
    if (!r.it || t < r.time - 0.001 || t > r.time + 2) { await r.it?.return(); r.it = r.sink.canvases(t); r.now = null; r.next = null; }
    for (;;) {
      if (r.next) { if (r.next.time > t + 0.001 && r.now) return; r.now = r.next.picture; r.time = r.next.time; r.next = null; }
      const step = await r.it.next();
      if (step.done) return;
      r.next = { picture: wrap(step.value.canvas), time: step.value.timestamp };
      if (!r.now) { r.now = r.next.picture; r.time = r.next.time; r.next = null; }
    }
  };
  return {
    async at(p: Project, t: number) {
      const needs = needsAt(p, t); const live = new Set(needs.map((n) => n.key));
      for (const [key, r] of Array.from(readers)) if (!live.has(key)) { readers.delete(key); shown.delete(key); const x = await r; if (x instanceof HTMLVideoElement) URL.revokeObjectURL(x.src); else if (x) { await x.it?.return(); x.input.dispose(); } }
      await Promise.all(needs.map(async (n) => {
        if (!n.film) { base.get(n.key, n.media, false); return; }
        if (!readers.has(n.key)) readers.set(n.key, open(n));
        const r = await readers.get(n.key);
        if (!r) return;
        if (r instanceof HTMLVideoElement) {
          await new Promise<void>((ok) => { if (Math.abs(r.currentTime - n.time) < 0.005) { ok(); return; } r.onseeked = () => ok(); setTimeout(ok, 1500); r.currentTime = n.time; });
          if (r.videoWidth) shown.set(n.key, { image: r, w: r.videoWidth, h: r.videoHeight });
          return;
        }
        await seek(r, n.time);
        if (r.now) shown.set(n.key, r.now);
      }));
    },
    get: (key: string, id: string, film: boolean) => (film ? shown.get(key) ?? null : base.get(key, id, false)),
    sticker: base.sticker,
    async dispose() { for (const r of Array.from(readers.values())) { const x = await r.catch(() => null); if (x && !(x instanceof HTMLVideoElement)) { await x.it?.return(); x.input.dispose(); } } readers.clear(); shown.clear(); },
  };
}
