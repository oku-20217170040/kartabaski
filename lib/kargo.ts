/** Kargo ücreti: sepetteki toplam kupa adedine göre (istemci ve sunucu ortak). */
export const SHIPPING_TIERS = [
  { maxQty: 9, fee: 89 },
  { maxQty: 20, fee: 120 },
  { maxQty: 45, fee: 190 },
] as const;

/** Bu adedin üstünde kargo ücreti WhatsApp'ta belirlenir. */
export const SHIPPING_MAX_QTY = SHIPPING_TIERS[SHIPPING_TIERS.length - 1].maxQty;

/** Ücretsiz kargo yalnız küçük pakette (ilk basamak) geçerlidir. */
export const FREE_SHIPPING_MAX_QTY = SHIPPING_TIERS[0].maxQty;

/** Panelde değiştirilmemişse ücretsiz kargo eşiği (₺, indirimli ürün toplamı). 0: kapalı. */
export const DEFAULT_FREE_OVER = 1500;

export function isFreeShipping(qty: number, total: number, freeOver: number): boolean {
  return freeOver > 0 && qty > 0 && qty <= FREE_SHIPPING_MAX_QTY && total >= freeOver;
}

/** Ücretsiz kargoya kalan tutar; eşik kapalıysa, paket büyükse ya da eşik geçildiyse null. */
export function freeShippingLeft(qty: number, total: number, freeOver: number): number | null {
  if (!(freeOver > 0) || qty <= 0 || qty > FREE_SHIPPING_MAX_QTY || total <= 0 || total >= freeOver) return null;
  return Math.ceil(freeOver - total);
}

/**
 * 1–9 adet 89₺, 10–20 adet 120₺, 21–45 adet 190₺. Boş sepette 0;
 * 45 adetten fazlasında null (ücret WhatsApp'ta belirlenir).
 * `freeOver` verilirse eşiği geçen küçük pakette 0.
 */
export function shippingFee(qty: number, total = 0, freeOver = 0): number | null {
  if (!Number.isFinite(qty) || qty <= 0 || isFreeShipping(qty, total, freeOver)) return 0;
  return SHIPPING_TIERS.find((t) => qty <= t.maxQty)?.fee ?? null;
}

/** Sepette ve metinlerde kullanılan kısa açıklama. */
export const SHIPPING_NOTE = 'Kargo: 1–9 adet 89₺, 10–20 adet 120₺, 21–45 adet 190₺; daha fazlası için kargo WhatsApp’ta belirlenir';

/** Kargoların hepsi PTT ile gönderiliyor: panelde ve bot komutunda varsayılan firma. */
export const DEFAULT_CARRIER = 'PTT Kargo';

/**
 * PTT gönderi takibi. ptt.gov.tr sorguyu bot doğrulamasıyla yapıyor ve adresten takip numarası almıyor,
 * bu yüzden önceden sorgulanmış sayfa açılamaz: müşteri numarayı kopyalayıp sayfadaki kutuya yapıştırır.
 */
export const PTT_TRACK_URL = 'https://www.ptt.gov.tr/';

export const isPtt = (carrier: string) => /\bptt\b/i.test(carrier);

/** Takip bağlantısı: yönetici yazdıysa o, PTT ise PTT sayfası. */
export function trackingUrl(s: { carrier: string; url?: string }): string | undefined {
  return s.url || (isPtt(s.carrier) ? PTT_TRACK_URL : undefined);
}

/** "kp 0686 8194141" → "KP06868194141" */
export const normalizeTrackingNo = (s: string) => s.replace(/\s+/g, '').toUpperCase();
