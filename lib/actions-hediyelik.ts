'use server';

import { revalidateTag } from 'next/cache';
import { requireAdmin } from './require-admin';
import { readCosts, writeCosts } from './indirim-ayar';
import { readStock } from './stok-sunucu';
import { TEK } from './stok';
import { GiftInputSchema, giftProductId, type Gift } from './hediyelik';
import { deleteGift, listGifts, readGiftsOpen, saveGift, setGiftActive, writeGiftsOpen } from './hediyelik-sunucu';

export interface GiftPage { open: boolean; gifts: (Gift & { cost?: number; adet?: number })[] }

const ID = /^[A-Za-z0-9]{1,40}$/;

function changed() {
  revalidateTag('hediyelik');
  revalidateTag('stok');
}

export async function getGiftPageAction(): Promise<GiftPage> {
  await requireAdmin();
  const [open, gifts, costs, stock] = await Promise.all([readGiftsOpen(), listGifts(), readCosts(), readStock()]);
  return { open, gifts: gifts.map((g) => ({ ...g, cost: costs[giftProductId(g.id)], adet: stock[giftProductId(g.id)]?.[TEK]?.adet })) };
}

export async function setGiftsOpenAction(open: boolean): Promise<void> {
  await requireAdmin();
  await writeGiftsOpen(open === true);
  changed();
}

/** Maliyet ürün belgesine değil, diğer maliyetlerin yanına (`settings/maliyet`) yazılır. */
export async function saveGiftAction(input: unknown, cost: number, id?: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (id !== undefined && !ID.test(id)) return { error: 'Ürün bulunamadı.' };
  const parsed = GiftInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Bilgiler geçersiz.' };
  const saved = await saveGift(parsed.data, id);
  const costs = await readCosts();
  if (Number.isFinite(cost) && cost > 0 && cost < 100_000) costs[giftProductId(saved)] = cost;
  else delete costs[giftProductId(saved)];
  await writeCosts(costs);
  changed();
  return {};
}

export async function setGiftActiveAction(id: string, active: boolean): Promise<void> {
  await requireAdmin();
  if (!ID.test(id)) throw new Error('Ürün bulunamadı.');
  await setGiftActive(id, active === true);
  changed();
}

export async function deleteGiftAction(id: string): Promise<void> {
  await requireAdmin();
  if (!ID.test(id)) throw new Error('Ürün bulunamadı.');
  await deleteGift(id);
  changed();
}
