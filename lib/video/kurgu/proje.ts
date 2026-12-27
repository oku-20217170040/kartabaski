// Kurgu masası: zaman çizelgesindeki projenin veri modeli ve bütün düzenleme işlemleri (saf, testli).
// Ana sırada klipler art arda dizilir; katmanlar (yazı, çıkartma, üst görüntü) ve sesler kendi saniyesinde durur.
import type { ShapeSet } from '@/lib/tasarim/model';
import type { Plan, Ratio, TextPlace } from '../model';

export type ClipKind = 'video' | 'foto' | 'kupa' | 'imza';
export type LayerKind = 'yazi' | 'cikartma' | 'foto' | 'video';
export type SoundKind = 'muzik' | 'kayit' | 'efekt';

/** Kadraja oranla yer; `scale` 1 iken klip kadrajı doldurur, katman kendi doğal boyundadır. */
export interface Place { x: number; y: number; scale: number; rot: number; flip: boolean }
/** Hepsi -1…1, sıfır dokunulmamış demektir. */
export interface Adjust { isik: number; kontrast: number; doygun: number; sicak: number; soluk: number }
export interface Look { filter: string; power: number; adjust: Adjust; effect: string; effectPower: number }

/** 3B kupa sahnesi: tek sahneli bir video tarifi, kupanın adı, rengi ve üstündeki tasarım. */
export interface MugScene { slug: string; color: string; design: string | null; plan: Plan; /** Yazıya bırakılan yer. */ room?: TextPlace }

export interface Clip {
  id: string; kind: ClipKind; name: string;
  /** Cihazda saklanan dosyanın kimliği (video, fotoğraf). */
  media?: string;
  mug?: MugScene;
  /** Kaynağın süresi (saniye). Fotoğraf ve kupa sahnesi istendiği kadar uzar. */
  total: number;
  /** Kaynağın kaçıncı saniyesinden başlar; `len` çizelgedeki süresidir (hız uygulanmış). */
  in: number; len: number; speed: number;
  volume: number;
  fit: 'doldur' | 'sigdir';
  place: Place; look: Look;
  /** Fotoğraf ve videoda yavaş kamera hareketi. */
  motion: string;
  /** Önceki kliple arasındaki geçiş. */
  join: { kind: string; seconds: number };
}

export interface TextProps { text: string; font: string; style: string; color: string; accent: string; align: 'sol' | 'orta' | 'sag'; size: number }
export interface Layer {
  id: string; kind: LayerKind; at: number; len: number; place: Place; opacity: number;
  /** Giriş, çıkış ve süren hareket. */
  enter: string; leave: string; loop: string;
  text?: TextProps;
  sticker?: { set: ShapeSet; name: string; color: string };
  media?: string; total?: number; in?: number; speed?: number; volume?: number; look?: Look;
}

export interface SoundItem {
  id: string; kind: SoundKind; name: string;
  /** Müzik listesindeki kimlik, cihazdaki dosya (`medya:`) ya da üretilen efekt (`efekt:`). */
  track: string;
  at: number; in: number; len: number; total: number;
  volume: number; fadeIn: number; fadeOut: number;
}

export interface Cover { /** Videodan alınan kare. */ t: number; /** Kendi görseli seçildiyse. */ media?: string; layers: Layer[]; /** Videonun ilk karesi de kapak olsun. */ first: boolean }
export interface Design { ad: string; front?: string; back?: string; /** Görsel baskı alanının tamamıdır (ekrandaki tasarımın kopyası); değilse ortalanır. */ full?: boolean }

export interface Project {
  v: 1; id: string; name: string; ratio: Ratio; updatedAt: number;
  /** Müşteri siparişinden yapıldıysa; taslaktan açılınca da izin sorulur ve sipariş silinince video silinir. */
  order?: string;
  /** Dini kurgudan çevrildi: paylaşım açıklamasına ürün yazılmaz. */
  dini?: boolean;
  back: { kind: 'bulanik' | 'renk'; color: string };
  clips: Clip[]; layers: Layer[]; sounds: SoundItem[];
  cover: Cover | null;
  /** Köşede kartabaski.com. */
  mark: boolean;
  /** Kupalara basılan tasarımlar. */
  designs: Record<string, Design>;
}

export const MIN_LEN = 0.2;
export const MAX_SECONDS = 300;
/** Boş projede çizelgenin süresi. */
const EMPTY_SECONDS = 3;
export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

let counter = 0;
export const newId = (kind: string) => `${kind}-${Date.now().toString(36)}-${(counter += 1).toString(36)}`;

export const centre = (over: Partial<Place> = {}): Place => ({ x: 0.5, y: 0.5, scale: 1, rot: 0, flip: false, ...over });
export const plainLook = (over: Partial<Look> = {}): Look => ({ filter: 'yok', power: 1, adjust: { isik: 0, kontrast: 0, doygun: 0, sicak: 0, soluk: 0 }, effect: 'yok', effectPower: 0.7, ...over });

export function emptyProject(ratio: Ratio = '9:16', name = ''): Project {
  return { v: 1, id: newId('p'), name, ratio, updatedAt: Date.now(), back: { kind: 'bulanik', color: '#121214' }, clips: [], layers: [], sounds: [], cover: null, mark: true, designs: {} };
}

export const makeClip = (over: Partial<Clip> & Pick<Clip, 'kind' | 'len'>): Clip => ({
  id: newId('k'), name: '', total: over.total ?? over.len, in: 0, speed: 1, volume: 1, fit: 'doldur', place: centre(), look: plainLook(), motion: 'sabit', join: { kind: 'kesme', seconds: 0.5 }, ...over,
});
export const makeLayer = (over: Partial<Layer> & Pick<Layer, 'kind' | 'at' | 'len'>): Layer => ({
  id: newId('l'), place: centre(), opacity: 1, enter: 'belir', leave: 'yok', loop: 'yok', ...over,
});
export const makeText = (text: string, at: number, len: number, props: Partial<TextProps> = {}, over: Partial<Layer> = {}): Layer =>
  makeLayer({ kind: 'yazi', at, len, enter: 'buyu', text: { text, font: 'duz', style: 'duz', color: '#FFFFFF', accent: '#FFC51B', align: 'orta', size: 1, ...props }, ...over });
export const makeSound = (over: Partial<SoundItem> & Pick<SoundItem, 'track' | 'at' | 'len' | 'total' | 'name'>): SoundItem => ({
  id: newId('s'), kind: 'muzik', in: 0, volume: 0.9, fadeIn: 0, fadeOut: 0.8, ...over,
});

/** Süresi kendi dosyasıyla sınırlı mı? */
const bounded = (c: Pick<Clip, 'kind'>) => c.kind === 'video';

/** Her klibin çizelgedeki başlangıcı. */
export function startsOf(clips: Pick<Clip, 'len'>[]): number[] {
  let t = 0;
  return clips.map((c) => { const at = t; t = r3(t + c.len); return at; });
}
export function lengthOf(p: Pick<Project, 'clips' | 'layers' | 'sounds'>): number {
  const main = r3(p.clips.reduce((n, c) => n + c.len, 0));
  if (main) return main;
  const ends = [...p.layers, ...p.sounds.map((s) => ({ at: s.at, len: s.len }))].map((x) => x.at + x.len);
  return ends.length ? r3(Math.max(EMPTY_SECONDS, ...ends)) : EMPTY_SECONDS;
}
export const isEmpty = (p: Pick<Project, 'clips' | 'layers' | 'sounds'>) => !p.clips.length && !p.layers.length && !p.sounds.length;

export function clipAt(p: Pick<Project, 'clips'>, t: number): { clip: Clip; index: number; from: number } | null {
  let from = 0;
  for (let i = 0; i < p.clips.length; i += 1) {
    const clip = p.clips[i];
    if (t < from + clip.len - 1e-6 || i === p.clips.length - 1) return { clip, index: i, from };
    from = r3(from + clip.len);
  }
  return null;
}

/** Ana sırada bir yer uzayınca ya da kısalınca ondan sonraki katman ve efektler de kayar; müzik yerinde durur. */
function ripple(p: Project, from: number, delta: number, stretch = false): Project {
  if (Math.abs(delta) < 1e-6) return p;
  const shift = <T extends { at: number }>(x: T): T => (x.at >= from - 1e-3 ? { ...x, at: r3(Math.max(0, x.at + delta)) } : x);
  // Klibin süresi değişince onunla biten yazı da onunla biter; sonraki yazının üstüne binmez.
  const end = from - Math.min(0, delta);
  const tied = (l: Layer) => stretch && l.kind !== 'video' && l.at < from - 0.3 && Math.abs(l.at + l.len - end) <= 0.2;
  return { ...p, layers: p.layers.map((l) => (tied(l) ? { ...l, len: r3(Math.max(0.3, l.len + delta)) } : shift(l))), sounds: p.sounds.map((s) => (s.kind === 'muzik' ? s : shift(s))) };
}

export function insertClips(p: Project, clips: Clip[], index = p.clips.length): Project {
  if (!clips.length) return p;
  const at = clamp(index, 0, p.clips.length);
  const from = at < p.clips.length ? startsOf(p.clips)[at] : lengthOf({ ...p, layers: [], sounds: [] });
  const added = clips.reduce((n, c) => n + c.len, 0);
  const moved = at < p.clips.length ? ripple(p, from, added) : p;
  return { ...moved, clips: [...p.clips.slice(0, at), ...clips, ...p.clips.slice(at)] };
}

/** Oynatma çizgisine en yakın klip sınırı: yeni klip oraya girer. */
export function slotNear(p: Project, t: number): number {
  const hit = clipAt(p, t);
  if (!hit) return 0;
  return t - hit.from > hit.clip.len / 2 ? hit.index + 1 : hit.index;
}

export const patchClip = (p: Project, id: string, next: Partial<Clip> | ((c: Clip) => Partial<Clip>)): Project => ({ ...p, clips: p.clips.map((c) => (c.id === id ? { ...c, ...(typeof next === 'function' ? next(c) : next) } : c)) });
export const patchLayer = (p: Project, id: string, next: Partial<Layer> | ((l: Layer) => Partial<Layer>)): Project => ({ ...p, layers: p.layers.map((l) => (l.id === id ? { ...l, ...(typeof next === 'function' ? next(l) : next) } : l)) });
export const patchSound = (p: Project, id: string, next: Partial<SoundItem> | ((s: SoundItem) => Partial<SoundItem>)): Project => ({ ...p, sounds: p.sounds.map((s) => (s.id === id ? { ...s, ...(typeof next === 'function' ? next(s) : next) } : s)) });

/** Klibin süresini değiştirir; sonrası birlikte kayar. */
export function resizeClip(p: Project, id: string, len: number): Project {
  const i = p.clips.findIndex((c) => c.id === id);
  if (i < 0) return p;
  const c = p.clips[i];
  const max = bounded(c) ? (c.total - c.in) / c.speed : MAX_SECONDS;
  const next = r3(clamp(len, MIN_LEN, Math.max(MIN_LEN, max)));
  if (next === c.len) return p;
  const from = startsOf(p.clips)[i];
  // Bölünmemiş kupa sahnesinin hareketi yeni süresine yayılır.
  const whole = !c.in && Math.abs(c.total - c.len * c.speed) < 0.02;
  const total = bounded(c) ? c.total : whole ? r3(next * c.speed) : Math.max(c.total, r3(c.in + next * c.speed));
  return ripple(patchClip(p, id, { len: next, total }), from + Math.min(c.len, next), next - c.len, true);
}

/** Uçtan kısaltma ya da uzatma: `delta` çizelge saniyesi. Sol uçta kaynağın başlangıcı kayar. */
export function trimClip(p: Project, id: string, edge: 'sol' | 'sag', delta: number): Project {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return p;
  if (edge === 'sag') return resizeClip(p, id, c.len + delta);
  if (c.kind !== 'video' && !c.in) return resizeClip(p, id, c.len - delta);
  const d = clamp(delta, -c.in / c.speed, c.len - MIN_LEN);
  if (!d) return p;
  const from = startsOf(p.clips)[p.clips.indexOf(c)];
  return ripple(patchClip(p, id, { in: r3(c.in + d * c.speed), len: r3(c.len - d) }), from + 1e-2, -d);
}

export function setSpeed(p: Project, id: string, speed: number): Project {
  const c = p.clips.find((x) => x.id === id);
  if (!c || speed === c.speed) return p;
  const s = clamp(speed, 0.1, 8);
  const from = startsOf(p.clips)[p.clips.indexOf(c)];
  const len = r3(Math.max(MIN_LEN, (c.len * c.speed) / s));
  return ripple(patchClip(p, id, { speed: s, len }), from + Math.min(c.len, len), len - c.len, true);
}

const cutItem = <T extends { id: string; at: number; len: number }>(x: T, t: number, id: string, extra: (used: number) => Partial<T>): T[] => {
  const used = r3(t - x.at);
  return [{ ...x, len: used }, { ...x, ...extra(used), id, at: r3(t), len: r3(x.len - used) }];
};
const inside = (at: number, len: number, t: number) => t > at + MIN_LEN / 2 && t < at + len - MIN_LEN / 2;

/** Seçili öğeyi (yoksa ana sıradaki klibi) `t` anında ikiye böler. Bölünemiyorsa proje aynen döner. */
export function splitAt(p: Project, t: number, id: string | null): Project {
  const layer = p.layers.find((l) => l.id === id);
  if (layer) {
    if (!inside(layer.at, layer.len, t)) return p;
    const parts = cutItem(layer, t, newId('l'), (used) => ({ in: (layer.in ?? 0) + used * (layer.speed ?? 1), enter: 'yok' }));
    return { ...p, layers: p.layers.flatMap((l) => (l === layer ? [{ ...parts[0], leave: 'yok' }, parts[1]] : [l])) };
  }
  const sound = p.sounds.find((s) => s.id === id);
  if (sound) {
    if (!inside(sound.at, sound.len, t)) return p;
    const parts = cutItem(sound, t, newId('s'), (used) => ({ in: r3(sound.in + used), fadeIn: 0 }));
    return { ...p, sounds: p.sounds.flatMap((s) => (s === sound ? [{ ...parts[0], fadeOut: 0 }, parts[1]] : [s])) };
  }
  const starts = startsOf(p.clips);
  const i = p.clips.findIndex((c, k) => (id ? c.id === id : true) && inside(starts[k], c.len, t));
  if (i < 0 || p.clips[i].kind === 'imza') return p;
  const c = p.clips[i]; const used = r3(t - starts[i]);
  const a: Clip = { ...c, len: used };
  const b: Clip = { ...c, id: newId('k'), in: r3(c.in + used * c.speed), len: r3(c.len - used), join: { kind: 'kesme', seconds: 0.5 } };
  return { ...p, clips: [...p.clips.slice(0, i), a, b, ...p.clips.slice(i + 1)] };
}

export function removeItem(p: Project, id: string): Project {
  const i = p.clips.findIndex((c) => c.id === id);
  if (i < 0) return { ...p, layers: p.layers.filter((l) => l.id !== id), sounds: p.sounds.filter((s) => s.id !== id) };
  const from = startsOf(p.clips)[i]; const { len } = p.clips[i];
  const clips = p.clips.filter((c) => c.id !== id);
  // Yalnız silinen klibin üstünde başlayan katman ve efektler de gider; son klip silinince onlar da kalkar.
  const gone = (x: { at: number; len: number }) => x.at >= from - 1e-3 && x.at < from + len - 1e-3 && x.at + x.len <= from + len + 0.05;
  const kept = { ...p, clips, layers: p.layers.filter((l) => !gone(l)), sounds: p.sounds.filter((s) => s.kind === 'muzik' || !gone(s)) };
  return ripple(kept, from + len, -len);
}

export function duplicate(p: Project, id: string): { project: Project; id: string } {
  const i = p.clips.findIndex((c) => c.id === id);
  if (i >= 0) { const copy = { ...p.clips[i], id: newId('k') }; return { project: insertClips(p, [copy], i + 1), id: copy.id }; }
  const layer = p.layers.find((l) => l.id === id);
  if (layer) { const copy = { ...layer, id: newId('l'), place: { ...layer.place, x: clamp(layer.place.x + 0.05, 0, 1), y: clamp(layer.place.y + 0.05, 0, 1) } }; return { project: { ...p, layers: [...p.layers, copy] }, id: copy.id }; }
  const sound = p.sounds.find((s) => s.id === id);
  if (sound) { const copy = { ...sound, id: newId('s'), at: r3(sound.at + sound.len) }; return { project: { ...p, sounds: [...p.sounds, copy] }, id: copy.id }; }
  return { project: p, id };
}

export function moveClip(p: Project, id: string, to: number): Project {
  const from = p.clips.findIndex((c) => c.id === id);
  const at = clamp(to, 0, p.clips.length - 1);
  if (from < 0 || from === at) return p;
  const clips = p.clips.slice(); const [c] = clips.splice(from, 1); clips.splice(at, 0, c);
  // Katmanlar altlarındaki kliple birlikte taşınır.
  const before = startsOf(p.clips); const after = new Map(clips.map((x, i) => [x.id, startsOf(clips)[i]]));
  const shift = <T extends { at: number }>(x: T): T => { const i = p.clips.findIndex((k, n) => x.at >= before[n] - 1e-3 && x.at < before[n] + k.len - 1e-3); return i < 0 ? x : { ...x, at: r3(x.at - before[i] + after.get(p.clips[i].id)!) }; };
  return { ...p, clips, layers: p.layers.map(shift), sounds: p.sounds.map((s) => (s.kind === 'muzik' ? s : shift(s))) };
}

/** Katman ya da sesin yerini değiştirir. */
export function moveItem(p: Project, id: string, at: number): Project {
  const t = r3(clamp(at, 0, Math.max(0, lengthOf(p) - MIN_LEN)));
  return { ...p, layers: p.layers.map((l) => (l.id === id ? { ...l, at: t } : l)), sounds: p.sounds.map((s) => (s.id === id ? { ...s, at: t } : s)) };
}

export function trimItem(p: Project, id: string, edge: 'sol' | 'sag', delta: number): Project {
  const sound = p.sounds.find((s) => s.id === id);
  if (sound) {
    if (edge === 'sag') return patchSound(p, id, { len: r3(clamp(sound.len + delta, MIN_LEN, sound.total - sound.in)) });
    const d = clamp(delta, -Math.min(sound.in, sound.at), sound.len - MIN_LEN);
    return patchSound(p, id, { at: r3(sound.at + d), in: r3(sound.in + d), len: r3(sound.len - d) });
  }
  const layer = p.layers.find((l) => l.id === id);
  if (!layer) return p;
  const film = layer.kind === 'video'; const speed = layer.speed ?? 1; const from = layer.in ?? 0;
  if (edge === 'sag') return patchLayer(p, id, { len: r3(clamp(layer.len + delta, MIN_LEN, film ? ((layer.total ?? 1e3) - from) / speed : MAX_SECONDS)) });
  const d = clamp(delta, -Math.min(layer.at, film ? from / speed : layer.at), layer.len - MIN_LEN);
  return patchLayer(p, id, { at: r3(layer.at + d), len: r3(layer.len - d), ...(film ? { in: r3(from + d * speed) } : {}) });
}

/** Üst üste binmeyen öğeler aynı satırı paylaşır: çizelge gereğinden yüksek olmaz. */
export function rowsOf<T extends { at: number; len: number }>(items: T[]): T[][] {
  const rows: T[][] = [];
  [...items].sort((a, b) => a.at - b.at).forEach((x) => {
    const row = rows.find((r) => { const last = r[r.length - 1]; return last.at + last.len <= x.at + 1e-3; });
    if (row) row.push(x); else rows.push([x]);
  });
  return rows;
}

/** `t`ye en yakın tutunma noktası; `reach` saniyeden uzaksa null. */
export function snap(t: number, points: number[], reach: number): number | null {
  let best: number | null = null;
  points.forEach((x) => { if (Math.abs(x - t) <= reach && (best === null || Math.abs(x - t) < Math.abs(best - t))) best = x; });
  return best;
}
export function snapPoints(p: Project, skip: string | null, extra: number[] = []): number[] {
  const starts = startsOf(p.clips);
  return Array.from(new Set([0, lengthOf(p), ...starts, ...[...p.layers, ...p.sounds].filter((x) => x.id !== skip).flatMap((x) => [x.at, r3(x.at + x.len)]), ...extra]));
}

/** Kliplerin sınırlarını vuruşlara oturtur: "Müziğe uydur". Video dosyasının yettiğinden uzun olmaz. */
export function fitToBeats(p: Project, beats: number[], bars: number[]): Project {
  if (!beats.length || p.clips.length < 1) return p;
  let edge = 0; let next = p; const end = lengthOf(p);
  p.clips.forEach((c, i) => {
    if (c.kind === 'imza') { edge += c.len; return; }
    const max = c.kind === 'video' ? (c.total - c.in) / c.speed : Infinity;
    const want = edge + c.len;
    const good = (list: number[], reach: number) => list.filter((b) => b > edge + 0.35 && b - edge <= max + 1e-3 && Math.abs(b - want) <= reach).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
    const to = i === p.clips.length - 1 && want >= end - 0.01 ? good(bars, 1) ?? good(beats, 0.6) : good(bars, 0.35) ?? good(beats, 0.6);
    const len = r3((to ?? want) - edge);
    next = resizeClip(next, c.id, len);
    edge = r3(edge + (next.clips.find((x) => x.id === c.id)?.len ?? len));
  });
  // Müzik videonun sonuna kadar uzar.
  const total = lengthOf(next);
  return { ...next, sounds: next.sounds.map((s) => (s.kind === 'muzik' && s.at + s.len < total && s.at + s.len >= end - 0.05 ? { ...s, len: r3(Math.min(s.total - s.in, total - s.at)) } : s)) };
}

/** Videonun sonuna kadar süren müzik, video uzayınca ya da kısalınca birlikte uzar, kısalır. */
export function followMusic(before: Project, after: Project): Project {
  const was = lengthOf(before); const now = lengthOf(after);
  if (was === now || !before.clips.length || !after.clips.length) return after;
  return { ...after, sounds: after.sounds.map((s) => {
    const old = before.sounds.find((x) => x.id === s.id);
    if (s.kind !== 'muzik' || !old || old.track !== s.track || old.len !== s.len || old.at !== s.at || old.at + old.len < was - 0.05 || s.at >= now - MIN_LEN) return s;
    return { ...s, len: r3(Math.max(MIN_LEN, Math.min(s.total - s.in, now - s.at))) };
  }) };
}

/** Projenin kullandığı cihaz dosyaları. */
export function mediaOf(p: Project): string[] {
  const all = [
    ...p.clips.map((c) => c.media), ...p.layers.map((l) => l.media), ...(p.cover?.layers ?? []).map((l) => l.media), p.cover?.media,
    ...p.sounds.map((s) => (s.track.startsWith('medya:') ? s.track.slice(6) : undefined)),
    ...Object.values(p.designs).flatMap((d) => [d.front, d.back]),
  ];
  return Array.from(new Set(all.filter((x): x is string => Boolean(x))));
}

/** Eski ya da bozuk kayıt açılmaz, listeyi de düşürmez. */
export const isProject = (raw: unknown): raw is Project => {
  const p = raw as Project | null;
  return Boolean(p && p.v === 1 && typeof p.id === 'string' && Array.isArray(p.clips) && Array.isArray(p.layers) && Array.isArray(p.sounds) && p.designs);
};
