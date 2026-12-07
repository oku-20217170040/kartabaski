import 'server-only';

import { unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';
import { DEFAULT_TIERS, parseTiers, type DiscountTier } from './indirim';

// Panelden yönetilen standart basamaklar ve ürün maliyetleri. `settings` koleksiyonu herkese kapalıdır.

const standardDoc = () => adminDb.collection('settings').doc('indirim');
const costDoc = () => adminDb.collection('settings').doc('maliyet');

/** Güncel standart; sipariş hesabı bunu okur (önbelleksiz). */
export async function readStandardTiers(): Promise<DiscountTier[]> {
  const snap = await standardDoc().get();
  return parseTiers(snap.data()?.tiers) ?? DEFAULT_TIERS;
}

const cached = unstable_cache(readStandardTiers, ['indirim-standart'], { tags: ['indirim'], revalidate: 3600 });

/** Sayfalar için: okunamazsa koddaki varsayılan gösterilir. */
export const getStandardTiers = (): Promise<DiscountTier[]> => cached().catch(() => DEFAULT_TIERS);

export async function writeStandardTiers(tiers: DiscountTier[]): Promise<void> {
  await standardDoc().set({ tiers, updatedAt: Date.now() });
}

/** Ürün kimliği → adet maliyeti (₺). Yalnız yöneticiye gösterilir. */
export async function readCosts(): Promise<Record<string, number>> {
  const raw = (await costDoc().get()).data()?.costs as Record<string, unknown> | undefined;
  return Object.fromEntries(Object.entries(raw ?? {}).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0));
}

export async function writeCosts(costs: Record<string, number>): Promise<void> {
  await costDoc().set({ costs, updatedAt: Date.now() });
}
