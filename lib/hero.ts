// Ana sayfanın açılış ekranı (hero) seçenekleri. Panelden seçilir (`settings/hero`); saf kurallar testlidir.
import type { MugModelId } from './mug3d';
import { HERO_MUGS } from './vitrin';
import type { Product } from '@/types';

export const HERO_VARIANTS = [
  { id: 'raf', name: 'Kaydırmalı raf', desc: 'Büyük dönen kupa; parmakla kaydırınca sıradaki gelir. Altta boy sırasıyla silüetler.' },
  { id: 'boy', name: 'Gerçek boy sırası', desc: 'Bütün kupalar gerçek oranlarıyla yan yana; dokunulan öne çıkar.' },
  { id: 'hepsi', name: 'Tek isim, bütün kupalar', desc: 'Yazılan isim bütün kupalarda aynı anda belirir.' },
  { id: 'latte', name: 'Klasik Latte fincanı', desc: 'Tek fincan, kulp rengiyle değişen zemin, yazı ve fotoğraf.' },
] as const;

export type HeroId = (typeof HERO_VARIANTS)[number]['id'];
export const DEFAULT_HERO: HeroId = 'raf';

export const isHeroId = (value: unknown): value is HeroId => HERO_VARIANTS.some((v) => v.id === value);
export const parseHero = (value: unknown): HeroId => (isHeroId(value) ? value : DEFAULT_HERO);

/** Yeni açılış ekranlarındaki bir kupa: katalog kaydının sayfaya giden küçük hali. */
export interface HeroKupa {
  slug: string;
  title: string;
  price: string;
  model: MugModelId;
  colors: string[];
  /** Sepet satırı için gereken alanlar. */
  product: Product;
}

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Zemin rengi: kupanın renginin vitrindeki karşılığı; yoksa sırayla bir kulp rengi. */
export function heroField(color: string | undefined, index: number): { field: string; onField: string } {
  const found = HERO_MUGS.find((m) => color && lower(m.color) === lower(color));
  const { field, onField } = found ?? HERO_MUGS[index % HERO_MUGS.length];
  return { field, onField };
}
