// Stok sayfasının arama ve süzme kuralları (saf işlevler).

import type { StockColor, StockProduct } from '@/lib/actions-stok';
import { TEK, isLow, isSoldOut } from '@/lib/stok';

export type StockFilter = 'hepsi' | 'stokta' | 'az' | 'tukendi';
export type ColorState = 'stokta' | 'az' | 'tukendi' | 'sayimsiz';

const asRow = (c: StockColor) => (c.adet === undefined ? undefined : { adet: c.adet, esik: c.esik });

export function colorState(c: StockColor): ColorState {
  const row = asRow(c);
  if (!row) return 'sayimsiz';
  if (isSoldOut(row, c.bekleyen)) return 'tukendi';
  return isLow(row, c.bekleyen) ? 'az' : 'stokta';
}

const PLAIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a' };
/** Telefonda Türkçe harf yazmadan da bulunsun: "sari" → "Sarı". */
export const fold = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşüâ]/g, (ch) => PLAIN[ch]).replace(/\s+/g, ' ').trim();

/** Ürünün aramaya ve süzgece uyan renkleri. Her sözcük ürün adında ya da renkte geçmeli. */
export function matchColors(p: Pick<StockProduct, 'title' | 'colors'>, query: string, filter: StockFilter): StockColor[] {
  const words = fold(query).split(' ').filter(Boolean);
  const title = fold(p.title);
  const rest = words.filter((w) => !title.includes(w));
  return p.colors.filter((c) => {
    const color = c.color === TEK ? '' : fold(c.color);
    if (!rest.every((w) => color.includes(w))) return false;
    const state = colorState(c);
    if (filter === 'hepsi') return true;
    if (filter === 'stokta') return state === 'stokta' || state === 'az';
    return state === filter;
  });
}

export const totalOf = (p: Pick<StockProduct, 'colors'>) => p.colors.reduce((n, c) => n + (c.adet ?? 0), 0);
