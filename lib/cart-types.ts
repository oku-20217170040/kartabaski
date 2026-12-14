// Sepet tipleri — istemci ve sunucu ortak kullanır (server-only içermez).
import type { Placement } from './photo-layout';
import type { Layer } from './tasarim/model';
import type { DiscountTier } from './indirim';

export interface ReadyDesign { id: string; name: string; image?: string }

/** Kupanın bir yüzüne basılacaklar. Fotoğraflar sipariş oluşturulana kadar cihazda (IndexedDB) durur. */
export interface DesignSide {
  text?: string;
  font?: 'duz' | 'el';
  placement?: Placement;
  removeBg?: boolean;
  /** Tasarım ekranının katmanları. Yoksa eski biçim (yazı + tek fotoğraf) geçerlidir. */
  layers?: Layer[];
  /** Konfigüratörden seçilen hazır tasarım. */
  ready?: ReadyDesign;
  /** lib/cart-files kimlikleri. */
  photos: string[];
}

/** Bir sepet satırının tasarımı; kendi alanları ön yüzdür. */
export interface CartDesign extends DesignSide {
  /** Müşterinin tasarımı yok; atölye hazırlayacak. */
  needsDesign?: boolean;
  preview?: string;
  /** Varsa baskı iki yüzedir. */
  back?: DesignSide;
}

/** Tarayıcıda (localStorage) tutulan sepet satırı. Aynı ürün + renk tek satırdır; adet artar. */
export interface CartItem {
  key: string; // tasarımlı satır: d:<kimlik>; tasarımsız: productId::renk
  productId: string;
  slug: string;
  title: string;
  unitPrice: number; // priceMin ("X₺'den başlayan"); 0 = fiyat sorunuz
  /** Ürüne özel adet indirimi; yoksa standart. */
  discountTiers?: DiscountTier[];
  image: string | null; // Cloudinary public_id (ya da tam URL)
  category: string;
  qty: number; // 1–500
  color?: string;
  note?: string; // kişiselleştirme notu (isim / yazı)
  design?: CartDesign;
  /** Müşterinin hazır baskı dosyaları (PDF); dosya cihazda (IndexedDB) durur. */
  pdfs?: CartPdf[];
  /** false: müşteri düşük çözünürlüklü fotoğrafın büyütülmesini istemedi (varsayılan: büyütülür). */
  enhance?: boolean;
}

export interface CartPdf { id: string; name: string }

/** /sepet sayfasının sunucudan aldığı güncel ürün bilgisi. */
export interface CartProductInfo {
  id: string;
  slug: string;
  title: string;
  unitPrice: number;
  image: string | null;
  category: string;
  active: boolean;
  colors: string[];
  /** Tükenen renk anahtarları (lib/stok.ts). */
  soldOut?: string[];
  discountTiers?: DiscountTier[];
  deliveryDays?: number;
}

/** Yönetim özetindeki sipariş sayıları. */
export interface CartOverview {
  newCount: number;
  last30: number;
  recent: { id: string; name?: string; total: number; itemCount: number; createdAt: number; status: string }[];
}
