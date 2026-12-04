/** Kargo ücreti: sepetteki toplam kupa adedine göre (istemci ve sunucu ortak). */
export const SHIPPING_TIERS = [
  { maxQty: 4, fee: 89 },
  { maxQty: Infinity, fee: 190 },
] as const;

/** 1–4 adet 89₺, 5 adet ve üzeri 190₺. Boş sepette kargo yoktur. */
export function shippingFee(qty: number): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return SHIPPING_TIERS.find((t) => qty <= t.maxQty)!.fee;
}

/** Sepette gösterilen kısa açıklama. */
export const SHIPPING_NOTE = 'Kargo: 1–4 adet 89₺, 5 adet ve üzeri 190₺';
