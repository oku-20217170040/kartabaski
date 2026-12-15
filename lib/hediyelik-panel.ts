// Hediyelik yönetim sayfasının saf kuralları (testli): kâr payı, özet, arama ve süzgeç.
export interface PanelGift { id: string; title: string; supplier: string; price: number; cost?: number; adet?: number; active: boolean }

export type GiftFilter = 'hepsi' | 'satista' | 'degil' | 'az';

/** Stokta bu kadar ya da daha azı kalan ürün "az kalan" sayılır. */
export const LOW_STOCK = 5;

/** Kâr payı: satış fiyatının yüzde kaçı kâr. Alış bilinmiyorsa null. */
export function marginPercent(price: number, cost?: number): number | null {
  if (!cost || cost <= 0 || !(price > 0)) return null;
  return Math.round(((price - cost) / price) * 100);
}

export interface GiftSummary { total: number; onSale: number; plannedBuy: number; avgMargin: number | null }

export function summarize(gifts: PanelGift[]): GiftSummary {
  const margins = gifts.filter((g) => g.active).map((g) => marginPercent(g.price, g.cost)).filter((m): m is number => m !== null);
  return {
    total: gifts.length,
    onSale: gifts.filter((g) => g.active).length,
    plannedBuy: Math.round(gifts.reduce((n, g) => n + (g.cost ?? 0) * (g.adet ?? 0), 0)),
    avgMargin: margins.length ? Math.round(margins.reduce((a, b) => a + b, 0) / margins.length) : null,
  };
}

/** Türkçe harfsiz de bulur: "kure" -> "küre". */
export const fold = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');

export function filterGifts<T extends PanelGift>(gifts: T[], query: string, filter: GiftFilter): T[] {
  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  return gifts.filter((g) => {
    if (filter === 'satista' && !g.active) return false;
    if (filter === 'degil' && g.active) return false;
    if (filter === 'az' && !(g.adet !== undefined && g.adet <= LOW_STOCK)) return false;
    const hay = fold(`${g.title} ${g.supplier}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Satıştakiler önce, içinde ad sırası. */
export const sortGifts = <T extends PanelGift>(gifts: T[]): T[] =>
  [...gifts].sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title, 'tr'));

export const tl = (v: number) => `${v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}₺`;
