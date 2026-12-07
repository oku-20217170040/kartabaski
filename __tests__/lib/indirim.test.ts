import {
  DEFAULT_TIERS, inversions, nextStep, nudge, parseTiers, priceLines, priceRows, rangeLabel, readDrafts, tiersFor, toDrafts, unitPriceAt,
} from '@/lib/indirim';

describe('adet indirimi', () => {
  it('standart kademeler: sahibin onayladığı Latte örneği (275₺)', () => {
    expect(priceRows(275, DEFAULT_TIERS).map((r) => [rangeLabel(r), r.percent, r.unit])).toEqual([
      ['1–4 adet', 0, 275], ['5–9 adet', 10, 248], ['10–14 adet', 18, 226], ['15–19 adet', 25, 206],
      ['20–29 adet', 30, 193], ['30–44 adet', 37, 173], ['45+ adet', 45, 151],
    ]);
    expect([4, 5, 44, 45, 500].map((q) => unitPriceAt(275, q, DEFAULT_TIERS))).toEqual([275, 248, 173, 151, 151]);
  });

  it('adet fiyatı tam liraya yuvarlanır', () => {
    expect(unitPriceAt(285, 5, DEFAULT_TIERS)).toBe(257);
  });

  it('ürün alanı yoksa standart, boş listeyse indirim yok', () => {
    expect(tiersFor({})).toBe(DEFAULT_TIERS);
    expect(tiersFor({ discountTiers: null })).toBe(DEFAULT_TIERS);
    expect(priceRows(300, tiersFor({ discountTiers: [] }))).toEqual([]);
  });

  it('TL indirimi; fiyatı sıfırlayan kademe yok sayılır', () => {
    expect(unitPriceAt(300, 10, [{ min: 10, kind: 'tl', value: 40 }])).toBe(260);
    expect(unitPriceAt(30, 10, [{ min: 10, kind: 'tl', value: 40 }])).toBe(30);
  });

  it('aynı ürünün satırları birlikte sayılır, farklı ürün sayılmaz', () => {
    const out = priceLines([
      { productId: 'a', qty: 3, unitPrice: 300 },
      { productId: 'a', qty: 2, unitPrice: 300 },
      { productId: 'b', qty: 4, unitPrice: 200 },
    ]);
    expect(out.map((l) => l.unitPrice)).toEqual([270, 270, 200]);
    expect(out.map((l) => l.listPrice)).toEqual([300, 300, 200]);
  });

  it('sonraki kademeyi söyler', () => {
    expect(nextStep(300, 3, DEFAULT_TIERS)).toMatchObject({ need: 2, unit: 270, percent: 10 });
    expect(nextStep(300, 45, DEFAULT_TIERS)).toBeNull();
  });

  it('az farkla fazlasının bedeli kargo farkını da sayar', () => {
    expect(nudge(300, 3, 3, DEFAULT_TIERS)).toMatchObject({ need: 2, extra: 450, shipExtra: 0 });
    expect(nudge(300, 14, 9, DEFAULT_TIERS)).toMatchObject({ need: 1, extra: -69, shipExtra: 31 });
    expect(nudge(300, 20, 40, DEFAULT_TIERS)?.shipExtra).toBeNull();
  });

  it('az alanın daha çok ödediği aralıkları bulur', () => {
    expect(inversions(275, DEFAULT_TIERS)).toEqual([
      { from: 14, to: 15, gap: 74 }, { from: 19, to: 20, gap: 54 }, { from: 27, to: 30, gap: 407 }, { from: 40, to: 45, gap: 817 },
    ]);
  });

  it('bozuk kayıtlı liste standarda döner', () => {
    expect(parseTiers([{ min: 1, kind: 'yuzde', value: 10 }])).toBeUndefined();
    expect(parseTiers([])).toEqual([]);
  });

  it('panel satırlarını doğrular ve sıralar', () => {
    expect(readDrafts([...toDrafts(DEFAULT_TIERS)].reverse(), 300)).toEqual({ tiers: DEFAULT_TIERS, error: null });
    expect(readDrafts([{ min: '5', kind: 'yuzde', value: '' }], 300).error).toMatch(/miktarını/);
    expect(readDrafts([{ min: '5', kind: 'yuzde', value: '30' }, { min: '20', kind: 'yuzde', value: '10' }], 300).error).toMatch(/pahalı/);
    expect(readDrafts([{ min: '5', kind: 'tl', value: '12,5' }], 300).tiers).toEqual([{ min: 5, kind: 'tl', value: 12.5 }]);
  });
});
