// Hazır müzikler: hepsi CC0 (kamu malı) ya da kendi üretimimiz; kaynakları `muzikler.json` içinde, dosyaları `public/muzik` altında
// (`tools/muzik-hazirla.mjs`, `tools/tabiat-sesi.mjs` ve `tools/manevi-ses.mjs` üretir).
import list from './muzikler.json';

export const MUSIC_MOODS = { enerjik: 'Enerjik', neseli: 'Neşeli', retro: 'Retro', sakin: 'Sakin', duygusal: 'Duygusal', manevi: 'Manevi', tabiat: 'Tabiat ve bendir' } as const;
export type MusicMood = keyof typeof MUSIC_MOODS;

export interface Track {
  id: string;
  ad: string;
  tur: MusicMood | 'kendi';
  bpm?: number;
  /** Saniye. */
  sure: number;
  url: string;
}

export const TRACKS: Track[] = list.map((t) => ({ id: t.id, ad: t.ad, tur: t.tur as MusicMood, bpm: t.bpm, sure: t.sure, url: `/muzik/${t.id}.m4a` }));
export const CREDITS = list;

/** Sosyal medyada çok kullanılan ilahiler. Kayıtlar telifli olduğu için sitede durmaz; paylaşırken uygulamanın kendi müzik listesinden eklenir. */
export const SEVILEN_ILAHILER: { ad: string; kim: string }[] = [
  { ad: 'Kabede Hacılar', kim: 'Abdurrahman Önül' }, { ad: 'Ey Sevgili', kim: 'Fadıl Aydın' }, { ad: 'Aşk Çek Gönlüm', kim: 'Fadıl Aydın' }, { ad: 'Kardan Aydınlık', kim: 'Teymullah' },
  { ad: 'Sultanım', kim: 'Hasan Bayar' }, { ad: 'Nazar Eyle', kim: 'Hasan Bayar' }, { ad: 'Adı Güzel Kendi Güzel Muhammed', kim: 'Hasan Bayar' }, { ad: 'Seher Vakti Çıktık Yola', kim: 'ilahi' },
];
