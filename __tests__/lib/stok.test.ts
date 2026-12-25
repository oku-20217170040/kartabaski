import {
  TEK, applyChange, colorSoldOut, isLow, matchRows, parseStockCommand, pendingUnits, productSoldOut, soldOutLast, soldOutMap, stageEffect, stockLines,
} from '@/lib/stok';

describe('stok kuralları', () => {
  it('baskıya ilk geçişte düşer, basılmış işi yeniden düşmez', () => {
    expect(stageEffect('tasarim', 'baski', false)).toBe('dus');
    expect(stageEffect('yeni', 'kargoda', false)).toBe('dus');
    // Kayıt yoksa (önceki deneme yarım kaldıysa) sonraki adım tamamlar.
    expect(stageEffect('baski', 'paketleme', false)).toBe('dus');
    expect(stageEffect('paketleme', 'teslim', true)).toBeNull();
  });

  it('baskı öncesine geri alınınca ekler, iptal eklemez', () => {
    expect(stageEffect('baski', 'tasarim', true)).toBe('geri');
    expect(stageEffect('paketleme', 'iptal', true)).toBeNull();
    expect(stageEffect('iptal', 'yeni', true)).toBeNull();
    expect(stageEffect('yeni', 'iptal', false)).toBeNull();
  });

  it('aynı ürün ve rengi toplar, ürünsüz kalemi atlar', () => {
    const items = [{ productId: 'a', color: 'Siyah', qty: 2 }, { productId: 'a', color: 'Siyah', qty: 3 }, { productId: 'b', qty: 1 }, { qty: 9 }];
    expect(stockLines(items)).toEqual([{ productId: 'a', color: 'Siyah', qty: 5 }, { productId: 'b', color: TEK, qty: 1 }]);
  });

  it('bekleyen adetleri düşerek tükeneni bulur; takip edilmeyen satışta kalır', () => {
    const stock = { a: { Siyah: { adet: 3 }, 'Kırmızı': { adet: 4 } }, b: { [TEK]: { adet: 0 } } };
    const pending = pendingUnits([{ items: [{ productId: 'a', color: 'Siyah', qty: 3 }] }]);
    const out = soldOutMap(stock, pending);
    expect(out).toEqual({ a: ['Siyah'], b: [TEK] });
    expect(colorSoldOut(out.a, 'Siyah')).toBe(true);
    expect(colorSoldOut(out.a, 'Beyaz')).toBe(false);
    expect(productSoldOut(['Siyah', 'Kırmızı'], out.a)).toBe(false);
    expect(productSoldOut(['Siyah'], out.a)).toBe(true);
    expect(productSoldOut([], out.b)).toBe(true);
    expect(productSoldOut([], undefined)).toBe(false);
  });

  it('sınır yoksa uyarmaz', () => {
    expect(isLow({ adet: 0 })).toBe(false);
    expect(isLow({ adet: 8, esik: 5 }, 3)).toBe(true);
    expect(isLow({ adet: 9, esik: 5 }, 3)).toBe(false);
  });

  it('elle giriş eksiye düşmez', () => {
    expect(applyChange(2, 'ekle', 10)).toBe(12);
    expect(applyChange(2, 'azalt', 10)).toBe(0);
    expect(applyChange(2, 'say', 7)).toBe(7);
  });

  it('bot komutunu okur ve satırı Türkçe harflerle bulur', () => {
    expect(parseStockCommand('latte kırmızı 12')).toEqual({ words: ['latte', 'kırmızı'], qty: 12 });
    expect(parseStockCommand('12')).toBeNull();
    expect(parseStockCommand('latte kırmızı')).toBeNull();
    const rows = [{ productId: 'a', color: 'Kırmızı', title: 'Latte Fincanı' }, { productId: 'a', color: 'Siyah', title: 'Latte Fincanı' }];
    expect(matchRows(rows, ['LATTE', 'KIRMIZI'])).toEqual([rows[0]]);
    expect(matchRows(rows, ['latte'])).toHaveLength(2);
    const green = [{ productId: 'b', color: 'Yeşil', title: 'Lüks Kupa' }, { productId: 'b', color: 'Koyu Yeşil', title: 'Lüks Kupa' }];
    expect(matchRows(green, ['lüks', 'yeşil'])).toEqual([green[0]]);
    expect(matchRows(green, ['lüks', 'koyu', 'yeşil'])).toEqual([green[1]]);
  });
});

describe('soldOutLast', () => {
  const list = [
    { id: 'a', colors: [{ name: 'Mavi' }, { name: 'Sarı' }] },
    { id: 'b', colors: [] },
    { id: 'c' },
    { id: 'd', colors: [{ name: 'Mavi' }] },
  ];
  it('bütün renkleri tükenen ve renksiz tükenen sona gider, sıra korunur', () => {
    expect(soldOutLast(list, { a: ['Mavi', 'Sarı'], b: ['-'] }).map((p) => p.id)).toEqual(['c', 'd', 'a', 'b']);
  });
  it('tek rengi kalan ürün yerinde kalır; bilgi yoksa sıra değişmez', () => {
    expect(soldOutLast(list, { a: ['Mavi'] }).map((p) => p.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(soldOutLast(list, {})).toEqual(list);
  });
});
