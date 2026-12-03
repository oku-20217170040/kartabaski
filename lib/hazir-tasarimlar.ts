// Yönetim panelinden eklenenler: hazır tasarım görselleri, tasarım ekranından kaydedilen şablonlar ve hazır
// fotoğraflar. Hepsi tasarım ekranında "Şablonlar → Hazır tasarımlar" altında görünür.
import 'server-only';

import { unstable_cache } from 'next/cache';
import { getDesigns } from './configurator-admin';
import { LayersSchema } from './tasarim/model';
import type { DesignKind } from '@/types';
import type { ReadyTemplate } from './hazir-tasarim-turleri';

export type { ReadyTemplate } from './hazir-tasarim-turleri';

export const DESIGNS_TAG = 'designs';

const read = unstable_cache(async (): Promise<ReadyTemplate[]> => {
  const all = await getDesigns();
  return all.flatMap((d): ReadyTemplate[] => {
    if (!d.active) return [];
    const kind: DesignKind = d.kind ?? 'gorsel';
    const base = { id: d.id, name: String(d.name ?? ''), image: d.imagePublicId ?? '', category: d.category?.trim() || 'Diğer', kind };
    if (kind === 'sablon') {
      const layers = LayersSchema.safeParse(d.layers);
      if (!layers.success || !layers.data.length) {
        console.warn('[hazir-tasarimlar] geçersiz şablon', d.id);
        return [];
      }
      return [{ ...base, layers: layers.data }];
    }
    return base.image ? [base] : [];
  });
}, ['hazir-tasarimlar-2'], { tags: [DESIGNS_TAG], revalidate: 600 });

/** Okunamazsa tasarım ekranı hazır tasarımlar olmadan açılır. */
export const readyTemplates = () => read().catch((e): ReadyTemplate[] => {
  console.error('[hazir-tasarimlar]', e);
  return [];
});
