// Hediyelik (baskısız, hazır ürün) bölümünün ortak kuralları; istemci ve sunucu kullanır.
// Kupalardan ayrı koleksiyonda durur: ana sayfaya, 3B vitrine ve paylaşımlara karışmaz.
import { z } from 'zod';
import type { Product } from '@/types';

export const GIFT_ID_PREFIX = 'hed_';
export const GIFT_SLUG_PREFIX = 'hed-';
export const GIFT_CATEGORY = 'Hediyelik';

export const isGiftId = (productId: string) => productId.startsWith(GIFT_ID_PREFIX);
export const giftHref = (id: string) => `/hediyelik/${id}`;
export const giftProductId = (id: string) => `${GIFT_ID_PREFIX}${id}`;

export const GiftInputSchema = z.object({
  title: z.string().trim().min(2, 'Ürün adını yazın').max(100),
  description: z.string().trim().max(2000),
  price: z.number().int('Fiyat tam sayı olmalı').min(1, 'Satış fiyatını yazın').max(100_000),
  images: z.array(z.string().max(200)).max(8),
  active: z.boolean(),
  /** Yalnız yönetici görür: nereden alındığı. */
  supplier: z.string().trim().max(100).default(''),
  supplierUrl: z.union([z.literal(''), z.string().trim().max(300).regex(/^https:\/\//, 'Bağlantı https:// ile başlamalı')]).default(''),
  /** Yalnız yönetici görür: tedarikçi, bağlantı, alım şartı. Müşteriye giden hiçbir veriye konmaz. */
  note: z.string().trim().max(1000).default(''),
});
export type GiftInput = z.infer<typeof GiftInputSchema>;

export interface Gift extends GiftInput {
  /** Firestore belge kimliği (önek olmadan). */
  id: string;
  createdAt: number;
}

/** Sepet ve sipariş kodunun beklediği ürün biçimi. Adet indirimi yoktur. */
export function giftToProduct(gift: Gift, visible: boolean): Product {
  return {
    id: giftProductId(gift.id),
    slug: `${GIFT_SLUG_PREFIX}${gift.id}`,
    title: gift.title,
    category: GIFT_CATEGORY,
    priceMin: gift.price,
    priceMax: gift.price,
    active: visible && gift.active,
    shortDesc: '',
    description: gift.description,
    images: gift.images,
    colors: [],
    deliveryDays: 3,
    discountTiers: [],
  } as unknown as Product;
}

/** Öneri şeridine giden alanlar: tedarik bilgisi burada yoktur. */
export type GiftSuggestion = Pick<Gift, 'id' | 'title' | 'price' | 'images' | 'active'>;
export const toSuggestion = (g: Gift): GiftSuggestion => ({ id: g.id, title: g.title, price: g.price, images: g.images, active: g.active });

/** Siparişte baskı işi yok mu? Yazılar ve aşama adları buna göre değişir. */
export const onlyGifts = (items?: { productId: string }[]): boolean => Boolean(items?.length) && items!.every((i) => isGiftId(i.productId));
