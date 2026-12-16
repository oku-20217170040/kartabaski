import 'server-only';

import { unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';

// Sepetteki "hediye paketi" seçeneği. Paket malzemesi hazır olmadan söz verilmesin: panelden açılana kadar kapalı.

const doc = () => adminDb.collection('settings').doc('paket');

/** Sipariş kaydı bunu okur (önbelleksiz). */
export async function readGiftWrap(): Promise<boolean> {
  return (await doc().get()).data()?.paket === true;
}

const cached = unstable_cache(readGiftWrap, ['hediye-paketi'], { tags: ['paket'], revalidate: 3600 });

/** Sepet sayfası için: okunamazsa seçenek gösterilmez. */
export const getGiftWrap = (): Promise<boolean> => cached().catch(() => false);

export async function writeGiftWrap(paket: boolean): Promise<void> {
  await doc().set({ paket, updatedAt: Date.now() });
}
