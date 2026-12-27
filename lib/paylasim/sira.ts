// Görsel seçimi ve paylaşım sırası (testli, saf).
import { TEK } from '../stok';
import { KARUSEL_MAX, type PaylasimUrun } from './types';

export type Beyaz = Record<string, boolean>; // true = düz beyaz zemin, false = temalı, yok = ölçülmedi

const unique = (list: string[]) => Array.from(new Set(list.filter(Boolean)));

export const productImages = (u: PaylasimUrun): string[] => unique([...u.images, ...u.colors.flatMap((c) => c.images)]);
export const groupKey = (productId: string, color: string) => (color ? `${productId}:${color}` : productId);

const fold = (x: string) => x.trim().toLocaleLowerCase('tr-TR');

/**
 * Ürünü stoğa göre daraltır; paylaşılacak rengi kalmadıysa null. Bir renk tükendiyse, hangi rengi gösterdiği
 * bilinmeyen genel görseller de dışarıda kalır (renklerin kendi görseli varsa).
 */
export function stoklu(u: PaylasimUrun, gone: string[] = []): PaylasimUrun | null {
  if (!u.colors.length) return gone.includes(TEK) ? null : u;
  const out = new Set(gone.map(fold));
  const colors = u.colors.filter((c) => !out.has(fold(c.name)));
  if (!colors.length) return null;
  if (colors.length === u.colors.length) return u;
  return { ...u, colors, images: colors.some((c) => c.images.length) ? [] : u.images };
}

/** Görsel kullanım geçmişi: döngü başa dönünce aynı fotoğraflar aynı sırayla gelmesin. */
export interface Gecmis { gorsel?: Record<string, number>; kapak?: Record<string, number>; ozet?: Record<string, string> }

/** Aynı fotoğraf iki kez yüklenmişse (içerik özeti aynı) yalnız ilki kalır. */
const tekil = (ids: string[], ozet: Record<string, string> = {}) =>
  ids.filter((id, i) => ids.findIndex((x) => x === id || (!!ozet[id] && ozet[x] === ozet[id])) === i);

/** En uzun süredir kullanılmayan önde; eşitlerde ürünün kendi sırası korunur. */
const eskiden = (ids: string[], at: Record<string, number> = {}) => [...ids].sort((a, b) => (at[a] ?? 0) - (at[b] ?? 0));

/** Elle seçilen kapak sabittir; yoksa temalı fotoğraflardan en uzun süredir kapak olmayanı. */
function pickCover(ids: string[], cover: string | undefined, white: Beyaz, gecmis: Gecmis): string | undefined {
  if (cover && ids.includes(cover)) return cover;
  const themed = ids.filter((id) => white[id] === false);
  return eskiden(eskiden(themed.length ? themed : ids, gecmis.gorsel), gecmis.kapak)[0];
}

export function mixImages(u: PaylasimUrun, cover: string | undefined, white: Beyaz, gecmis: Gecmis = {}, max = KARUSEL_MAX): string[] {
  const first = pickCover(productImages(u), cover, white, gecmis);
  if (!first) return [];
  const groups = (u.colors.some((c) => c.images.length) ? u.colors.map((c) => c.images) : [u.images])
    .map((g) => eskiden(g, gecmis.gorsel));
  const out = [first];
  for (let i = 0; out.length < max && groups.some((g) => i < g.length); i++) {
    for (const g of groups) {
      if (out.length < max && g[i] && tekil([...out, g[i]], gecmis.ozet).length > out.length) out.push(g[i]);
    }
  }
  return out;
}

export function colorImages(u: PaylasimUrun, color: string, cover: string | undefined, white: Beyaz, gecmis: Gecmis = {}, max = KARUSEL_MAX): string[] {
  const ids = unique(u.colors.find((c) => c.name === color)?.images ?? []);
  const first = pickCover(ids, cover, white, gecmis);
  return first ? tekil([first, ...eskiden(ids.filter((x) => x !== first), gecmis.gorsel)], gecmis.ozet).slice(0, max) : [];
}

export interface Aday { productId: string; color: string }

const colorGroups = (u: PaylasimUrun) => u.colors.filter((c) => c.images.length);
/** Karışık karusel: en az iki rengin fotoğrafı olan ürünün renksiz paylaşımı. */
export const isKarisik = (u: PaylasimUrun | undefined, color: string) => !color && (!u || colorGroups(u).length > 1);

/**
 * Sıradaki karusel. Ürün sırası kesindir: en uzun süredir paylaşılmayan gelir, yani bütün ürünler dönmeden
 * aynısı tekrar etmez. Tek renk ↔ farklı renkler dönüşümü yalnız sırası eşit olanlar arasında seçim yapar;
 * ürün tek renkliyse o gün tek renk paylaşılır. `usedAt` anahtarı grup anahtarıdır (`groupKey`).
 */
export function karuselSec(products: PaylasimUrun[], usedAt: Record<string, number>, before?: Aday): Aday | null {
  const last = (u: PaylasimUrun) =>
    Math.max(usedAt[u.id] ?? 0, ...u.colors.map((c) => usedAt[groupKey(u.id, c.name)] ?? 0));
  const wantMix = !(before && isKarisik(products.find((u) => u.id === before.productId), before.color));
  const fits = (u: PaylasimUrun) => (colorGroups(u).length > 1 || !wantMix ? 0 : 1);
  const u = products
    .filter((p) => productImages(p).length)
    .sort((a, b) => last(a) - last(b) || fits(a) - fits(b) || b.createdAt - a.createdAt || a.id.localeCompare(b.id))[0];
  if (!u) return null;
  if (wantMix && colorGroups(u).length > 1) return { productId: u.id, color: '' };
  const color = [...colorGroups(u)]
    .sort((a, b) => (usedAt[groupKey(u.id, a.name)] ?? 0) - (usedAt[groupKey(u.id, b.name)] ?? 0))[0];
  return { productId: u.id, color: color?.name ?? '' };
}

export function storyPick(
  products: PaylasimUrun[],
  imageUsedAt: Record<string, number>,
  productUsedAt: Record<string, number>,
  white: Beyaz
): { productId: string; imageId: string } | null {
  // Yalnız düz beyaz olmadığı ölçülmüş fotoğraflar hikâyeye girer.
  const themed = (p: PaylasimUrun) => productImages(p).filter((id) => white[id] === false);
  const lastOf = (p: PaylasimUrun) => Math.max(productUsedAt[p.id] ?? 0, ...productImages(p).map((id) => imageUsedAt[id] ?? 0));
  const u = products
    .filter((p) => themed(p).length)
    .sort((a, b) => lastOf(a) - lastOf(b) || a.id.localeCompare(b.id))[0];
  if (!u) return null;
  const pool = themed(u);
  const imageId = [...pool].sort((a, b) => (imageUsedAt[a] ?? 0) - (imageUsedAt[b] ?? 0))[0];
  return { productId: u.id, imageId };
}
