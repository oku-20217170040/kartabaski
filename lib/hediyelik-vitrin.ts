// Deneme açılışındaki seçenekler: hediyelik adından hangi 3B modelin kullanılacağı (saf, testli).
import type { GiftSuggestion } from './hediyelik';
import type { GiftKind } from '@/components/mug3d/hediye-nesneler';

export type ShowcaseGift = GiftSuggestion & { kind: GiftKind };

const RULES: { kind: GiftKind; test: RegExp }[] = [
  { kind: 'kure', test: /(^|\s)k[uü]re(si|leri)?(\s|$|\))/i },
  // "mumluk" ayrı üründür; yalnız kokulu mum.
  { kind: 'mum', test: /(^|\s)mum(\s|$)/i },
  { kind: 'pelus', test: /(^|\s)pelu[sş](\s|$)/i },
];

/** Her tür için en ucuz satıştaki ürün; model sırası sabittir (küre, mum, peluş). */
export function pickGifts(gifts: GiftSuggestion[]): ShowcaseGift[] {
  const out: ShowcaseGift[] = [];
  for (const { kind, test } of RULES) {
    const found = gifts.filter((g) => g.active && test.test(g.title)).sort((a, b) => a.price - b.price)[0];
    if (found) out.push({ ...found, kind });
  }
  return out;
}
