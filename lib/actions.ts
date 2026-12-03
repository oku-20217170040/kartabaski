'use server';

import { revalidateTag } from 'next/cache';
import { requireAdmin } from './require-admin';
import { maybeEnqueueOnCreate } from './photo-auto';
import {
  createProduct as _createProduct,
  updateProduct as _updateProduct,
  deleteProduct as _deleteProduct,
  toggleFeatured as _toggleFeatured,
  ProductError,
} from './products-admin';
import {
  createDesign as _createDesign,
  updateDesign as _updateDesign,
  deleteDesign as _deleteDesign,
} from './configurator-admin';
import type { ConfiguratorDesign } from '@/types';

// ── Ürün Aksiyonları ─────────────────────────────────────────────────────────

/* Canlıda sunucu hatalarının metni gizlendiği için yöneticiye gösterilecek mesaj sonuçla döner. */
const explain = (e: unknown) => {
  if (e instanceof ProductError) return { error: e.message };
  throw e;
};

export async function createProductAction(data: Omit<import('@/types').Product, 'id'>): Promise<{ id?: string; error?: string }> {
  await requireAdmin();
  let id: string;
  try {
    id = await _createProduct(data);
  } catch (e) {
    return explain(e);
  }
  revalidateTag('products');
  // Ürün Fotoğrafları otomasyonu açıksa stüdyo çekimi işi kuyruğa girer (üretim cron'da); hata ürün kaydını engellemez
  await maybeEnqueueOnCreate(id).catch(() => {});
  return { id };
}

export async function updateProductAction(id: string, data: Partial<import('@/types').Product>): Promise<{ error?: string }> {
  await requireAdmin();
  try {
    await _updateProduct(id, data);
  } catch (e) {
    return explain(e);
  }
  revalidateTag('products');
  return {};
}

export async function deleteProductAction(id: string): Promise<void> {
  await requireAdmin();
  await _deleteProduct(id);
  revalidateTag('products');
}

export async function toggleFeaturedAction(id: string, featured: boolean): Promise<void> {
  await requireAdmin();
  await _toggleFeatured(id, featured);
  revalidateTag('products');
}

export async function toggleActiveAction(id: string, active: boolean): Promise<void> {
  await requireAdmin();
  await _updateProduct(id, { active });
  revalidateTag('products');
}

// ── Hazır tasarım aksiyonları ────────────────────────────────────────────────

export async function createDesignAction(data: Omit<ConfiguratorDesign, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  await requireAdmin();
  const id = await _createDesign(data);
  revalidateTag('designs');
  return id;
}

export async function updateDesignAction(id: string, data: Partial<ConfiguratorDesign>): Promise<void> {
  await requireAdmin();
  await _updateDesign(id, data);
  revalidateTag('designs');
}

export async function deleteDesignAction(id: string): Promise<void> {
  await requireAdmin();
  await _deleteDesign(id);
  revalidateTag('designs');
}

/**
 * Tasarım ekranındaki bir yüzü "Hazır tasarımlar → Şablonlar" altına kaydeder. Katmanlar sunucuda yeniden
 * doğrulanır; geçersizse kayıt yapılmaz ve sebebi döner.
 */
export async function saveLayoutTemplateAction(input: { name: string; category: string; layers: unknown; image?: string }): Promise<{ id?: string; error?: string }> {
  await requireAdmin();
  const { LayersSchema } = await import('./tasarim/model');
  const name = String(input.name ?? '').trim().slice(0, 60);
  const category = String(input.category ?? '').trim().slice(0, 40) || 'Diğer';
  if (!name) return { error: 'Şablona bir ad verin.' };
  const layers = LayersSchema.safeParse(input.layers);
  if (!layers.success || !layers.data.length) return { error: 'Tasarım boş ya da okunamadı.' };
  const image = typeof input.image === 'string' && /^[\w/-]{1,200}$/.test(input.image) ? input.image : undefined;
  const id = await _createDesign({
    code: `S${Date.now().toString(36).slice(-5).toUpperCase()}`,
    name,
    category,
    kind: 'sablon',
    // Firestore tanımsız alan kabul etmez.
    layers: JSON.parse(JSON.stringify(layers.data)),
    ...(image ? { imagePublicId: image } : {}),
    active: true,
    order: 1,
  });
  revalidateTag('designs');
  return { id };
}
