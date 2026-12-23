import 'server-only';

import { unstable_cache } from 'next/cache';
import { cookies } from 'next/headers';
import { TRIAL_COOKIE } from './hediyelik-deneme';
import { adminDb } from './firebase-admin';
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
  await settings().set({ open, updatedAt: Date.now() }, { merge: true });
}

const cachedKey = unstable_cache(
  async (): Promise<string> => String((await settings().get()).data()?.anahtar ?? ''),
  ['hediyelik-anahtar'], { tags: ['hediyelik'], revalidate: 3600 },
);

export async function isTrialKey(value: string | undefined): Promise<boolean> {
  if (!value || value.length < 20) return false;
  return (await cachedKey().catch(() => '')) === value;
}

/** Bu tarayıcı gizli bağlantıyı açtı mı? İstek dışında (bot, zamanlayıcı) her zaman hayır. */
export async function isTrial(): Promise<boolean> {
  let value: string | undefined;
  try { value = cookies().get(TRIAL_COOKIE)?.value; } catch { return false; }
  return isTrialKey(value);
}

/** Kapalıyken bölümü yalnız gizli bağlantıyla gelen görür. */
export async function giftsVisible(): Promise<boolean> {
  if (await readGiftsOpen().catch(() => false)) return true;
  return isTrial();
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

/** Listeden tek dokunuşla satışa alma ya da çekme; diğer alanlara dokunmaz. */
export async function setGiftActive(id: string, active: boolean): Promise<void> {
  await col().doc(id).update({ active, updatedAt: Date.now() });
}
