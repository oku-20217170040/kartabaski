// Hazır tasarım türleri ve şablona çevirme: tasarım ekranı (istemci) ile sunucu ortak kullanır.
import type { DesignKind } from '@/types';
import { Layer, newLayerId } from './tasarim/model';
import type { Template } from './tasarim/sablon/araclar';

export interface ReadyTemplate {
  id: string;
  name: string;
  /** Görselin ya da fotoğrafın Cloudinary kimliği; şablonda zemindeki hazır görsel (yoksa boş). */
  image: string;
  category: string;
  kind: DesignKind;
  /** Yalnız `sablon`. */
  layers?: Layer[];
}

export const READY_GROUP = 'Hazır tasarımlar';

/** Yönetimden kaydedilen düzen, katalog şablonu gibi uygulanır; her çağrıda yeni katman kimlikleri. */
export const readyAsTemplate = (d: ReadyTemplate): Template => ({
  id: `hazir-${d.id}`,
  ad: d.name,
  grup: READY_GROUP,
  etiket: d.category,
  make: () => (d.layers ?? []).map((l) => ({ ...l, id: newLayerId() })),
});

/**
 * Tasarım ekranındaki bir yüzü şablon olarak saklanacak katmanlara çevirir: müşteri fotoğrafları boş
 * fotoğraf yerine döner (sıra 0'dan), hazır görsel katmanı yalnız görsel kaydediliyorsa kalır.
 */
export function layersForTemplate(layers: Layer[], keepReady: boolean): Layer[] {
  const order = new Map<number, number>();
  return layers.flatMap((l): Layer[] => {
    if (l.kind !== 'photo') return [l];
    if (l.n < 0) return keepReady ? [{ ...l, cut: undefined }] : [];
    if (!order.has(l.n)) order.set(l.n, order.size);
    return [{ ...l, n: order.get(l.n)!, cut: undefined }];
  });
}
