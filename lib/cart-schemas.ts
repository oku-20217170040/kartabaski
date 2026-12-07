/** Sepet sınırları (istemci ve sunucu ortak). */
/** Satır sayısı: her kupaya ayrı tasarım yapılabilsin diye 45+ basamağını karşılar. */
export const MAX_CART_ITEMS = 60;
export const MAX_QTY = 500;
/** Satır başına müşterinin ekleyebileceği PDF baskı dosyası. */
export const MAX_LINE_PDFS = 2;
export const PHONE_RE = /^\+?[0-9\s()-]{10,18}$/;
/** Sipariş dosya sınırları (Cloudinary ücretsiz planı: görsel ve belge en çok 10 MB). */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
