import 'server-only';

import { unstable_cache } from 'next/cache';
import type { Product } from '@/types';
import { lastGoodBySlug, readProductBySlug, readProducts } from './products-server';
import { readLastGood } from './son-urunler';

// Sayfaların önbellekli ürün okuması. Saklanan işlevler hatada boş cevap döndürmez, hata verir:
// yoksa kısa bir kesinti "ürün yok" diye bir saat önbellekte kalır ve ürün sayfaları 404 olur.
const OPTIONS = { tags: ['products'], revalidate: 3600 };
const list = unstable_cache(readProducts, ['products'], OPTIONS);
const bySlug = unstable_cache(readProductBySlug, ['product-by-slug'], OPTIONS);

/** Kopya da yoksa hata sürer: yayındaki sayfa korunur, derleme boş mağazayla tamamlanmaz. */
export const getCachedProducts = (): Promise<Product[]> => list().catch(async (err) => {
  const copy = await readLastGood();
  if (!copy) throw err;
  return copy;
});

export const getCachedProductBySlug = (slug: string): Promise<Product | null> => bySlug(slug).catch((err) => lastGoodBySlug(slug, err));
