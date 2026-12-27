// Projenin ritmi ve ses efektlerinin listesi (saf).
import { Rhythm, beatAt, loopRhythm, sliceRhythm, steadyRhythm } from '../ritim';
import { Project, SoundItem, lengthOf } from './proje';

export const SOUND_EFFECTS = {
  vinn: { ad: 'Vın', sure: 0.6 }, pop: { ad: 'Pop', sure: 0.2 }, tin: { ad: 'Tın', sure: 1.2 }, tokus: { ad: 'Kupa tokuşması', sure: 1.3 }, vurus: { ad: 'Derin vuruş', sure: 1.2 }, yuksel: { ad: 'Yükseliş', sure: 1.8 },
  deklansor: { ad: 'Deklanşör', sure: 0.25 }, tik: { ad: 'Tık', sure: 0.08 }, pirilti: { ad: 'Pırıltı', sure: 1.1 }, kalp: { ad: 'Kalp atışı', sure: 0.9 }, trampet: { ad: 'Trampet', sure: 1.6 }, zil: { ad: 'Zil', sure: 1.4 },
  dusus: { ad: 'Düşüş', sure: 0.8 }, isin: { ad: 'Işın', sure: 0.4 }, alkis: { ad: 'Alkış', sure: 2.2 }, daktilo: { ad: 'Daktilo', sure: 1.2 }, dogru: { ad: 'Doğru cevap', sure: 0.6 }, hop: { ad: 'Hop', sure: 0.35 },
} as const;
export type SoundEffectId = keyof typeof SOUND_EFFECTS;
export const effectTrack = (id: SoundEffectId) => `efekt:${id}`;

/** Vuruşların geldiği müzik: en uzun çalan. */
export const mainMusic = (p: Pick<Project, 'sounds'>): SoundItem | null => p.sounds.filter((s) => s.kind === 'muzik').sort((a, b) => b.len - a.len)[0] ?? null;

export interface Pulse {
  /** Çizelgenin `from` anından başlayan `seconds` uzunluğundaki parçanın ritmi. */
  slice(from: number, seconds: number): Rhythm;
  /** O andaki vuruşun gücü (0…1). */
  at(t: number): number;
  beats: number[]; bars: number[];
  /** Ritim gerçekten müzikten mi geliyor? */
  real: boolean;
}
/** `rhythmOf` çözülmüş müziğin ritmini verir; müzik yoksa ya da daha inmediyse düz tempo kullanılır. */
export function pulseOf(p: Pick<Project, 'clips' | 'layers' | 'sounds'>, rhythmOf: (track: string) => Rhythm | null): Pulse {
  const total = lengthOf(p); const song = mainMusic(p); const r = song && rhythmOf(song.track);
  if (!song || !r) {
    const flat = steadyRhythm(Math.max(1, total));
    return { slice: (_, seconds) => steadyRhythm(Math.max(0.2, seconds)), at: (t) => beatAt(flat, t).pulse, beats: [], bars: [], real: false };
  }
  const end = Math.min(total, song.at + song.len);
  const whole = sliceRhythm(loopRhythm(r, song.in + song.len), song.in, Math.max(0.2, end - song.at));
  const move = (list: number[]) => list.map((b) => Math.round((b + song.at) * 1000) / 1000).filter((b) => b < end);
  return {
    slice(from, seconds) {
      const at = song.in + from - song.at;
      return from < song.at - 0.05 || from + seconds > end + 1 || at < 0 ? steadyRhythm(Math.max(0.2, seconds)) : sliceRhythm(loopRhythm(r, at + seconds), at, Math.max(0.2, seconds));
    },
    at: (t) => (t < song.at || t >= end ? 0 : beatAt(whole, t - song.at).pulse),
    beats: move(whole.beats), bars: move(whole.bars), real: true,
  };
}
