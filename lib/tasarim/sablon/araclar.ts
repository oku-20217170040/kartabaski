// Şablon yazarken kullanılan kısaltmalar. Konumlar baskı alanına orandır: x genişliğe, y ve boy yüksekliğe.
// Alan yaklaşık 1,5:1'dir; bir yazının genişliği kabaca harf sayısı × boy / 3 (genişlik oranı) olur.
import {
  Layer, PatternLayer, PhotoLayer, ShapeSet, TextLayer, patternLayer, photoLayer, shapeLayer, textLayer,
} from '../model';

export interface Names { ad: string; es: string }

export interface Template {
  id: string;
  ad: string;
  grup: string;
  /** Aramada bulunması için ek sözcükler. */
  etiket?: string;
  /** İsim yazılmadığında görünen örnek isimler. */
  ornek?: [string, string?];
  /** Her çağrıda yeni kimlikli katmanlar. Yazılarda {ad} {AD} {es} {ES} {h} {eh} yer tutucuları olabilir. */
  make: (names: Names) => Layer[];
}

export const C = {
  siyah: '#17171A', beyaz: '#FFFFFF', gri: '#6B6B73', acikGri: '#C9C9C4', lacivert: '#1B2257', mavi: '#1D47C4', gok: '#1D9BD8',
  buz: '#A8DCF0', turkuaz: '#0F9D8F', nane: '#9ED9CC', yesil: '#2E8B3D', koyu: '#17493C', cimen: '#8CC63F', sari: '#F2B200', limon: '#FFDD55',
  altin: '#B8860B', sis: '#EDEDF0', cam: '#23232A', koyuGri: '#4A4A52', turuncu: '#F26A1B', mercan: '#F2765A', kirmizi: '#CF3128', bordo: '#7A1226', pembe: '#E0306E', toz: '#F28FAE',
  seker: '#F9C6D4', mor: '#6A2C91', lila: '#9C7FD1', lavanta: '#CDBBEF', kahve: '#6B4226', sutlu: '#B98A5E', bej: '#EAD7B7',
};

type Opt<T> = Partial<Omit<T, 'kind' | 'id'>>;

/** Yazı. */
export const t = (text: string, font: string, x: number, y: number, s: number, color: string = C.siyah, o: Opt<TextLayer> = {}): Layer =>
  textLayer({ text, font, x, y, s, color, ...o });
/** Renkli çizim (Fluent). */
export const e = (name: string, x: number, y: number, s: number, r = 0): Layer => shapeLayer('fl', name, { x, y, s, r });
/** Tek renk simge (Phosphor). */
export const i = (name: string, x: number, y: number, s: number, color: string = C.siyah, r = 0): Layer => shapeLayer('ph', name, { x, y, s, color, r });
/** Boyanabilir şekil; `wide` genişlik / yükseklik. */
export const k = (name: string, x: number, y: number, s: number, color: string, wide = 1, r = 0): Layer =>
  shapeLayer('kt', name, { x, y, s, color, r, ...(wide !== 1 ? { wide } : {}) });
/** Fotoğraf yeri; sırası şablondaki yazılışına göredir. */
export const foto = (n: number, x: number, y: number, s: number, o: Opt<PhotoLayer> = {}): Layer => photoLayer(n, { x, y, s, crop: 1, ...o });
/** Tekrarlı süs deseni. */
export const desen = (set: ShapeSet, name: string, color: string, opacity = 0.3, s = 0.24, o: Opt<PatternLayer> = {}): Layer =>
  patternLayer({ set, name, color, opacity, s, ...o });
/** Tekrarlı yazı deseni. */
export const yaziDesen = (text: string, font: string, color: string, opacity = 0.2, s = 0.22, o: Opt<PatternLayer> = {}): Layer =>
  patternLayer({ text, font, color, opacity, s, ...o });

const upper = (v: string) => v.toLocaleUpperCase('tr-TR');

export function fillNames(text: string, n: Names): string {
  return text
    .replace(/\{ad\}/g, n.ad)
    .replace(/\{AD\}/g, upper(n.ad))
    .replace(/\{es\}/g, n.es)
    .replace(/\{ES\}/g, upper(n.es))
    .replace(/\{h\}/g, upper(Array.from(n.ad)[0] ?? ''))
    .replace(/\{eh\}/g, upper(Array.from(n.es)[0] ?? ''));
}

/** Bir kategorinin şablonlarını sırayla kimliklendirir. */
export function group(grup: string, slug: string, list: Omit<Template, 'grup' | 'id'>[]): Template[] {
  return list.map((tpl, n) => ({ ...tpl, grup, id: `${slug}-${n + 1}` }));
}
