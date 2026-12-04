import 'server-only';
// Paylaşılan tasarımlar: Firestore'da belge, fotoğraflar Cloudinary'nin kapalı deposunda.
import { randomBytes } from 'crypto';
import { adminDb } from './firebase-admin';
import { uploadPrivate } from './cloudinary-private';
import { looksLikeImage } from './image-sniff';
import { MAX_PHOTO_BYTES } from './siparis-types';
import { SHARE_COLLECTION, SHARE_FOLDER, SHARE_TOKEN_RE, ShareData, parseShare } from './paylasim-turleri';

export class ShareError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

interface Stored extends ShareData { photos: string[]; createdAt: number }

async function storePhoto(file: Blob): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) throw new ShareError('Fotoğraf 8 MB’dan büyük olamaz.', 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(bytes.subarray(0, 16))) throw new ShareError('Yalnızca fotoğraf paylaşılabilir.');
  const type = file.type.startsWith('image/') ? file.type : 'image/jpeg';
  return uploadPrivate(`data:${type};base64,${bytes.toString('base64')}`, SHARE_FOLDER);
}

/** Tasarımı ve fotoğraflarını (ön yüzünkiler önce) kaydeder, paylaşım kodunu döner. */
export async function createShare(input: unknown, files: Blob[]): Promise<string> {
  const data = parseShare(input);
  if (!data) throw new ShareError('Tasarım okunamadı.');
  if (files.length !== data.front.photoCount + data.back.photoCount) throw new ShareError('Fotoğraflar eksik gönderildi.');
  const photos: string[] = [];
  for (const file of files) photos.push(await storePhoto(file));
  const token = randomBytes(12).toString('hex');
  const doc: Stored = { ...data, photos, createdAt: Date.now() };
  await adminDb.collection(SHARE_COLLECTION).doc(token).set(JSON.parse(JSON.stringify(doc)));
  return token;
}

async function read(token: string): Promise<Stored | null> {
  if (!SHARE_TOKEN_RE.test(token)) return null;
  const snap = await adminDb.collection(SHARE_COLLECTION).doc(token).get();
  if (!snap.exists) return null;
  const raw = snap.data() as Record<string, unknown>;
  const data = parseShare(raw);
  const photos = Array.isArray(raw.photos) ? raw.photos.filter((p): p is string => typeof p === 'string') : [];
  if (!data || photos.length !== data.front.photoCount + data.back.photoCount) return null;
  return { ...data, photos, createdAt: Number(raw.createdAt) || 0 };
}

/** Herkese açık görünüm: fotoğraf kimlikleri dışarı verilmez. */
export async function getShare(token: string): Promise<ShareData | null> {
  const s = await read(token);
  if (!s) return null;
  const { photos: _photos, createdAt: _at, ...data } = s;
  return data;
}

/** n. fotoğrafın kapalı depodaki kimliği. */
export async function sharePhotoId(token: string, n: number): Promise<string | null> {
  const s = await read(token);
  return s && Number.isInteger(n) && n >= 0 && n < s.photos.length ? s.photos[n] : null;
}
