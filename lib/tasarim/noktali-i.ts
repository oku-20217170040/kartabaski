// Küçük harfi olmayan (ya da küçük büyük harf kullanan) bazı yazı tipleri "i" harfini noktasız çizer.
// Türkçede bu başka bir harftir ("İyi" → "IYI"). Böyle bir tipte "i" yerine noktalı "İ" basılır.
import type { FontSpec } from './ciz';

type Pixels = Uint8ClampedArray | null;

const INK = 128;
/** İki çizim arasında, mürekkebin bu oranından azı farklıysa aynı harf biçimidir. */
const SAME = 0.03;

/**
 * `render(harf)` harfin sabit noktadan çizilmiş piksellerini verir (RGBA).
 * "i", noktasız "ı" ya da büyük "I" ile aynı çiziliyorsa noktası yoktur.
 */
export function looksDotless(render: (letter: string) => Pixels): boolean {
  const small = render('i');
  if (!small) return false;
  let ink = 0;
  for (let a = 3; a < small.length; a += 4) if (small[a] > INK) ink += 1;
  if (!ink) return false;
  return ['ı', 'I'].some((letter) => {
    const other = render(letter);
    if (!other || other.length !== small.length) return false;
    let different = 0;
    for (let a = 3; a < small.length; a += 4) if (small[a] > INK !== other[a] > INK) different += 1;
    return different / ink < SAME;
  });
}

const known = new Map<string, boolean>();
let board: CanvasRenderingContext2D | null = null;
const BOX = 96;

function dotless({ family, weight, style }: FontSpec): boolean {
  if (typeof document === 'undefined' || !document.fonts?.forEach) return false;
  const name = family.split(',')[0].replace(/["']/g, '').trim();
  let loaded = 0;
  document.fonts.forEach((f) => { if (f.status === 'loaded' && f.family.replace(/["']/g, '') === name) loaded += 1; });
  // Tip inmeden bakılırsa yedek tip ölçülür; sonuç inen dosya sayısıyla birlikte saklanır.
  if (!loaded) return false;
  const key = `${name}|${weight}|${style}|${loaded}`;
  const hit = known.get(key);
  if (hit !== undefined) return hit;
  if (!board) {
    const canvas = document.createElement('canvas');
    canvas.width = BOX;
    canvas.height = BOX;
    board = canvas.getContext('2d', { willReadFrequently: true });
  }
  const c = board;
  const found = c ? looksDotless((letter) => {
    c.clearRect(0, 0, BOX, BOX);
    c.font = `${style === 'italic' ? 'italic ' : ''}${weight} 64px ${family}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(letter, BOX / 2, 76);
    return c.getImageData(0, 0, BOX, BOX).data;
  }) : false;
  known.set(key, found);
  return found;
}

/** Tuvale yazılacak metin: noktası olmayan tipte küçük "i" yerine "İ". */
export const printedText = (text: string, spec: FontSpec) => (text.includes('i') && dotless(spec) ? text.replace(/i/g, 'İ') : text);
