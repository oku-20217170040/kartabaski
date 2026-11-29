// Yönetim panelinden eklenen hazır tasarım görselleri; tasarım ekranının şablonlarında görünür.
import 'server-only';

import { unstable_cache } from 'next/cache';
import { getDesigns } from './configurator-admin';

export const DESIGNS_TAG = 'designs';

export interface ReadyTemplate { id: string; name: string; image: string; category: string }

const read = unstable_cache(async (): Promise<ReadyTemplate[]> => {
  const all = await getDesigns();
  return all.flatMap((d) => (d.active && d.imagePublicId
    ? [{ id: d.id, name: String(d.name ?? ''), image: d.imagePublicId, category: d.category?.trim() || 'Diğer' }]
    : []));
}, ['hazir-tasarimlar'], { tags: [DESIGNS_TAG], revalidate: 600 });

/** Okunamazsa tasarım ekranı hazır tasarımlar olmadan açılır. */
export const readyTemplates = () => read().catch((e): ReadyTemplate[] => {
  console.error('[hazir-tasarimlar]', e);
  return [];
});
