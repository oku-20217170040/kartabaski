// Otomatik kurmanın sayfaya bağlı yarısı: müziğin vuruşları, ürün fotoğrafları ve her basışta başka bir seçim.
import { cloudinaryUrl } from '@/lib/format';
import { MUG_MODELS, swatchColor } from '@/lib/mug3d';
import { bestStart, loopRhythm, sliceRhythm } from '@/lib/video/ritim';
import { AUTO_STYLES, AutoInput, AutoMedia, AutoStyle, Memory, autoProject, fresh } from '@/lib/video/kurgu/oto-kurgu';
import { MusicTag, Song, isCalmSong } from '@/lib/video/kurgu/muzik';
import type { Design, Project } from '@/lib/video/kurgu/proje';
import type { Ratio } from '@/lib/video/model';
import type { VideoMug } from '@/lib/actions-video';
import { putMedia } from './depo';
import type { Sounds } from './karisim';

const KEY = 'karta-kurgu-hafiza';
export function readMemory(): Memory { try { const m = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } }
export function keepMemory(m: Memory) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* yer yoksa hafıza tutulmaz */ } }

const REAL = (Object.keys(AUTO_STYLES) as AutoStyle[]).filter((s) => s !== 'karisik');
const FIT: Record<AutoStyle, MusicTag[]> = { karisik: [], hareketli: ['enerjik', 'retro'], sinema: ['enerjik', 'duygusal'], eglenceli: ['neseli', 'retro'], vitrin: ['enerjik', 'neseli', 'sakin'], duygusal: ['duygusal', 'sakin'], sakin: ['sakin'] };

const fetched = new Map<string, Promise<AutoMedia>>();
/** Sitedeki ürün fotoğrafı cihaza alınır; ikinci kez istenince yeniden inmez. */
export function sitePhoto(image: string, name: string): Promise<AutoMedia> {
  let job = fetched.get(image);
  if (!job) {
    job = (async () => {
      const res = await fetch(cloudinaryUrl(image, 'f_jpg,q_90,w_1800,c_limit'));
      if (!res.ok) throw new Error('Ürün fotoğrafı inmedi. Bağlantınızı kontrol edin.');
      const blob = await res.blob();
      return { id: await putMedia(new File([blob], `${name}.jpg`, { type: blob.type || 'image/jpeg' })), kind: 'foto' as const, name, total: 3, whole: true };
    })();
    fetched.set(image, job); job.catch(() => fetched.delete(image));
  }
  return job;
}

export interface AutoWish { mug: VideoMug | null; /** Boşsa kupanın bütün renkleri. */ colors: string[]; media: AutoMedia[]; photos: boolean; design: { id: string; value: Design } | null; song: Song | null; style: AutoStyle; seconds: number; ratio: Ratio }

export async function autoInput(w: AutoWish, songs: Song[], sounds: Sounds, memory: Memory): Promise<AutoInput> {
  const style = w.style === 'karisik' ? fresh('tarz', REAL, memory, Math.random) : w.style;
  const free = songs.filter((s) => !s.telif && s.tags.some((t) => FIT[style].includes(t)));
  const song = w.song ?? (free.length ? free.find((s) => s.id === fresh('muzik', free.map((f) => f.id), memory, Math.random)) ?? null : null);
  let music: AutoInput['music'] = null;
  if (song) {
    try {
      const { rhythm, buffer } = await sounds.song(song.id);
      const start = Math.min(song.start ?? bestStart(rhythm, w.seconds), Math.max(0, buffer.duration - Math.min(w.seconds, buffer.duration)));
      const r = sliceRhythm(loopRhythm(rhythm, start + w.seconds), start, w.seconds);
      music = { id: song.id, name: song.ad, total: buffer.duration, start, beats: r.beats, bars: r.bars, calm: isCalmSong(song) };
    } catch (e) { if (w.song) throw e; }
  }
  const site = w.photos && w.mug?.images?.length && photosFit(w.mug, w.colors) ? (await Promise.all([...w.mug.images].sort(() => Math.random() - 0.5).slice(0, 4).map((i) => sitePhoto(i, w.mug!.title).catch(() => null)))).filter((x): x is AutoMedia => Boolean(x)) : [];
  const colors = w.colors.length ? w.colors : w.mug?.colors ?? [];
  return {
    media: [...w.media, ...site], design: w.design, music, style, seconds: w.seconds, ratio: w.ratio, name: w.mug?.title ?? 'Oto video',
    mug: w.mug ? { slug: w.mug.slug, title: w.mug.title, colors: colors.length ? colors : [''], hex: colors.length === 1 ? swatchColor(MUG_MODELS[w.mug.model], colors[0]) : undefined } : null,
  };
}
/** Site fotoğrafları karışık renklidir: çok renkli kupanın tek renk videosuna başka renk karışmasın. */
export const photosFit = (mug: { colors: string[] }, picked: string[]) => mug.colors.length < 2 || picked.length !== 1;
export async function makeAuto(w: AutoWish, songs: Song[], sounds: Sounds): Promise<Project> {
  const memory = readMemory(); const input = await autoInput(w, songs, sounds, memory);
  if (!input.mug && !input.media.length) throw new Error('Bir kupa seçin ya da görsel ekleyin.');
  const p = autoProject(input, memory); keepMemory(memory);
  return p;
}
/** Her renge ayrı video: müzik ortak, sahneler, geçişler ve zeminler her birinde başka. */
export async function makeBulk(w: AutoWish, songs: Song[], sounds: Sounds): Promise<Project[]> {
  const out: Project[] = [];
  for (const color of w.colors.length ? w.colors : w.mug?.colors ?? []) { const p = await makeAuto({ ...w, colors: [color] }, songs, sounds); out.push({ ...p, name: `${w.mug!.title}, ${color}` }); }
  return out;
}
