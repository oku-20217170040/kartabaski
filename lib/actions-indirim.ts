'use server';

import { revalidateTag } from 'next/cache';
import { requireAdmin } from './require-admin';
import { getProductsServer } from './products-server';
import { readCosts, readStandardTiers, writeCosts, writeStandardTiers } from './indirim-ayar';
import { parseTiers, type DiscountTier } from './indirim';
import { readFreeOver, writeFreeOver } from './kargo-ayar';
import { readGiftWrap, writeGiftWrap } from './paket-ayar';
import { displayTitle } from './format';
import { getActive, getPriceMin, getTitle } from './product-utils';

export interface ProfitProduct {
  id: string;
  title: string;
  price: number;
  /** Ürüne özel basamak; yoksa standart geçerlidir. */
  tiers: DiscountTier[] | null;
}

export async function getStandardTiersAction(): Promise<DiscountTier[]> {
  await requireAdmin();
  return readStandardTiers();
}

export async function getDiscountPageAction(): Promise<{ standard: DiscountTier[]; costs: Record<string, number>; products: ProfitProduct[] }> {
  await requireAdmin();
  const [standard, costs, all] = await Promise.all([readStandardTiers(), readCosts(), getProductsServer()]);
  const products = all
    .filter(getActive)
    .map((p) => ({ id: p.id, title: displayTitle(getTitle(p)), price: getPriceMin(p), tiers: p.discountTiers ?? null }))
    .filter((p) => p.price > 0)
    .sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  return { standard, costs, products };
}

export async function saveStandardTiersAction(tiers: DiscountTier[]): Promise<{ error?: string }> {
  await requireAdmin();
  const clean = parseTiers(tiers);
  if (!clean) return { error: 'Basamaklar geçersiz.' };
  await writeStandardTiers(clean);
  revalidateTag('indirim');
  revalidateTag('products');
  return {};
}

export async function saveCostsAction(costs: Record<string, number>): Promise<void> {
  await requireAdmin();
  const clean = Object.entries(costs).filter(([id, v]) => /^[A-Za-z0-9_-]{1,60}$/.test(id) && Number.isFinite(v) && v > 0 && v < 100_000);
  await writeCosts(Object.fromEntries(clean));
}

export async function getFreeOverAction(): Promise<number> {
  await requireAdmin();
  return readFreeOver();
}

export async function saveFreeOverAction(freeOver: number): Promise<{ error?: string }> {
  await requireAdmin();
  if (!Number.isInteger(freeOver) || freeOver < 0 || freeOver > 1_000_000) return { error: 'Tutar geçersiz.' };
  await writeFreeOver(freeOver);
  revalidateTag('kargo');
  return {};
}

export async function getGiftWrapAction(): Promise<boolean> {
  await requireAdmin();
  return readGiftWrap();
}

export async function saveGiftWrapAction(open: boolean): Promise<void> {
  await requireAdmin();
  await writeGiftWrap(open === true);
  revalidateTag('paket');
}
