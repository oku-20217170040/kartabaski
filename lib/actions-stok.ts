'use server';

import { z } from 'zod';
import { requireAdmin } from './require-admin';
import { STOK_MAX, isLow, isSoldOut, rowKey } from './stok';
import {
  DENEME, changeStock, listMoves, productNames, readPending, readStock, setThreshold, untrack, type StockMove,
} from './stok-sunucu';

export interface StockColor { color: string; adet?: number; esik?: number; bekleyen: number }
export interface StockProduct { id: string; title: string; image?: string; colors: StockColor[] }
export interface StockPage { products: StockProduct[]; moves: StockMove[]; deneme: boolean }

export async function getStockPageAction(): Promise<StockPage> {
  await requireAdmin();
  const [names, stock, pending, moves] = await Promise.all([productNames(), readStock(), readPending(), listMoves()]);
  const products = names.map((p) => ({
    id: p.id,
    title: p.title,
    image: p.image,
    colors: (p.colors.length ? p.colors : ['-']).map((color) => ({
      color,
      adet: stock[p.id]?.[color]?.adet,
      esik: stock[p.id]?.[color]?.esik,
      bekleyen: pending[rowKey(p.id, color)] ?? 0,
    })),
  })).sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  return { products, moves, deneme: DENEME };
}

const Row = { productId: z.string().regex(/^[^/]{1,150}$/), color: z.string().min(1).max(60) };
const Count = z.number().int().min(0).max(STOK_MAX);
const Change = z.object({ ...Row, kind: z.enum(['ekle', 'azalt', 'say']), qty: Count, amount: z.number().positive().max(10_000_000).optional(), name: z.string().max(200).optional() });

export async function changeStockAction(input: z.infer<typeof Change>): Promise<{ adet: number; expenseFailed: boolean }> {
  const admin = await requireAdmin();
  const data = Change.parse(input);
  return changeStock({ ...data, by: admin.email?.split('@')[0] ?? 'Yönetici' });
}

export async function setThresholdAction(productId: string, color: string, esik: number | null): Promise<void> {
  await requireAdmin();
  const data = z.object({ ...Row, esik: Count.nullable() }).parse({ productId, color, esik });
  await setThreshold(data.productId, data.color, data.esik);
}

export async function untrackAction(productId: string, color: string): Promise<void> {
  await requireAdmin();
  const data = z.object(Row).parse({ productId, color });
  await untrack(data.productId, data.color);
}

/** Genel Bakış: az kalan ya da tükenen satır sayısı. */
export async function getStockAlertCountAction(): Promise<number> {
  await requireAdmin();
  const [stock, pending] = await Promise.all([readStock(), readPending()]);
  return Object.entries(stock).reduce((n, [id, rows]) => n + Object.entries(rows)
    .filter(([color, row]) => isSoldOut(row, pending[rowKey(id, color)]) || isLow(row, pending[rowKey(id, color)])).length, 0);
}
