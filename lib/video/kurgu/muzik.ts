// Kurgu masasının müzik kitaplığı: hazır müzikler, yöneticinin yükledikleri ve `data/ilahi-ses` klasöründeki şarkılar tek listede (saf, testli).
import { HIKAYELER, SARKILAR } from '../hikayeler';
import { ILAHILER, ilahiAudioUrl, ilahiTrackId } from '../ilahiler';
import { TRACKS, Track } from '../muzikler';
import { Memory, fresh } from './oto-kurgu';
import { OwnTrack, trackUrl } from '../kayitli';

export const MUSIC_TAGS = {
  enerjik: 'Enerjik', neseli: 'Neşeli', eglenceli: 'Eğlenceli', sakin: 'Sakin', duygusal: 'Duygusal', umutlu: 'Umutlu', retro: 'Retro', manevi: 'Manevi', tabiat: 'Tabiat', sarki: 'Şarkılar', ilahi: 'İlahiler', benim: 'Yüklediklerim',
} as const;
export type MusicTag = keyof typeof MUSIC_TAGS;

export interface Song { id: string; ad: string; kim: string; url: string; sure: number; bpm?: number; /** En iyi başlangıç saniyesi biliniyorsa. */ start?: number; tags: MusicTag[]; /** Tanınmış şarkı: kaydın hakları sahibinindir. */ telif?: boolean }
/** Klasördeki dosya; yeni eklenenler listede kendiliğinden görünür. */
export interface FolderSong { id: string; sure: number }
export const FOLDER_ID_RE = /^[a-z0-9][a-z0-9-]{0,60}$/;

const FEEL: Record<string, MusicTag[]> = { huzun: ['duygusal'], umut: ['umutlu'], sevinc: ['neseli'], tebessum: ['eglenceli'], huzur: ['sakin'] };
/** Şarkının ruh hâli, onu kullanan hikâyelerin duygusundan okunur. */
const feelings = new Map<string, Set<MusicTag>>();
HIKAYELER.forEach((h) => { const set = feelings.get(h.sarki) ?? new Set<MusicTag>(); FEEL[h.duygu]?.forEach((t) => set.add(t)); feelings.set(h.sarki, set); });

const titled = (id: string) => id.split('-').map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1)).join(' ');

export function folderSong({ id, sure }: FolderSong): Song {
  const hymn = ILAHILER.find((s) => s.id === id); const known = SARKILAR[id];
  const tags = new Set<MusicTag>(feelings.get(id));
  tags.add(hymn ? 'ilahi' : 'sarki');
  if (hymn) tags.add(hymn.hava === 'sakin' ? 'sakin' : 'enerjik');
  return { id: ilahiTrackId(id), ad: hymn?.ad ?? known?.ad ?? titled(id), kim: hymn?.kim ?? known?.kim ?? '', url: ilahiAudioUrl(id), sure: hymn?.sure ?? sure, bpm: hymn?.bpm, start: hymn?.nakarat, tags: Array.from(tags), telif: true };
}

export function songList(own: OwnTrack[], folder: FolderSong[]): Song[] {
  return [
    ...own.map((t): Song => ({ id: t.id, ad: t.ad, kim: '', url: trackUrl(t.publicId), sure: t.sure, tags: ['benim'] })),
    ...TRACKS.map((t): Song => ({ id: t.id, ad: t.ad, kim: '', url: t.url, sure: t.sure, bpm: t.bpm, tags: [t.tur as MusicTag] })),
    ...folder.map(folderSong),
  ];
}
export const trackOf = (s: Song): Track => ({ id: s.id, ad: s.ad, tur: s.telif ? 'ilahi' : 'kendi', bpm: s.bpm, sure: s.sure, url: s.url });
/** İlahi, dua ve manevi ezgi: otomatik kurguda dans, sarsıntı ve parlama olmaz. */
export const isCalmSong = (s: Pick<Song, 'tags'>) => s.tags.includes('ilahi') || s.tags.includes('manevi');

const PLAIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
const plain = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, (c) => PLAIN[c]).replace(/[’']/g, '');
/** Ad, sanatçı ve ruh hâlinde arar. */
export function findSongs(list: Song[], query: string, tag: MusicTag | null): Song[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return list.filter((s) => {
    if (tag && !s.tags.includes(tag)) return false;
    if (!words.length) return true;
    const all = plain(`${s.ad} ${s.kim} ${s.tags.map((t) => MUSIC_TAGS[t] ?? '').join(' ')}`);
    return words.every((w) => all.includes(w));
  });
}

/** Otomatik kurmanın müzik sırası: tarza uyan telifsiz müzikler, en az kullanılan başta. İlk sıradaki sayılır. */
export function songOrder(list: Song[], tags: MusicTag[], memory: Memory, random: () => number): Song[] {
  const free = list.filter((s) => !s.telif && s.tags.some((t) => tags.includes(t)));
  if (!free.length) return [];
  const id = fresh('muzik', free.map((s) => s.id), memory, random);
  return [...free.filter((s) => s.id === id), ...free.filter((s) => s.id !== id)];
}
