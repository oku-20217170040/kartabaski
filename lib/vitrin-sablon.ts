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

/** Başlık simgesi: tasarım ekranının renkli süs çizimi (`tools/sus-hazirla.mjs`). */
export const groupIcon = (ikon: string) => `/suslar/fl/${ikon}.svg`;

/** Şablonlar sayfasının rafları: her başlık tam bir rafta durur. `renk` site.css'teki `.raf-*` sınıfıdır. */
export interface Shelf { id: string; ad: string; metin: string; renk: string; sluglar: string[] }

export const SHELVES: Shelf[] = [
  {
    id: 'kime', ad: 'Kime hediye?', metin: 'Sevgiliye, anneye, babaya, arkadaşa.', renk: 'red',
    sluglar: ['sevgili-ve-cift', 'anneler', 'babalar', 'arkadaslik', 'aile', 'ogretmen', 'bebek', 'cocuk'],
  },
  {
    id: 'kutlama', ad: 'Ne kutluyorsunuz?', metin: 'Doğum günü, nişan, mezuniyet ya da bir teşekkür.', renk: 'sun',
    sluglar: ['dogum-gunu', 'yas-gunu', 'nisan-ve-dugun', 'mezuniyet-ve-okul', 'tebrik-ve-dilek', 'tesekkur', 'ozel-gunler', 'kis'],
  },
  {
    id: 'gulumseten', ad: 'Gülümsetsin', metin: 'Mesajlaşma ekranı, fiş, bulmaca ve şakalar.', renk: 'brand',
    sluglar: ['trend-ve-meme', 'komik-sozler', 'telefon-ekrani', 'penguen', 'cizgi-dostlar', 'oyun-dunyasi', 'kelime-oyunu', 'fis-ve-etiket', 'grafik-ve-gosterge'],
  },
  {
    id: 'size-ozel', ad: 'Size özel', metin: 'Adınız, fotoğrafınız, tarihiniz, şehriniz.', renk: 'orange',
    sluglar: ['fotografli', 'isim', 'bas-harf', 'takvim', 'gunler-ve-aylar', 'burclar', 'sehirler'],
  },
  {
    id: 'merak', ad: 'Merakınıza göre', metin: 'Takımınız, hobiniz, evcil dostunuz, kahveniz.', renk: 'pine',
    sluglar: ['taraftar', 'kahve-ve-cay', 'evcil-dost', 'spor', 'hobiler', 'gezi-ve-doga', 'retro-ve-poster', 'motivasyon', 'dini'],
  },
  {
    id: 'is', ad: 'İş için', metin: 'Meslek kupaları, ofis esprileri, logolu baskı.', renk: 'navy',
    sluglar: ['meslekler', 'ofis-ve-is', 'kurumsal'],
  },
];

export const shelfGroups = (shelf: Shelf): ShowcaseGroup[] => shelf.sluglar.flatMap((s) => showcaseGroup(s) ?? []);
export const shelfOf = (slug: string) => SHELVES.find((s) => s.sluglar.includes(slug));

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

/** Ürün sayfasındaki seçki kupa görseli değil tasarımın kendisini gösterir (`public/sablonlar/duz`). */
export const PRODUCT_STRIP = showcaseMix(['trend-ve-meme', 'dogum-gunu', 'sevgili-ve-cift', 'telefon-ekrani', 'kis', 'tesekkur', 'komik-sozler', 'anneler', 'ogretmen'], 4);
export const flatImage = (id: string) => `/sablonlar/duz/${id}.webp`;
/** Düz görselin boyu: ön yüzün baskı alanı ve çevresinde beyaz pay. */
export const FLAT_SIZE = { w: 560, h: 440 };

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
