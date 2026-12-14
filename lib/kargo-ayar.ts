import 'server-only';

import { unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';
import { DEFAULT_FREE_OVER } from './kargo';

// Panelden yönetilen ücretsiz kargo eşiği. `settings` koleksiyonu herkese kapalıdır.

const doc = () => adminDb.collection('settings').doc('kargo');

/** Güncel eşik (₺); sipariş hesabı bunu okur (önbelleksiz). 0: ücretsiz kargo kapalı. */
export async function readFreeOver(): Promise<number> {
  const value = (await doc().get()).data()?.freeOver;
  return typeof value === 'number' && value >= 0 ? value : DEFAULT_FREE_OVER;
}

const cached = unstable_cache(readFreeOver, ['kargo-esik'], { tags: ['kargo'], revalidate: 3600 });

/** Sayfalar için: okunamazsa koddaki varsayılan gösterilir. */
export const getFreeOver = (): Promise<number> => cached().catch(() => DEFAULT_FREE_OVER);

export async function writeFreeOver(freeOver: number): Promise<void> {
  await doc().set({ freeOver, updatedAt: Date.now() });
}
