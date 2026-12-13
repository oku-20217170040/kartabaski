// Bir ürüne şu anda kaç kişinin baktığı. Sayılar gerçektir: açık sayfalar sunucuya haber verir.
// Tek sunucuda bellekte tutulur; yeniden başlatınca sıfırdan sayılır. Kişi bilgisi saklanmaz.

/** Bu süre haber vermeyen sayfa kapanmış sayılır. */
export const PRESENCE_MS = 70 * 1000;
const MAX_PER_SLUG = 500;

const seen = new Map<string, Map<string, number>>();

/** Ziyaretçiyi kaydeder ve aynı ürüne bakan DİĞER kişi sayısını döndürür. */
export function touchViewer(slug: string, id: string, now = Date.now()): number {
  let viewers = seen.get(slug);
  if (!viewers) { viewers = new Map(); seen.set(slug, viewers); }
  viewers.forEach((at, key) => { if (now - at > PRESENCE_MS) viewers.delete(key); });
  if (viewers.has(id) || viewers.size < MAX_PER_SLUG) viewers.set(id, now);
  return viewers.size - (viewers.has(id) ? 1 : 0);
}

/** Kaydetmeden, o ürüne şu an bakan kişi sayısı. */
export function viewerCount(slug: string, now = Date.now()): number {
  let n = 0;
  seen.get(slug)?.forEach((at) => { if (now - at <= PRESENCE_MS) n += 1; });
  return n;
}
