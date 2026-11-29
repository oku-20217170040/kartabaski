import type { Counts } from './analytics-types';

/** Sepete gitmek, yalnız denenmekten daha değerlidir. */
const CART_WEIGHT = 5;
/** Tek bir deneme "popüler" saymaz. */
const MIN_SCORE = 3;

/** Şablonları ilgi puanına göre sıralar. */
export function rankTemplates({ tpl, tplc }: { tpl: Counts; tplc: Counts }, limit = 24): string[] {
  const score = new Map<string, number>(Object.entries(tpl));
  for (const [id, n] of Object.entries(tplc)) score.set(id, (score.get(id) ?? 0) + n * CART_WEIGHT);
  return Array.from(score).filter(([, n]) => n >= MIN_SCORE).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([id]) => id);
}
