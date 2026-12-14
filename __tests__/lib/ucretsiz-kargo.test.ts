import { freeShippingLeft, isFreeShipping, shippingFee } from '@/lib/kargo';
import { amountDue } from '@/lib/odeme';
import { nudge } from '@/lib/indirim';

describe('ücretsiz kargo', () => {
  it('yalnız eşiği geçen 1–9 adetlik pakette', () => {
    expect(shippingFee(5, 1499, 1500)).toBe(89);
    expect(shippingFee(5, 1500, 1500)).toBe(0);
    expect(shippingFee(9, 3000, 1500)).toBe(0);
    expect(shippingFee(10, 3000, 1500)).toBe(120);
    expect(shippingFee(50, 9000, 1500)).toBeNull();
  });

  it('0 eşik kapatır', () => {
    expect(isFreeShipping(3, 10_000, 0)).toBe(false);
    expect(freeShippingLeft(3, 100, 0)).toBeNull();
  });

  it('kalan tutar', () => {
    expect(freeShippingLeft(3, 1320, 1500)).toBe(180);
    expect(freeShippingLeft(3, 1500, 1500)).toBeNull();
    expect(freeShippingLeft(12, 100, 1500)).toBeNull();
  });

  it('ücretsiz kargolu siparişte ödenecek tutar ürün toplamıdır', () => {
    expect(amountDue({ total: 1600, freeShipping: true })).toBe(1600);
    expect(amountDue({ total: 1600 })).toBeNull();
  });

  it('adet teşviki eşiği hesaba katar', () => {
    const tiers = [{ min: 5, kind: 'yuzde' as const, value: 10 }];
    // 4 × 375 = 1500 (ücretsiz) → 5 adette 1687,5: kargo değişmez.
    expect(nudge(375, 4, 4, tiers, { total: 1500, freeOver: 1500 })?.shipExtra).toBe(0);
  });
});
