// Paylaşılan tasarım: istemci ile sunucunun ortak kuralları (saf, sunucuya özel değil).
import type { ReadyDesign } from './cart-types';
import type { Layer } from './tasarim/model';
import type { Slot } from './tasarim/sablonlar';
import { parseSide } from './tasarim/taslak';

export const SHARE_TOKEN_RE = /^[a-f0-9]{24}$/;
export const SHARE_COLLECTION = 'tasarim_paylasimlari';
export const SHARE_FOLDER = 'karta-baski/paylasim';
/** İki yüzün toplamı; siparişteki sınırla aynı. */
export const MAX_SHARE_PHOTOS = 8;

/** Bir yüz: fotoğraflar sırayla gönderilir, burada yalnız sayıları durur. */
export interface ShareSide { layers: Layer[]; photoCount: number; ready?: ReadyDesign; slots?: Slot[] }

export interface ShareData {
  slug: string;
  color: string;
  twoSided: boolean;
  front: ShareSide;
  back: ShareSide;
}

function side(x: unknown): ShareSide {
  const d = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  // parseSide fotoğraf kimliklerini bekler; burada yalnız sayı gelir.
  const parsed = parseSide({ ...d, photos: [] });
  const count = typeof d.photoCount === 'number' && Number.isInteger(d.photoCount) ? d.photoCount : 0;
  return {
    layers: parsed.layers,
    photoCount: Math.max(0, Math.min(MAX_SHARE_PHOTOS, count)),
    ...(parsed.ready ? { ready: parsed.ready } : {}),
    ...(parsed.slots?.length ? { slots: parsed.slots } : {}),
  };
}

/** Gelen paylaşım verisini denetler; bozuksa null. */
export function parseShare(x: unknown): ShareData | null {
  if (!x || typeof x !== 'object') return null;
  const d = x as Record<string, unknown>;
  if (typeof d.slug !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(d.slug)) return null;
  const front = side(d.front);
  const twoSided = d.twoSided === true;
  const back = twoSided ? side(d.back) : { layers: [], photoCount: 0 };
  if (front.photoCount + back.photoCount > MAX_SHARE_PHOTOS) return null;
  if (!front.layers.length && !front.ready && !back.layers.length && !back.ready) return null;
  return {
    slug: d.slug,
    color: typeof d.color === 'string' ? d.color.slice(0, 60) : '',
    twoSided,
    front,
    back,
  };
}
