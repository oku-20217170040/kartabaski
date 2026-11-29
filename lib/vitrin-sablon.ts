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

/** Kış sayfasının bölümleri; şablonlar `Kış` ve `Teşekkür` başlıklarından seçilir. */
export const SEASON: SeasonSection[] = [
  { baslik: 'Çay ve kahve keyfi', metin: 'Soğuk havada elinizi ısıtacak kupalar.', ids: ['kis-2', 'kis-10', 'kis-3', 'kis-4', 'kis-14', 'kis-18'] },
  { baslik: 'Kış havası', metin: 'Kar taneleri, kış bildirimleri ve şakaları.', ids: ['kis-1', 'kis-5', 'kis-6', 'kis-7', 'kis-8', 'kis-9', 'kis-12', 'kis-13'] },
  { baslik: 'Öğretmene teşekkür', metin: 'İsmini yazın, emeğine teşekkür edin.', ids: ['tsk-4', 'tsk-5', 'tsk-2', 'tsk-8'] },
  { baslik: 'Ekibe teşekkür', metin: 'Birlikte çalıştığınız kişiye küçük bir jest.', ids: ['tsk-6', 'tsk-7', 'tsk-3', 'tsk-14', 'tsk-18', 'tsk-19'] },
  { baslik: 'Aileye ve komşuya', metin: 'Her gün yanınızda olanlara.', ids: ['tsk-9', 'tsk-10', 'tsk-11', 'tsk-17', 'tsk-20', 'tsk-12'] },
  { baslik: 'Fotoğraflı', metin: 'Fotoğrafınızı ekleyin, kupaya basalım.', ids: ['kis-20', 'kis-21', 'kis-22', 'tsk-21', 'tsk-22'] },
];

export function seasonItems(section: SeasonSection): ShowcaseItem[] {
  const pool = ['kis', 'tesekkur'].flatMap((g) => showcaseGroup(g)?.ornekler ?? []);
  return section.ids.flatMap((id) => pool.find((i) => i.id === id) ?? []);
}
