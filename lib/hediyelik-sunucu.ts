import 'server-only';

import { unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';
import { getAdminSession } from './require-admin';
import { sanitizePublicIds } from './cloudinary-ids';
import { GiftInputSchema, type Gift, type GiftInput } from './hediyelik';

// Yalnız Admin SDK: Firestore kuralları bu koleksiyonu istemciye açmaz.
const col = () => adminDb.collection('hediyelikler');
const settings = () => adminDb.collection('settings').doc('hediyelik');

const parse = (id: string, data: FirebaseFirestore.DocumentData | undefined): Gift | null => {
  const r = GiftInputSchema.safeParse(data);
  return r.success ? { ...r.data, id, createdAt: Number(data?.createdAt) || 0 } : null;
};

/** Bölüm müşteriye açık mı? Belge yoksa kapalı. */
export async function readGiftsOpen(): Promise<boolean> {
  return (await settings().get()).data()?.open === true;
}

const cachedOpen = unstable_cache(readGiftsOpen, ['hediyelik-acik'], { tags: ['hediyelik'], revalidate: 3600 });

/** Menü ve site haritası için: okunamazsa kapalı sayılır. */
export const getGiftsOpen = (): Promise<boolean> => cachedOpen().catch(() => false);

export async function writeGiftsOpen(open: boolean): Promise<void> {
  await settings().set({ open, updatedAt: Date.now() });
}

/** Kapalıyken bölümü yalnız yönetici görür (deneme için). */
export async function giftsVisible(): Promise<boolean> {
  if (await readGiftsOpen().catch(() => false)) return true;
  return Boolean(await getAdminSession());
}

export async function listGifts(): Promise<Gift[]> {
  const snap = await col().get();
  return snap.docs
    .map((d) => parse(d.id, d.data()))
    .filter((g): g is Gift => g !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function readGifts(ids: string[]): Promise<Gift[]> {
  const safe = Array.from(new Set(ids)).filter((id) => /^[A-Za-z0-9]{1,40}$/.test(id));
  if (!safe.length) return [];
  const snaps = await adminDb.getAll(...safe.map((id) => col().doc(id)));
  return snaps.flatMap((s) => (s.exists ? parse(s.id, s.data()) ?? [] : []));
}

export const listGiftsCached = unstable_cache(listGifts, ['hediyelik-liste'], { tags: ['hediyelik'], revalidate: 3600 });

/** `id` yoksa yeni ürün açar. */
export async function saveGift(input: GiftInput, id?: string): Promise<string> {
  const data = { ...input, images: sanitizePublicIds(input.images, 8), updatedAt: Date.now() };
  if (id) {
    await col().doc(id).update(data);
    return id;
  }
  return (await col().add({ ...data, createdAt: Date.now() })).id;
}

export async function deleteGift(id: string): Promise<void> {
  await col().doc(id).delete();
}
