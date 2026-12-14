// Adet indirimi: saf hesap (istemci ve sunucu ortak). Sunucu siparişte fiyatı bununla yeniden hesaplar.
import { shippingFee } from './kargo';

export type DiscountKind = 'yuzde' | 'tl';

/** `min` adet ve üzerinde, adet fiyatından yüzde ya da TL olarak düşülür. */
export interface DiscountTier {
  min: number;
  kind: DiscountKind;
  value: number;
}

export const MAX_TIERS = 6;

/** Ürüne özel kademe girilmemişse geçerli olan indirim. */
export const DEFAULT_TIERS: DiscountTier[] = [
  { min: 5, kind: 'yuzde', value: 10 },
  { min: 10, kind: 'yuzde', value: 18 },
  { min: 15, kind: 'yuzde', value: 25 },
  { min: 20, kind: 'yuzde', value: 30 },
  { min: 30, kind: 'yuzde', value: 37 },
  { min: 45, kind: 'yuzde', value: 45 },
];

/**
 * Ürün alanı: yok / null = standart; boş liste = indirim yok.
 * `standard` panelden ayarlanır; sunucu ürünü istemciye vermeden önce bununla doldurur.
 */
export function tiersFor(p: { discountTiers?: DiscountTier[] | null }, standard: DiscountTier[] = DEFAULT_TIERS): DiscountTier[] {
  return p.discountTiers ?? standard;
}

const sorted = (tiers: DiscountTier[]) => [...tiers].sort((a, b) => a.min - b.min);

/** Kademenin adet fiyatı (tam TL). Fiyatı düşürmeyen ya da sıfırlayan kademe yok sayılır. */
export function discountedPrice(base: number, tier: DiscountTier): number {
  const price = Math.round(tier.kind === 'yuzde' ? (base * (100 - tier.value)) / 100 : base - tier.value);
  return price > 0 && price < base ? price : base;
}

export interface PriceRow {
  from: number;
  /** null: üst sınır yok. */
  to: number | null;
  unit: number;
  /** 0: indirimsiz. */
  percent: number;
}

/** Müşteriye gösterilen aralıklar; ilk satır indirimsiz fiyattır. İndirim yoksa boş döner. */
export function priceRows(base: number, tiers: DiscountTier[]): PriceRow[] {
  if (!(base > 0)) return [];
  const list = sorted(tiers).filter((t) => discountedPrice(base, t) < base);
  if (!list.length) return [];
  const steps = [{ from: 1, unit: base, percent: 0 }, ...list.map((t) => {
    const unit = discountedPrice(base, t);
    return { from: t.min, unit, percent: t.kind === 'yuzde' ? Math.round(t.value) : Math.round((1 - unit / base) * 100) };
  })];
  return steps.map((s, i) => ({ ...s, to: i + 1 < steps.length ? steps[i + 1].from - 1 : null }));
}

export const rangeLabel = (r: Pick<PriceRow, 'from' | 'to'>) =>
  r.to === null ? `${r.from}+ adet` : r.to === r.from ? `${r.from} adet` : `${r.from}–${r.to} adet`;

export function rowAt(rows: PriceRow[], qty: number): PriceRow | undefined {
  return [...rows].reverse().find((r) => qty >= r.from);
}

export function unitPriceAt(base: number, qty: number, tiers: DiscountTier[]): number {
  return rowAt(priceRows(base, tiers), qty)?.unit ?? base;
}

/** Bir sonraki ucuz kademe: kaç adet daha gerekiyor. */
export function nextStep(base: number, qty: number, tiers: DiscountTier[]): (PriceRow & { need: number }) | null {
  const current = unitPriceAt(base, qty, tiers);
  const row = priceRows(base, tiers).find((r) => r.from > qty && r.unit < current);
  return row ? { ...row, need: row.from - qty } : null;
}

export interface Nudge extends PriceRow {
  need: number;
  /** Ürün toplamındaki değişim (eksi: daha az ödenir). */
  extra: number;
  /** Kargo değişimi; null: kargo WhatsApp'ta belirlenecek. */
  shipExtra: number | null;
}

/** "Az farkla fazlası": bir sonraki basamağa tamamlamanın gerçek bedeli. `cartQty` sepetin toplam adedidir. */
export function nudge(
  base: number, productQty: number, cartQty: number, tiers: DiscountTier[],
  cart: { total: number; freeOver: number } = { total: 0, freeOver: 0 },
): Nudge | null {
  const next = base > 0 ? nextStep(base, productQty, tiers) : null;
  if (!next) return null;
  const extra = next.from * next.unit - productQty * unitPriceAt(base, productQty, tiers);
  const after = shippingFee(cartQty + next.need, cart.total + extra, cart.freeOver);
  return {
    ...next,
    extra,
    shipExtra: after === null ? null : after - (shippingFee(cartQty, cart.total, cart.freeOver) ?? 0),
  };
}

/** Az alanın çok alandan fazla ödediği aralıklar (panelde uyarı için). */
export function inversions(base: number, tiers: DiscountTier[]): { from: number; to: number; gap: number }[] {
  const rows = priceRows(base, tiers);
  return rows.slice(1).flatMap((r, i) => {
    const target = r.from * r.unit;
    const prev = rows[i];
    const first = Math.max(prev.from, Math.floor(target / prev.unit) + 1);
    return first < r.from ? [{ from: first, to: r.from, gap: (r.from - 1) * prev.unit - target }] : [];
  });
}

interface Line {
  productId: string;
  qty: number;
  unitPrice: number;
  discountTiers?: DiscountTier[] | null;
}

/** Aynı ürünün bütün satırlarındaki toplam adet. */
export function qtyByProduct(lines: { productId: string; qty: number }[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) out.set(l.productId, (out.get(l.productId) ?? 0) + l.qty);
  return out;
}

/**
 * Satır fiyatlarını indirimle döndürür: `unitPrice` ödenecek, `listPrice` indirimsiz fiyat.
 * Aynı ürünün farklı renk ve tasarımları birlikte sayılır.
 */
export function priceLines<T extends Line>(lines: T[]): (T & { listPrice: number })[] {
  const qty = qtyByProduct(lines);
  return lines.map((l) => ({
    ...l,
    listPrice: l.unitPrice,
    unitPrice: l.unitPrice > 0 ? unitPriceAt(l.unitPrice, qty.get(l.productId) ?? l.qty, tiersFor(l)) : l.unitPrice,
  }));
}

function validTier(x: unknown): x is DiscountTier {
  const t = x as DiscountTier | null;
  return Boolean(t) && Number.isInteger(t!.min) && t!.min >= 2 && (t!.kind === 'yuzde' || t!.kind === 'tl')
    && Number.isFinite(t!.value) && t!.value > 0 && (t!.kind !== 'yuzde' || t!.value < 100);
}

/** Cihazda saklanan listeyi güvenle okur; bozuksa undefined (standart). */
export function parseTiers(x: unknown): DiscountTier[] | undefined {
  if (!Array.isArray(x) || x.length > MAX_TIERS || !x.every(validTier)) return undefined;
  return x.map(({ min, kind, value }) => ({ min, kind, value }));
}

/** Panel formundaki satır: yazarken boş kalabilsin diye metin. */
export interface TierDraft {
  min: string;
  kind: DiscountKind;
  value: string;
}

export const toDrafts = (tiers: DiscountTier[]): TierDraft[] =>
  tiers.map((t) => ({ min: String(t.min), kind: t.kind, value: String(t.value) }));

const num = (s: string) => Number(s.trim().replace(',', '.'));

/** Panel satırlarını kaydedilecek listeye çevirir; sorun varsa Türkçe açıklaması döner. */
export function readDrafts(drafts: TierDraft[], base: number): { tiers: DiscountTier[]; error: string | null } {
  const fail = (error: string) => ({ tiers: [], error });
  if (!drafts.length) return fail('En az bir aralık ekleyin ya da “İndirim yok” seçin.');
  const tiers: DiscountTier[] = [];
  for (const d of drafts) {
    const min = num(d.min);
    const value = num(d.value);
    if (!Number.isInteger(min) || min < 2) return fail('Başlangıç adedi 2 ya da daha büyük tam sayı olmalı.');
    if (!Number.isFinite(value) || value <= 0) return fail(`${min} adet için indirim miktarını yazın.`);
    if (d.kind === 'yuzde' && value >= 100) return fail(`${min} adet için yüzde 100'den küçük olmalı.`);
    if (d.kind === 'tl' && base > 0 && value >= base) return fail(`${min} adet için indirim, tek adet fiyatından küçük olmalı.`);
    if (tiers.some((t) => t.min === min)) return fail(`${min} adetten başlayan iki aralık var.`);
    tiers.push({ min, kind: d.kind, value });
  }
  const list = sorted(tiers);
  if (base > 0) {
    for (let i = 1; i < list.length; i++) {
      if (discountedPrice(base, list[i]) > discountedPrice(base, list[i - 1])) {
        return fail(`${list[i].min} adette fiyat ${list[i - 1].min} adettekinden pahalı çıkıyor.`);
      }
    }
  }
  return { tiers: list, error: null };
}
