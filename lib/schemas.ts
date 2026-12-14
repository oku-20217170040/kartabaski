import { z } from 'zod';
import { LEGACY_CATEGORIES } from '@/types';

// ── Kategori ─────────────────────────────────────────────────────────────────

const CategoryEnum = z.enum([
  'Seramik Kahve Fincanı',
  'Süblimasyon Lüks Kupa',
  'Süblimasyon Kahve Fincan Takımı',
  'Latte Fincanı',
  'Pro Kupa',
  'Büyük Kupa',
  'Sihirli Kupa',
  'Özel Tasarım',
  'Kurumsal',
]);

export const CategorySchema = z.preprocess((v) => {
  if (typeof v !== 'string') return 'Özel Tasarım';
  if (CategoryEnum.safeParse(v).success) return v;
  if (LEGACY_CATEGORIES[v]) return LEGACY_CATEGORIES[v];
  console.warn(`[schemas] Bilinmeyen kategori: "${v}" — 'Özel Tasarım' olarak ele alındı`);
  return 'Özel Tasarım';
}, CategoryEnum);

// ── Ürün ─────────────────────────────────────────────────────────────────────
//
// .passthrough() — Firestore belgelerinde alias alanlar olabilir; onları silmeden geçiriyoruz.
// .partial() — Firestore'dan eksik gelebilecek alanlar için toleranslı oluyoruz.

export const ProductSchema = z.object({
  id:           z.string(),
  title:        z.string().default(''),
  slug:         z.string().optional().default(''),
  priceMin:     z.number().default(0),
  priceMax:     z.number().default(0),
  category:     CategorySchema,
  active:       z.boolean().default(true),
  featured:     z.boolean().optional(),
  shortDesc:    z.string().default(''),
  description:  z.string().default(''),
  images:       z.array(z.string()).default([]),
  colors:       z.array(z.object({
    name:   z.string(),
    images: z.array(z.string()).default([]),
  })).optional(),
  deliveryDays: z.number().default(3),
  seoTags:      z.array(z.string()).optional(),
  priceTiers:   z.array(z.object({ label: z.string(), price: z.string() })).optional().catch(undefined),
  priceTiersSource: z.string().optional().catch(undefined),
  // Adet indirimi (lib/indirim.ts): yok / null = standart, [] = indirim yok.
  discountTiers: z.array(z.object({
    min:   z.number().int().min(2),
    kind:  z.enum(['yuzde', 'tl']),
    value: z.number().positive(),
  })).max(6).nullable().optional().catch(undefined),
  productCode:  z.string().optional(), // Sadece admin panelinde görünür
  createdAt:    z.number().default(0),
  updatedAt:    z.number().default(0),
}).passthrough();

export type ParsedProduct = z.infer<typeof ProductSchema>;
