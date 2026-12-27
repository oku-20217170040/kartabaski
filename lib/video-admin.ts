import 'server-only';

import { listHavuzByOrder, removeHavuz } from './paylasim/depo';
import crypto from 'crypto';
import { adminDb } from './firebase-admin';
import { sanitizeBroadcastVideo } from './social-video-utils';
import type { VideoUploadTicket } from './social-video';
import { ORDER_TOKEN_RE } from './siparis-types';
import {
  MAX_OWN_TEMPLATES, MAX_OWN_TRACKS, MUSIC_FOLDER, MUSIC_FORMATS, MUSIC_ID_RE, OwnTemplateSchema, OwnTrackSchema, SavedVideo, VIDEO_TOKEN_RE,
  VideoLibrary, parseLibrary,
  MAX_CAPTION,
} from './video/kayitli';

const libraryDoc = () => adminDb.collection('settings').doc('video');
const videos = () => adminDb.collection('videolar');
const LIST = 40;

export const readLibrary = async (): Promise<VideoLibrary> => parseLibrary((await libraryDoc().get()).data());

/** İki yönetici aynı anda kaydederse biri diğerini ezmesin diye işlem içinde. */
async function change(edit: (now: VideoLibrary) => VideoLibrary): Promise<VideoLibrary> {
  return adminDb.runTransaction(async (tx) => {
    const next = edit(parseLibrary((await tx.get(libraryDoc())).data()));
    tx.set(libraryDoc(), JSON.parse(JSON.stringify({ ...next, updatedAt: Date.now() })));
    return next;
  });
}

const newId = () => crypto.randomBytes(8).toString('hex');

export async function addTrack(raw: { ad: string; publicId: string; sure: number }): Promise<{ id: string; library: VideoLibrary }> {
  const track = OwnTrackSchema.parse({ ...raw, id: `k-${newId()}` });
  const library = await change((now) => {
    if (now.muzikler.length >= MAX_OWN_TRACKS) throw new Error(`En fazla ${MAX_OWN_TRACKS} müzik saklanır. Önce kullanmadığınızı silin.`);
    return { ...now, muzikler: [track, ...now.muzikler] };
  });
  return { id: track.id, library };
}

export async function removeTrack(id: string): Promise<VideoLibrary> {
  let publicId = '';
  const library = await change((now) => {
    publicId = now.muzikler.find((t) => t.id === id)?.publicId ?? '';
    return { ...now, muzikler: now.muzikler.filter((t) => t.id !== id) };
  });
  if (publicId) await destroyVideo(publicId);
  return library;
}

export function addTemplate(raw: { label: string; plan: unknown }): Promise<VideoLibrary> {
  const template = OwnTemplateSchema.parse({ ...raw, id: `y-${newId()}` });
  return change((now) => {
    if (now.sablonlar.length >= MAX_OWN_TEMPLATES) throw new Error(`En fazla ${MAX_OWN_TEMPLATES} şablon saklanır. Önce kullanmadığınızı silin.`);
    return { ...now, sablonlar: [template, ...now.sablonlar] };
  });
}

export const removeTemplate = (id: string): Promise<VideoLibrary> => change((now) => ({ ...now, sablonlar: now.sablonlar.filter((t) => t.id !== id) }));

function cloudinary() {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new Error('Cloudinary bilgileri eksik.');
  const sign = (params: Record<string, string>) =>
    crypto.createHash('sha256').update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret).digest('hex');
  return { cloud, key, sign };
}

/** Sesin tarayıcıdan doğrudan yüklenmesi için imzalı bilet; yalnız müzik klasörüne ve ses biçimlerine yazar. */
export function musicTicket(now = Date.now()): VideoUploadTicket {
  const { cloud, key, sign } = cloudinary();
  const params = { allowed_formats: MUSIC_FORMATS, folder: MUSIC_FOLDER, timestamp: String(Math.round(now / 1000)) };
  return { url: `https://api.cloudinary.com/v1_1/${cloud}/video/upload`, fields: { ...params, api_key: key, signature: sign(params) } };
}

/** Dosya gerçekten gittiyse (ya da zaten yoksa) true. */
export async function destroyVideo(publicId: string): Promise<boolean> {
  if (!MUSIC_ID_RE.test(publicId) && !/^karta-baski\/video\/[A-Za-z0-9_-]{1,160}$/.test(publicId)) return true;
  const { cloud, key, sign } = cloudinary();
  const params = { invalidate: 'true', public_id: publicId, timestamp: String(Math.round(Date.now() / 1000)) };
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/video/destroy`, {
    method: 'POST', body: new URLSearchParams({ ...params, api_key: key, signature: sign(params) }), signal: AbortSignal.timeout(20_000),
  }).catch(() => null);
  const result = res?.ok ? ((await res.json().catch(() => null)) as { result?: string } | null)?.result : undefined;
  if (result === 'ok' || result === 'not found') return true;
  console.warn('[video] Cloudinary dosyası silinemedi', publicId);
  return false;
}

function parseVideo(token: string, raw: FirebaseFirestore.DocumentData | undefined): SavedVideo | null {
  const video = sanitizeBroadcastVideo(raw?.video);
  if (!raw || !video) return null;
  return { token, title: String(raw.title ?? '').slice(0, 80), video, ...(raw.webm ? { webm: true } : {}), ...(raw.order ? { order: String(raw.order) } : {}), ...(raw.caption ? { caption: String(raw.caption).slice(0, MAX_CAPTION) } : {}), createdAt: Number(raw.createdAt) || 0 };
}

export async function siparisDurmali(token: string): Promise<void> {
  const order = ORDER_TOKEN_RE.test(token) ? await adminDb.collection('siparis_talepleri').doc(token).get() : null;
  if (!order?.exists || order.data()?.photosDeletedAt) throw new Error('Bu siparişin saklama süresi doldu, videosu kaydedilmez. Videoyu indirip gönderebilirsiniz.');
}

export async function saveVideo(input: { title: string; video: unknown; webm?: boolean; order?: string; caption?: string }): Promise<SavedVideo> {
  const caption = typeof input.caption === 'string' ? input.caption.trim().slice(0, MAX_CAPTION) : '';
  const video = sanitizeBroadcastVideo(input.video);
  if (!video) throw new Error('Video bilgisi geçersiz.');
  // Fotoğrafları silinen siparişin videosunu bir daha kimse silmez; bu yüzden kaydedilmez.
  if (input.order && ORDER_TOKEN_RE.test(input.order)) await siparisDurmali(input.order);
  const token = crypto.randomBytes(16).toString('base64url');
  const doc = { title: String(input.title ?? '').trim().slice(0, 80), video, ...(input.webm ? { webm: true } : {}), ...(input.order && ORDER_TOKEN_RE.test(input.order) ? { order: input.order } : {}), ...(caption ? { caption } : {}), createdAt: Date.now() };
  await videos().doc(token).set(doc);
  return { token, ...doc };
}

export async function getVideo(token: string): Promise<SavedVideo | null> {
  if (!VIDEO_TOKEN_RE.test(token)) return null;
  return parseVideo(token, (await videos().doc(token).get()).data());
}

export async function listVideos(): Promise<SavedVideo[]> {
  const snap = await videos().orderBy('createdAt', 'desc').limit(LIST).get();
  return snap.docs.flatMap((d) => parseVideo(d.id, d.data()) ?? []);
}

export async function deleteVideo(token: string): Promise<void> {
  const found = await getVideo(token);
  if (!found) return;
  // Önce dosya: silinemezse kayıt listede kalır ki yeniden denenebilsin.
  if (!await destroyVideo(found.video.publicId)) throw new Error('Video dosyası silinemedi. Biraz sonra yeniden deneyin.');
  await videos().doc(token).delete();
}

/** Siparişin fotoğrafları silinirken aynı tasarımı gösteren videoları da siler. */
export async function deleteOrderVideos(order: string): Promise<void> {
  const snap = await videos().where('order', '==', order).get();
  for (const d of snap.docs) await deleteVideo(d.id);
  // Paylaşım havuzuna eklenmiş kopyalar da gider. Dosya silinemezse kayıt kalır ki yeniden denensin.
  for (const h of await listHavuzByOrder(order)) {
    if (!await destroyVideo(h.video.publicId)) throw new Error('Havuzdaki video dosyası silinemedi. Biraz sonra yeniden deneyin.');
    await removeHavuz(h.id);
  }
}
