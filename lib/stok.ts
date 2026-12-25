// Boş kupa stoğunun saf kuralları (Firebase yok → test edilebilir, istemciden de okunabilir).
// Stok her ürünün her rengi için tutulur. Hiç sayım girilmemiş satır "takip edilmiyor" sayılır:
// satışta kalır, uyarı vermez, siparişten düşmez.
import type { OrderStatus } from './orders-utils';

/** Rengi olmayan ürünün tek satırı. */
export const TEK = '-';
export const STOK_MAX = 100_000;

export interface StockRow { adet: number; esik?: number }
/** Ürün kimliği → renk anahtarı → satır. */
export type Stock = Record<string, Record<string, StockRow>>;
/** Ürün kimliği → tükenen renk anahtarları. Siteye giden tek stok bilgisi budur (adet gitmez). */
export type SoldOut = Record<string, string[]>;
export interface StockLine { productId: string; color: string; qty: number }
type Line = { productId?: string; color?: string; qty: number };

export const colorKey = (color?: string | null): string => color?.trim() || TEK;
export const rowKey = (productId: string, color: string): string => `${productId}|${color}`;

const BEFORE_PRINT: OrderStatus[] = ['yeni', 'tasarim'];
const PRINTED: OrderStatus[] = ['baski', 'paketleme', 'kargoda', 'teslim'];
export const PENDING_STATUSES = BEFORE_PRINT;

/**
 * Aşama değişince stokta ne olur? Kupa, iş baskıya (ya da ilerisine) ilk geçtiğinde düşer;
 * baskı öncesine geri alınırsa geri eklenir. İptal geri eklemez: kupa kullanılmış olabilir.
 */
export function stageEffect(prev: OrderStatus, next: OrderStatus, deducted: boolean): 'dus' | 'geri' | null {
  // Düşme kaydı yoksa basılmış her aşamada düşülür: önceki deneme yarım kaldıysa sonraki adım tamamlar.
  // Sistem açılmadan önce basılmış işler, açılışta "eski" diye işaretlenir.
  if (!deducted) return PRINTED.includes(next) ? 'dus' : null;
  return BEFORE_PRINT.includes(next) && PRINTED.includes(prev) ? 'geri' : null;
}

const fold = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

/** Elle yazılmış renk adını stok satırının adıyla eşler ("kırmızı" → "Kırmızı"). */
export function canonLines(lines: StockLine[], stock: Stock): StockLine[] {
  return lines.map((l) => {
    const found = Object.keys(stock[l.productId] ?? {}).find((k) => fold(k) === fold(l.color));
    return found ? { ...l, color: found } : l;
  });
}

/** Aynı ürün ve rengin satırlarını toplar; ürüne bağlı olmayan kalemler atlanır. */
export function stockLines(items: Line[]): StockLine[] {
  const map = new Map<string, StockLine>();
  for (const i of items) {
    if (!i.productId) continue;
    const color = colorKey(i.color);
    const key = rowKey(i.productId, color);
    const cur = map.get(key) ?? { productId: i.productId, color, qty: 0 };
    cur.qty += i.qty;
    map.set(key, cur);
  }
  return Array.from(map.values());
}

/** Baskı bekleyen adetler: `rowKey` → adet. */
export function pendingUnits(jobs: { items: Line[] }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of stockLines(jobs.flatMap((j) => j.items))) out[rowKey(l.productId, l.color)] = l.qty;
  return out;
}

export const isSoldOut = (row: StockRow | undefined, pending = 0): boolean => Boolean(row) && row!.adet - pending <= 0;
export const isLow = (row: StockRow | undefined, pending = 0): boolean => row?.esik !== undefined && row.adet - pending <= row.esik;

export function soldOutMap(stock: Stock, pending: Record<string, number>): SoldOut {
  const out: SoldOut = {};
  for (const [productId, rows] of Object.entries(stock)) {
    const gone = Object.keys(rows).filter((color) => isSoldOut(rows[color], pending[rowKey(productId, color)]));
    if (gone.length) out[productId] = gone;
  }
  return out;
}

/** Seçilen renk tükendi mi? */
export const colorSoldOut = (gone: string[] | undefined, color?: string | null): boolean => Boolean(gone?.includes(colorKey(color)));

/** Ürünün satılacak hiçbir rengi kalmadı mı? */
export function productSoldOut(colors: string[], gone: string[] | undefined): boolean {
  if (!gone?.length) return false;
  return colors.length ? colors.every((c) => gone.includes(colorKey(c))) : gone.includes(TEK);
}

/** Tükenenler sona: iki grubun kendi içindeki sırası korunur. */
export function soldOutLast<T extends { id: string; colors?: { name: string }[] | null }>(list: T[], gone: SoldOut): T[] {
  const out = (p: T) => productSoldOut((p.colors ?? []).map((c) => c.name), gone[p.id]);
  return [...list.filter((p) => !out(p)), ...list.filter(out)];
}

export const stockLabel = (soldOut: boolean): 'Stokta' | 'Tükendi' => (soldOut ? 'Tükendi' : 'Stokta');

export type StockChange = 'ekle' | 'azalt' | 'say';

/** Elle giriş: ekle, azalt ya da sayılan adedi yaz. Stok eksiye düşmez. */
export function applyChange(current: number, kind: StockChange, qty: number): number {
  const next = kind === 'ekle' ? current + qty : kind === 'azalt' ? current - qty : qty;
  return Math.min(STOK_MAX, Math.max(0, Math.round(next)));
}

export interface NamedRow { productId: string; color: string; title: string }

export const rowName = (r: NamedRow): string => (r.color === TEK ? r.title : `${r.title} (${r.color})`);

/** Bot komutu: "latte kırmızı 12" → arama sözcükleri ve adet. */
export function parseStockCommand(args: string): { words: string[]; qty: number } | null {
  const words = args.split(/\s+/).filter(Boolean);
  const last = words.pop() ?? '';
  const qty = Number(last);
  if (!/^\d+$/.test(last) || qty < 1 || qty > STOK_MAX || !words.length) return null;
  return { words, qty };
}

export function matchRows<T extends NamedRow>(rows: T[], words: string[]): T[] {
  const wanted = words.map(fold);
  const found = rows.filter((r) => {
    const hay = fold(`${r.title} ${r.color === TEK ? '' : r.color}`);
    return wanted.every((w) => hay.includes(w));
  });
  // "yeşil" yazıldığında "Koyu Yeşil" değil "Yeşil": renk adı yazılan sözcüklerle tam eşleşen seçilir.
  const size = (r: T) => {
    const parts = r.color === TEK ? [] : fold(r.color).split(/\s+/);
    return parts.length && parts.every((c) => wanted.includes(c)) ? parts.length : 0;
  };
  const best = Math.max(0, ...found.map(size));
  return best ? found.filter((r) => size(r) === best) : found;
}
