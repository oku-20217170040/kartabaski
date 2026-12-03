import 'server-only';

import { adminDb } from './firebase-admin';
import { deleteCloudinaryImages } from './products-admin';
import { ConfiguratorDesign } from '@/types';

const DESIGNS_COL = 'configurator_designs';

/** Firestore tanımsız alan kabul etmez: boş bırakılan alanlar yazılmaz. */
const clean = <T extends object>(data: T): T => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as T;

// ── Tasarım CRUD ──────────────────────────────────────────────────────────────

export async function getDesigns(): Promise<ConfiguratorDesign[]> {
  const snap = await adminDb.collection(DESIGNS_COL).orderBy('order').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ConfiguratorDesign));
}

export async function createDesign(data: Omit<ConfiguratorDesign, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await adminDb.collection(DESIGNS_COL).add({
    ...clean(data),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return ref.id;
}

export async function updateDesign(id: string, data: Partial<ConfiguratorDesign>): Promise<void> {
  await adminDb.collection(DESIGNS_COL).doc(id).update({ ...clean(data), updatedAt: Date.now() });
}

export async function deleteDesign(id: string): Promise<void> {
  const ref = adminDb.collection(DESIGNS_COL).doc(id);
  const data = (await ref.get()).data() as Partial<ConfiguratorDesign> | undefined;
  await ref.delete();
  await deleteCloudinaryImages(data?.imagePublicId ? [data.imagePublicId] : []);
}
