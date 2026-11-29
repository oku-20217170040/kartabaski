// Tekrar kullanılan yerleşim kalıpları. Her kalıp farklı yazı tipi, renk ve süslerle ayrı bir görünüm verir.
import type { Layer, PhotoShape, TextEffect } from '../model';
import { C, desen, e, foto, i, k, t } from './araclar';

interface Face { font: string; color: string; bold?: boolean; italic?: boolean; fx?: TextEffect; fxColor?: string }
const face = (f: Face) => ({ bold: f.bold, italic: f.italic, fx: f.fx, fxColor: f.fxColor });
const write = (text: string, f: Face, x: number, y: number, s: number, more: object = {}) => t(text, f.font, x, y, s, f.color, { ...face(f), ...more });

/** Üstte el yazısı, altta büyük söz, iki köşede çizim. */
export function ikiSatir(ust: string, alt: string, a: Face, b: Face, sus: string[] = []): Layer[] {
  const spots: [number, number, number, number][] = [[0.08, 0.24, 0.28, -12], [0.92, 0.74, 0.28, 10], [0.09, 0.76, 0.22, 8], [0.91, 0.22, 0.2, -8]];
  const pad = sus.length ? 0.62 : 0.92;
  return [
    write(ust, a, 0.5, 0.3, 0.2, { mw: pad }),
    write(alt, b, 0.5, 0.68, 0.34, { mw: pad }),
    ...sus.slice(0, 4).map((n, j) => e(n, ...spots[j])),
  ];
}

/** Solda büyük çizim, sağda iki üç satır. */
export function yanCizim(cizim: string, satirlar: [string, Face, number][], sagda = false): Layer[] {
  const x = sagda ? 0.32 : 0.68;
  const total = satirlar.reduce((n, [, , s]) => n + s * 1.25, 0);
  let y = 0.5 - total / 2;
  return [
    e(cizim, sagda ? 0.81 : 0.19, 0.5, 0.54, sagda ? 6 : -6),
    ...satirlar.map(([text, f, s]) => {
      const at = y + (s * 1.25) / 2;
      y += s * 1.25;
      return write(text, f, x, at, s, { mw: 0.56 });
    }),
  ];
}

/** Üstte çizim, altta bir iki satır. */
export function ustCizim(cizim: string, baslik: string, a: Face, altyazi?: string, b?: Face): Layer[] {
  return [
    e(cizim, 0.5, altyazi ? 0.26 : 0.32, altyazi ? 0.44 : 0.52),
    write(baslik, a, 0.5, altyazi ? 0.66 : 0.76, 0.22, { mw: 0.9 }),
    ...(altyazi ? [write(altyazi, b ?? a, 0.5, 0.88, 0.12, { mw: 0.86 })] : []),
  ];
}

/** Yuvarlak mühür: renkli daire içinde beyaz yaylı yazılar ve orta öğe. */
export function muhur(renk: string, ust: string, orta: string, alt: string, font = 'oswald', yanSus?: string): Layer[] {
  return [
    k('seal', 0.5, 0.5, 0.98, renk),
    k('ring', 0.5, 0.5, 0.76, C.beyaz),
    // Yaylı yazılar halkanın içinde kalmalı: noktalı harfler beyaz halkaya değerse okunmaz.
    t(ust, font, 0.5, 0.285, 0.088, C.beyaz, { curve: 52, mw: 0.35, bold: true }),
    t(orta, font, 0.5, 0.515, 0.22, C.beyaz, { mw: 0.42, bold: true }),
    // Plaka kodu gibi birkaç harf yaya dizilirse üst üste biner; düz ve büyük yazılır.
    alt.length > 4 ? t(alt, font, 0.5, 0.735, 0.078, C.beyaz, { curve: -40, mw: 0.35, bold: true }) : t(alt, font, 0.5, 0.74, 0.12, C.beyaz, { mw: 0.3, bold: true }),
    ...(yanSus ? [e(yanSus, 0.09, 0.5, 0.3, -10), e(yanSus, 0.91, 0.5, 0.3, 10)] : []),
  ];
}

/** Renkli bant içinde beyaz başlık; üstünde ve altında küçük satırlar. */
export function bant(renk: string, ust: string, baslik: string, alt: string, a: Face, font: string, sekil: 'band' | 'rounded' | 'ribbon' | 'banner' | 'pill' | 'tape' | 'ticket' = 'band', sus?: string): Layer[] {
  return [
    k(sekil, 0.5, 0.5, 0.36, renk, 3.7),
    t(baslik, font, 0.5, sekil === 'banner' ? 0.46 : 0.5, 0.21, C.beyaz, { mw: 0.68, bold: true }),
    ...(ust ? [write(ust, a, 0.5, 0.18, 0.15, { mw: 0.84 })] : []),
    ...(alt ? [write(alt, a, 0.5, 0.83, 0.14, { mw: sus ? 0.68 : 0.84 })] : []),
    ...(sus ? [e(sus, 0.08, 0.17, 0.24, -12), e(sus, 0.92, 0.83, 0.24, 12)] : []),
  ];
}

/** Çerçeve içinde söz. */
export function cerceve(sekil: 'frame' | 'double-frame' | 'dashed-frame' | 'corners', renk: string, satirlar: [string, Face, number][], sus?: string): Layer[] {
  const total = satirlar.reduce((n, [, , s]) => n + s * 1.22, 0);
  let y = 0.5 - total / 2;
  return [
    k(sekil, 0.5, 0.5, 0.92, renk, 1.55),
    ...satirlar.map(([text, f, s]) => {
      const at = y + (s * 1.22) / 2;
      y += s * 1.22;
      return write(text, f, 0.5, at, s, { mw: 0.76 });
    }),
    ...(sus ? [e(sus, 0.1, 0.84, 0.24, -10)] : []),
  ];
}

/** Yukarı ve aşağı yaylar arasında çizim. */
export function yayli(ust: string, cizim: string, alt: string, a: Face, b: Face = a): Layer[] {
  return [
    write(ust, a, 0.5, 0.18, 0.15, { curve: 34, mw: 0.9 }),
    e(cizim, 0.5, 0.52, 0.42),
    write(alt, b, 0.5, 0.85, 0.13, { curve: -26, mw: 0.9 }),
  ];
}

/** Alt alta üç satırlık afiş. */
export function afis(a: [string, Face, number], b: [string, Face, number], c?: [string, Face, number], sus: [string, number, number, number][] = []): Layer[] {
  const rows = c ? [a, b, c] : [a, b];
  const total = rows.reduce((n, [, , s]) => n + s * 1.12, 0);
  let y = 0.5 - total / 2;
  return [
    ...rows.map(([text, f, s]) => {
      const at = y + (s * 1.12) / 2;
      y += s * 1.12;
      return write(text, f, 0.5, at, s, { mw: sus.length ? 0.64 : 0.92 });
    }),
    ...sus.map(([n, x, yy, s]) => e(n, x, yy, s)),
  ];
}

/** Büyük sayı ya da harf, yanında açıklama. */
export function dev(buyuk: string, a: Face, ust: string, alt: string, b: Face, sus?: [string, string], mw = sus ? 0.6 : 0.7): Layer[] {
  return [
    write(ust, b, 0.5, 0.12, 0.13, { mw: 0.7 }),
    write(buyuk, a, 0.5, 0.52, 0.56, { mw }),
    write(alt, b, 0.5, 0.89, 0.13, { mw: 0.76 }),
    ...(sus ? [e(sus[0], 0.1, 0.4, 0.34, -10), e(sus[1], 0.9, 0.58, 0.34, 10)] : []),
  ];
}

/** Uzun sözü sözcük sözcük en fazla üç satıra böler. */
export function satirla(text: string, genislik = 15): string {
  const target = Math.max(genislik, Math.ceil(text.length / 3));
  return text.split(' ').reduce<string[]>((rows, word) => {
    const last = rows[rows.length - 1];
    if (last !== undefined && (`${last} ${word}`.length <= target || rows.length === 3)) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
    return rows;
  }, []).join('\n');
}

/** Konuşma balonu içinde söz, altında konuşan. */
export function balon(renk: string, soz: string, kim: string, a: Face, cizim: string): Layer[] {
  return [
    k('bubble-line', 0.6, 0.45, 0.86, renk, 1.28),
    write(satirla(soz), a, 0.6, 0.37, soz.length > 30 ? 0.12 : 0.15, { mw: 0.56 }),
    e(cizim, 0.14, 0.74, 0.42),
    ...(kim ? [write(kim, a, 0.77, 0.93, 0.09, { mw: 0.4 })] : []),
  ];
}

/** Yükleme çubuğu şakası. */
export function yukleniyor(baslik: string, yuzde: number, alt: string, renk: string, cizim: string, font = 'press-start-2p'): Layer[] {
  const wide = 5;
  const width = (0.16 * wide) / 1.5;
  const full = width * (yuzde / 100);
  return [
    e(cizim, 0.5, 0.18, 0.3),
    t(baslik, font, 0.5, 0.42, 0.09, C.siyah, { mw: 0.86 }),
    k('pill', 0.5 - width / 2 + full / 2, 0.62, 0.11, renk, Math.max(1, (full * 1.5) / 0.11)),
    k('progress', 0.5, 0.62, 0.16, C.siyah, wide),
    t(`%${yuzde}`, font, 0.5, 0.79, font === 'press-start-2p' ? 0.09 : 0.13, renk, { mw: 0.4 }),
    t(alt, 'vt323', 0.5, 0.91, 0.12, C.gri, { mw: 0.92 }),
  ];
}

/** Sözlük maddesi. */
export function tanim(kelime: string, okunus: string, anlamlar: string[], renk: string, sus?: string): Layer[] {
  return [
    t(kelime, 'playfair-display', 0.4, 0.2, 0.24, renk, { bold: true, mw: 0.66 }),
    t(okunus, 'cormorant-garamond', 0.4, 0.39, 0.11, C.gri, { italic: true, mw: 0.66 }),
    k('line', 0.36, 0.49, 0.045, renk, 20),
    ...anlamlar.slice(0, 3).map((a, j) => t(a, 'lora', 0.46, 0.61 + j * 0.14, 0.095, C.siyah, { mw: 0.82 })),
    ...(sus ? [e(sus, 0.87, 0.24, 0.34, 8)] : []),
  ];
}

/** İşaretli yapılacaklar listesi. */
export function liste(baslik: string, maddeler: [string, boolean][], renk: string, sus: string, font = 'patrick-hand'): Layer[] {
  return [
    t(baslik, 'caveat-brush', 0.4, 0.16, 0.19, renk, { mw: 0.7 }),
    ...maddeler.slice(0, 4).flatMap(([text, on], j) => {
      const y = 0.38 + j * 0.17;
      return [k(on ? 'checkbox-on' : 'checkbox', 0.1, y, 0.12, renk), t(text, font, 0.43, y, 0.13, C.siyah, { mw: 0.54 })];
    }),
    e(sus, 0.85, 0.5, 0.46, 8),
  ];
}

/** Uyarı levhası. */
export function uyari(baslik: string, satirlar: string[], cizim: string, renk: string = C.sari, yazi: string = C.siyah): Layer[] {
  return [
    k('band', 0.5, 0.18, 0.28, renk, 4.6),
    t(baslik, 'anton', 0.54, 0.18, 0.18, yazi, { mw: 0.56 }),
    e('warning', 0.15, 0.18, 0.22),
    ...satirlar.slice(0, 3).map((text, j) => t(text, 'oswald', 0.42, 0.48 + j * 0.17, 0.14, C.siyah, { bold: true, mw: 0.66 })),
    e(cizim, 0.87, 0.66, 0.46, 6),
  ];
}

/** Sertifika: defne dalı içinde ödül. */
export function odul(unvan: string, isim: string, alt: string, renk: string, cizim = 'trophy'): Layer[] {
  return [
    k('laurel', 0.5, 0.5, 0.98, renk, 1.5),
    e(cizim, 0.5, 0.18, 0.24),
    t(unvan, 'oswald', 0.5, 0.39, 0.13, C.siyah, { bold: true, mw: 0.56 }),
    t(isim, 'great-vibes', 0.5, 0.58, 0.22, renk, { mw: 0.56 }),
    t(alt, 'montserrat', 0.5, 0.76, 0.075, C.gri, { bold: true, mw: 0.4 }),
  ];
}

/** Yan yana renkli harf kutuları (kutucuk oyunu gibi). */
export function kutular(kelime: string, renkler: string[], y = 0.5, boy = 0.3, font = 'baloo-2'): Layer[] {
  const letters = Array.from(kelime.toLocaleUpperCase('tr-TR').replace(/\s+/g, '')).slice(0, 9);
  const size = Math.min(boy, (0.94 * 1.5) / (letters.length * 1.1));
  const step = (size * 1.1) / 1.5;
  const start = 0.5 - (step * (letters.length - 1)) / 2;
  return letters.flatMap((letter, j) => {
    const x = start + step * j;
    const r = j % 2 ? 5 : -5;
    return [
      k('rounded', x, y, size, renkler[j % renkler.length], 1, r),
      t(letter, font, x, y, size * 0.72, C.beyaz, { bold: true, r }),
    ];
  });
}

/** Tekrarlı süs üstünde ortada etiket. */
export function etiket(set: 'ph' | 'fl' | 'kt', name: string, desenRenk: string, kutu: string, satirlar: [string, Face, number][], sekil: 'rounded' | 'circle' | 'ticket' | 'seal' | 'stamp' | 'blob' | 'cloud' | 'hexagon' = 'rounded'): Layer[] {
  const round = sekil === 'circle' || sekil === 'seal' || sekil === 'hexagon';
  const total = satirlar.reduce((n, [, , s]) => n + s * 1.2, 0);
  let y = 0.5 - total / 2;
  return [
    desen(set, name, desenRenk, set === 'fl' ? 0.55 : 0.4, 0.24),
    k(sekil, 0.5, 0.5, round ? 0.9 : 0.66, kutu, round ? 1 : 2.1),
    ...satirlar.map(([text, f, s]) => {
      const at = y + (s * 1.2) / 2;
      y += s * 1.2;
      return write(text, f, 0.5, at, s, { mw: round ? 0.5 : 0.72 });
    }),
  ];
}

/** Solda fotoğraf, sağda yazılar. */
export function fotoYan(shape: PhotoShape, kenar: string | undefined, satirlar: [string, Face, number][], sus?: string, sagda = false): Layer[] {
  const x = sagda ? 0.26 : 0.75;
  const total = satirlar.reduce((n, [, , s]) => n + s * 1.2, 0);
  let y = 0.5 - total / 2;
  return [
    foto(0, sagda ? 0.74 : 0.26, 0.5, 0.78, { shape, border: kenar }),
    ...satirlar.map(([text, f, s]) => {
      const at = y + (s * 1.2) / 2;
      y += s * 1.2;
      return write(text, f, x, at, s, { mw: 0.44 });
    }),
    ...(sus ? [e(sus, sagda ? 0.08 : 0.92, 0.14, 0.22, sagda ? -12 : 12)] : []),
  ];
}

/** Ortada fotoğraf, altında yazı. */
export function fotoOrta(shape: PhotoShape, kenar: string | undefined, yazi: string, f: Face, sus: [string, string] | [] = []): Layer[] {
  return [
    foto(0, 0.5, 0.39, 0.74, { shape, border: kenar }),
    write(yazi, f, 0.5, 0.89, 0.18, { mw: 0.9 }),
    ...(sus.length ? [e(sus[0]!, 0.13, 0.36, 0.3, -10), e(sus[1]!, 0.87, 0.36, 0.3, 10)] : []),
  ];
}

/** Simge deseni üstünde dev yazı. */
export function desenliSoz(simge: string, desenRenk: string, soz: string, f: Face, alt?: string): Layer[] {
  return [
    desen('ph', simge, desenRenk, 0.35, 0.22),
    write(soz, f, 0.5, alt ? 0.43 : 0.5, 0.36, { mw: 0.9 }),
    ...(alt ? [write(alt, { ...f, fx: undefined }, 0.5, 0.78, 0.13, { mw: 0.82 })] : []),
  ];
}

