// Panelde saklanan videolar, müzikler ve şablonlar (istemci ve sunucu ortak).
import { z } from 'zod';
import { CLOUD_NAME } from '../format';
import type { BroadcastVideo } from '../social-broadcast-types';
import { VIDEO_MAIN, videoUrl } from '../social-video-utils';
import { SITE_URL } from '../site';
import { Plan, PlanSchema } from './model';

export const MUSIC_FOLDER = 'karta-baski/muzik';
export const MUSIC_FORMATS = 'mp3,m4a,wav,ogg,aac,flac';
export const MAX_OWN_TRACKS = 40;
export const MAX_OWN_TEMPLATES = 40;
/** Cihazdan seçilen, sunucuya gitmeyen ses. */
export const LOCAL_TRACK = 'dosya';
/** Her eklenen dosyanın kimliği ayrıdır (dosya-1, dosya-2): geri alınca önceki ses de döner. */
export const isLocalTrack = (id: string | null) => Boolean(id?.startsWith(`${LOCAL_TRACK}-`));

export interface OwnTrack { id: string; ad: string; publicId: string; sure: number }
export interface OwnTemplate { id: string; label: string; plan: Plan }
export interface VideoLibrary { muzikler: OwnTrack[]; sablonlar: OwnTemplate[] }

export interface SavedVideo {
  token: string;
  title: string;
  video: BroadcastVideo;
  /** Tarayıcı WebM ürettiyse dönüştürülmüş sürüm oynatılır. */
  webm?: boolean;
  /** Müşterinin siparişinden yapıldıysa siparişin anahtarı (yalnız panel görür). */
  order?: string;
  /** Hızlı Paylaşım'a hazır giden gönderi metni. */
  caption?: string;
  createdAt: number;
}
export const MAX_CAPTION = 1500;

export const VIDEO_TOKEN_RE = /^[A-Za-z0-9_-]{16,40}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,60}$/;
export const MUSIC_ID_RE = /^karta-baski\/muzik\/[A-Za-z0-9_-]{1,160}$/;

export const OwnTrackSchema = z.object({ id: z.string().regex(ID_RE), ad: z.string().trim().min(1).max(60), publicId: z.string().regex(MUSIC_ID_RE), sure: z.number().min(1).max(3600) });
export const OwnTemplateSchema = z.object({ id: z.string().regex(ID_RE), label: z.string().trim().min(1).max(40), plan: PlanSchema });

/** Bozuk kayıt listeyi düşürmez, yalnız kendisi atlanır. */
export function parseLibrary(raw: unknown): VideoLibrary {
  const data = (raw ?? {}) as { muzikler?: unknown; sablonlar?: unknown };
  const list = <T,>(v: unknown, schema: z.ZodType<T>): T[] => (Array.isArray(v) ? v : []).flatMap((x) => {
    const r = schema.safeParse(x);
    if (!r.success) console.warn('[video] geçersiz kayıt atlandı');
    return r.success ? [r.data] : [];
  });
  return { muzikler: list(data.muzikler, OwnTrackSchema as z.ZodType<OwnTrack>), sablonlar: list(data.sablonlar, OwnTemplateSchema as z.ZodType<OwnTemplate>) };
}

export const trackUrl = (publicId: string) => `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/br_128k/${publicId}.mp3`;
/** Üretilen dosya zaten H.264 MP4'tür; yeniden dönüştürmeden verilir. */
export const savedVideoUrl = (v: Pick<SavedVideo, 'video' | 'webm'>) =>
  (v.webm ? videoUrl(v.video.publicId, VIDEO_MAIN) : `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/${v.video.publicId}.mp4`);
export const videoPageUrl = (token: string) => `${SITE_URL}/video/${token}`;
export const videoFileName = (title: string) => {
  const slug = title.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]!).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `kartabaski-${slug || 'kupa'}-video`;
};
