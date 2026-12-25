// Hazır müzikler: hepsi CC0 (kamu malı) ya da kendi üretimimiz; kaynakları `muzikler.json` içinde, dosyaları `public/muzik` altında
// (`tools/muzik-hazirla.mjs`, `tools/tabiat-sesi.mjs` ve `tools/manevi-ses.mjs` üretir).
import list from './muzikler.json';

export const MUSIC_MOODS = { enerjik: 'Enerjik', neseli: 'Neşeli', retro: 'Retro', sakin: 'Sakin', duygusal: 'Duygusal', manevi: 'Manevi', tabiat: 'Tabiat ve bendir' } as const;
export type MusicMood = keyof typeof MUSIC_MOODS;

export interface Track {
  id: string;
  ad: string;
  tur: MusicMood | 'kendi' | 'ilahi';
  bpm?: number;
  /** Saniye. */
  sure: number;
  url: string;
}

export const TRACKS: Track[] = list.map((t) => ({ id: t.id, ad: t.ad, tur: t.tur as MusicMood, bpm: t.bpm, sure: t.sure, url: `/muzik/${t.id}.m4a` }));
export const CREDITS = list;
