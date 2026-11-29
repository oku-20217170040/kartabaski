// Ana sayfa vitrinindeki hazır yazı stilleri: ziyaretçinin yazısı süslü bir düzende (testli).
// Katmanlar tasarım ekranındakiyle aynı biçimdedir; sepet, tasarım ekranı ve baskı dosyası aynen çizer.
// Ana sayfa hafif kalsın diye şablon kataloğu ve yazı tipi listesi içe aktarılmaz.
import { toLines } from './mug-print';
import type { Assets } from './tasarim/ciz';
import { Layer, shapeLayer, textLayer } from './tasarim/model';
import { addFontFaces } from './tasarim/yazi-dosya';

export const DECORATED = ['kalp', 'kutlama', 'yilbasi'] as const;
export type DecoratedStyle = (typeof DECORATED)[number];
export type HeroStyle = 'duz' | 'el' | DecoratedStyle;

export const isDecorated = (s: unknown): s is DecoratedStyle => DECORATED.some((d) => d === s);

/** Her stilin yazı tipi (katalog kimliği, tek ağırlık) ve ekrandaki adı. */
export const STYLES: Record<DecoratedStyle, { name: string; font: string }> = {
  kalp: { name: 'Kalpli', font: 'pacifico' },
  kutlama: { name: 'Kutlama', font: 'luckiest-guy' },
  yilbasi: { name: 'Yılbaşı', font: 'berkshire-swash' },
};
const WEIGHT = 400;

const RED = '#B3201B';
const NAVY = '#1B2257';
const GOLD = '#E59500';
const GREEN = '#17493C';

const star = (x: number, y: number, s: number, r: number, color: string) => shapeLayer('kt', 'star', { x, y, s, r, color });
const heart = (x: number, y: number, s: number, r: number) => shapeLayer('kt', 'heart', { x, y, s, r, color: RED });
const glint = (x: number, y: number, s: number, color: string) => shapeLayer('kt', 'sparkle', { x, y, s, color });

/** Yazıyı en fazla üç satıra bölüp stilin süsleriyle dizer. `year`: yılbaşı stilinin altındaki yıl. */
export function styleLayers(style: DecoratedStyle, text: string, year: number): Layer[] {
  const lines = toLines(text);
  if (!lines.length) return [];
  const { font } = STYLES[style];
  const withYear = style === 'yilbasi';
  const room = withYear ? 0.52 : 0.62;
  const words = textLayer({
    text: lines.join('\n'), font,
    color: style === 'kalp' ? RED : style === 'kutlama' ? NAVY : GREEN,
    y: withYear ? 0.43 : 0.5,
    s: Math.min(0.3, room / (lines.length * 1.15)),
    mw: 0.66,
  });
  if (style === 'kalp') return [words, heart(0.11, 0.2, 0.24, -14), heart(0.89, 0.8, 0.24, 12), heart(0.86, 0.17, 0.11, 8), heart(0.14, 0.83, 0.11, -8)];
  if (style === 'kutlama') return [words, star(0.11, 0.2, 0.27, -12, GOLD), star(0.89, 0.2, 0.2, 14, RED), star(0.11, 0.82, 0.16, 10, RED), star(0.89, 0.8, 0.27, -8, GOLD)];
  return [
    words,
    textLayer({ text: String(year), font, color: RED, y: 0.85, s: 0.15, mw: 0.4 }),
    glint(0.11, 0.22, 0.26, RED), glint(0.89, 0.2, 0.18, GOLD), glint(0.13, 0.8, 0.17, GOLD), glint(0.89, 0.78, 0.26, RED),
  ];
}

/** Vitrin için çizim varlıkları. `ready` değişince yeni nesne üretilir ve kupa yeniden çizilir. */
export const heroAssets = (): Assets => ({
  font: (l) => ({ family: `'kt-${l.font}', sans-serif`, weight: WEIGHT, style: 'normal' }),
  photo: () => null,
  shape: () => null,
});

let loading: Promise<void> | null = null;

/** Stillerin yazı tiplerini indirir (bir kez); hata olursa yeniden denenebilir. */
export function loadStyleFonts(): Promise<void> {
  loading ??= Promise.all(DECORATED.map((d) => addFontFaces(STYLES[d].font, WEIGHT, 'normal'))).then(() => undefined);
  loading.catch(() => { loading = null; });
  return loading;
}
