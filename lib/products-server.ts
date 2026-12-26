import 'server-only';

import { adminDb } from './firebase-admin';
import { Product } from '@/types';
import { parseProduct } from './product-utils';
import { readLastGood, saveLastGood } from './son-urunler';

const COL = 'products';

/** Tüm ürünler; okunamazsa hata verir. Önbelleğe alınan okumalar bunu kullanır: boş cevap saklanmasın. */
export async function readProducts(): Promise<Product[]> {
  const snap = await adminDb.collection(COL).orderBy('createdAt', 'desc').get();
  const list = snap.docs
    .map((d) => parseProduct(d.id, d.data() as Record<string, unknown>, 'products-server'))
    .filter((p): p is Product => p !== null);
  await saveLastGood(list);
  return list;
}

/** Tüm ürünleri döndürür (Admin SDK — Firestore kurallarını atlar). Okunamazsa son iyi kopya, o da yoksa boş liste. */
export async function getProductsServer(): Promise<Product[]> {
  try {
    return await readProducts();
  } catch (err) {
    console.error('[products-server] getProductsServer failed:', err);
    return (await readLastGood()) ?? [];
  }
}

// Aynı slug iki kayıtta kalmışsa sitede görünen (aktif) olan seçilir.
const pick = (list: Product[]): Product | null => list.find((p) => p.active !== false) ?? list[0] ?? null;

/** Slug'a göre tek ürün (Admin SDK). null yalnız "böyle ürün yok" demektir; okunamazsa hata verir. */
export async function readProductBySlug(slug: string): Promise<Product | null> {
  const snap = await adminDb.collection(COL).where('slug', '==', slug).limit(5).get();
  if (snap.empty) return null;
  const d = snap.docs.find((x) => x.data().active !== false) ?? snap.docs[0];
  return parseProduct(d.id, d.data() as Record<string, unknown>, 'products-server');
}

/** Veritabanı cevap vermezken ürün: son iyi kopyadan. Kopya yoksa asıl hata sürer (sayfa 404 değil, geçici hata verir). */
export async function lastGoodBySlug(slug: string, err: unknown): Promise<Product | null> {
  console.error('[products-server] ürün okunamadı, son kopyaya bakılıyor:', err);
  const list = await readLastGood();
  if (!list) throw err;
  return pick(list.filter((p) => p.slug === slug));
}

/** Aynı kategorideki benzer ürünler (Admin SDK); okunamazsa hata verir. */
export async function getSimilarProductsServer(
  category: string,
  excludeId: string,
  limit = 4,
): Promise<Product[]> {
  const snap = await adminDb
    .collection(COL)
    .where('category', '==', category)
    .where('active', '==', true)
    .limit(limit + 1)
    .get();

  return snap.docs
    .map((d) => parseProduct(d.id, d.data() as Record<string, unknown>, 'products-server'))
    .filter((p): p is Product => p !== null && p.id !== excludeId)
    .slice(0, limit);
}
