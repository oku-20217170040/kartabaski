// Küçük resimlerde boş fotoğraf yerlerini dolduran örnek çizimler (müşteriye baskı olarak gitmez).
import type { PhotoSource } from '../varliklar';

const svg = (body: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">${body}</svg>`,
)}`;

const person = (sky: string, shirt: string, skin: string, hair: string) => svg(
  `<rect width="120" height="120" fill="${sky}"/><circle cx="96" cy="24" r="13" fill="#FFF3C4"/>`
  + `<path d="M22 120c2-30 18-42 38-42s36 12 38 42z" fill="${shirt}"/><circle cx="60" cy="52" r="23" fill="${skin}"/>`
  + `<path d="M36 52c-2-22 10-31 24-31s27 9 24 31c-6-12-14-16-24-16s-19 5-24 16z" fill="${hair}"/>`
  + `<circle cx="52" cy="54" r="2.6" fill="#222"/><circle cx="68" cy="54" r="2.6" fill="#222"/><path d="M52 64q8 7 16 0" stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
);

const SAMPLES = [
  person('#7FC4E8', '#E4572E', '#F2C6A0', '#4A2E1F'),
  person('#F6B6C8', '#2B59C3', '#D99B6C', '#1E1A19'),
  svg('<rect width="120" height="120" fill="#F7A63C"/><circle cx="60" cy="40" r="20" fill="#FFF1B8"/><path d="M0 120V82l34-30 28 28 22-20 36 32v28z" fill="#2E6F57"/><path d="M0 120V98l40-18 34 22 46-16v34z" fill="#1F4A3B"/>'),
  svg('<rect width="120" height="120" fill="#8ED6C4"/><path d="M24 54l6-34 22 20h16l22-20 6 34c4 8 6 14 6 22 0 22-18 34-42 34S18 98 18 76c0-8 2-14 6-22z" fill="#F08A3C"/><circle cx="44" cy="68" r="5" fill="#222"/><circle cx="76" cy="68" r="5" fill="#222"/><path d="M54 82h12l-6 7z" fill="#7A2E12"/>'),
];

/** `from` sırasından 8'e kadar olan fotoğraf yerleri için örnek kaynaklar. */
export const sampleSources = (from: number): PhotoSource[] => Array.from({ length: Math.max(0, 8 - from) }, (_, j) => {
  const n = from + j;
  return { n, key: `ornek-${n % SAMPLES.length}`, url: SAMPLES[n % SAMPLES.length] };
});
