/** Kargo ücreti: sepetteki toplam kupa adedine göre (istemci ve sunucu ortak). */
export const SHIPPING_TIERS = [
  { maxQty: 9, fee: 89 },
  { maxQty: 20, fee: 120 },
  { maxQty: 45, fee: 190 },
] as const;

/** Bu adedin üstünde kargo ücreti WhatsApp'ta belirlenir. */
export const SHIPPING_MAX_QTY = SHIPPING_TIERS[SHIPPING_TIERS.length - 1].maxQty;

/**
 * 1–9 adet 89₺, 10–20 adet 120₺, 21–45 adet 190₺. Boş sepette 0;
 * 45 adetten fazlasında null (ücret WhatsApp'ta belirlenir).
 */
export function shippingFee(qty: number): number | null {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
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
