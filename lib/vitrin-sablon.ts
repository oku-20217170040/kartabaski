// Şablon vitrini: önceden üretilmiş kupa görselleri (public/sablonlar, `tools/vitrin-uret/`).
// Bu dosya şablonların kendisini yüklemez; vitrin sayfaları hafif kalır.
import data from './vitrin-sablon.json';
import { VITRIN_PRODUCT_SLUG } from './vitrin';

export interface ShowcaseItem { id: string; ad: string; kupa: string; foto: boolean; w: number; h: number }
export interface ShowcaseGroup { ad: string; slug: string; ikon: string; toplam: number; ornekler: ShowcaseItem[] }

export const SHOWCASE = data as ShowcaseGroup[];
export const DEFAULT_CUP = VITRIN_PRODUCT_SLUG;
export const TEMPLATE_TOTAL = SHOWCASE.reduce((n, g) => n + g.toplam, 0);

export const showcaseImage = (id: string) => `/sablonlar/${id}.webp`;
export const showcaseGroup = (slug: string) => SHOWCASE.find((g) => g.slug === slug);
/** Tasarım ekranı bu şablon yerleşmiş açılır. */
export const templateHref = (cup: string, id: string) => `/tasarla/${cup}?sablon=${id}`;
/** Tasarım ekranı bu başlık açık gelir. */
export const groupDesignHref = (cup: string, group: string) => `/tasarla/${cup}?grup=${group}`;

/** Verilen başlıklardan sırayla birer örnek alarak karışık bir seçki. */
export function showcaseMix(slugs: string[], count: number): ShowcaseItem[] {
  const groups = slugs.flatMap((s) => showcaseGroup(s) ?? []);
  const out: ShowcaseItem[] = [];
  for (let round = 0; out.length < count && groups.some((g) => g.ornekler[round]); round += 1) {
    for (const g of groups) {
      const item = g.ornekler[round];
      if (item && out.length < count && !item.foto) out.push(item);
    }
  }
  return out;
}

export interface SeasonSection { baslik: string; metin: string; ids: string[] }

/** Yılbaşı sayfasının bölümleri; şablonlar `Yılbaşı` başlığından seçilir. */
export const NEW_YEAR: SeasonSection[] = [
  { baslik: 'Eşe ve sevgiliye', metin: 'İsimlerinizi yazın, yeni yıla aynı kupadan girin.', ids: ['yb2-8', 'yb2-9', 'yb2-10', 'yb2-11', 'yb2-12', 'yb2-13'] },
  { baslik: 'Ofis çekilişine', metin: 'Gülümseten, kimseyi mahcup etmeyen seçenekler.', ids: ['yb2-1', 'yb2-2', 'yb2-3', 'yb2-4', 'yb2-5', 'yb2-6', 'yb2-7'] },
  { baslik: 'Öğretmene', metin: 'Sınıfça ya da tek tek: ismiyle yeni yıl armağanı.', ids: ['yb2-14', 'yb2-15', 'yb2-16', 'yb2-17'] },
  { baslik: 'Aileye', metin: 'Tombaladan sarma tepsisine, evin yılbaşı hâli.', ids: ['yb2-18', 'yb2-19', 'yb2-20', 'yb2-21', 'yb2-22'] },
  { baslik: 'Arkadaşa', metin: 'Yeni yıl şakaları, afişler ve kış görünümleri.', ids: ['yb2-23', 'yb2-24', 'yb2-25', 'yb2-26', 'yb2-27', 'yb2-28', 'yb2-31'] },
];

export function seasonItems(section: SeasonSection): ShowcaseItem[] {
  const pool = showcaseGroup('yilbasi')?.ornekler ?? [];
  return section.ids.flatMap((id) => pool.find((i) => i.id === id) ?? []);
}
