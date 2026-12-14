export interface ProductColor {
  name: string;
  images: string[]; // Cloudinary public_ids
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  priceMin: number;
  priceMax: number;
  category: Category;
  active: boolean;
  featured?: boolean;
  shortDesc: string;
  description: string;
  images: string[]; // Cloudinary public_ids (kapak/varsayılan)
  colors?: ProductColor[]; // Renk varyantları
  deliveryDays: number; // varsayılan: 3
  seoTags?: string[]; // Gizli SEO etiketleri — müşteri görmez, JSON-LD'ye gömülür
  priceTiers?: { label: string; price: string }[]; // paylaşımlarda gösterilen onaylı fiyat satırları
  priceTiersSource?: string; // onay anındaki açıklama fiyat satırlarının özeti
  discountTiers?: import('@/lib/indirim').DiscountTier[] | null; // yok/null: standart adet indirimi, []: indirim yok
  productCode?: string; // Sadece admin panelinde görünür, ürün yönetimi için
  createdAt: number;
  updatedAt: number;
}

export type Category =
  | 'Seramik Kahve Fincanı'
  | 'Süblimasyon Lüks Kupa'
  | 'Süblimasyon Kahve Fincan Takımı'
  | 'Latte Fincanı'
  | 'Pro Kupa'
  | 'Büyük Kupa'
  | 'Sihirli Kupa'
  | 'Özel Tasarım'
  | 'Kurumsal';

export const CATEGORIES: Category[] = [
  'Seramik Kahve Fincanı',
  'Süblimasyon Lüks Kupa',
  'Süblimasyon Kahve Fincan Takımı',
  'Latte Fincanı',
  'Pro Kupa',
  'Büyük Kupa',
  'Sihirli Kupa',
  'Özel Tasarım',
  'Kurumsal',
];

// ── Konfiguratör ─────────────────────────────────────────────────────────────

export interface ConfiguratorCup {
  id: string;
  code: string;
  name: string;
  price: number;
  imagePublicId?: string;
  colors?: ProductColor[];
  gradient?: string;
  textColor?: string;
  active: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface ConfiguratorDesign {
  id: string;
  code: string;
  name: string;
  imagePublicId?: string;
  gradient?: string;
  textColor?: string;
  category?: string;
  /** `gorsel` hazır tasarım görseli (eski kayıtlarda boş), `sablon` tasarım ekranından kaydedilen düzen, `foto` hazır fotoğraf. */
  kind?: DesignKind;
  /** Şablonun katmanları (`lib/tasarim/model` biçiminde). */
  layers?: unknown[];
  active: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export type DesignKind = 'gorsel' | 'sablon' | 'foto';

export interface FilterState {
  search: string;
  category: Category | '';
}

export interface AdminUser {
  uid: string;
  email: string;
  role: 'admin';
}

/** Yeniden adlandırılan kategoriler: eski ad → güncel ad (eski ürün kayıtları ve eski bağlantılar için). */
export const LEGACY_CATEGORIES: Record<string, Category> = {
  'Seramik Nescafe Fincanı': 'Seramik Kahve Fincanı',
  'Nescafe Fincanı': 'Süblimasyon Kahve Fincan Takımı',
  'Kahve Fincanı': 'Süblimasyon Kahve Fincan Takımı',
  'Lüks Kupa': 'Süblimasyon Lüks Kupa',
};
