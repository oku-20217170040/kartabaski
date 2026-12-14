import { buildTracking } from '@/lib/siparis-takip';
import { onlyGifts, toSuggestion } from '@/lib/hediyelik';
import { GiftInputSchema, giftProductId, giftToProduct, isGiftId } from '@/lib/hediyelik';
import { lineHref } from '@/lib/configurator-lines';
import { productSoldOut, TEK } from '@/lib/stok';

const gift = { id: 'abc123', createdAt: 1, title: 'Dönen mumluk', description: '', price: 379, images: ['a'], active: true, note: 'tedarikçi', supplier: 'Satıcı', supplierUrl: 'https://ornek.com/u' };

describe('hediyelik', () => {
  it('sepet ürünü biçimi: indirimsiz, renksiz, kupalardan ayrı kimlik', () => {
    const p = giftToProduct(gift, true);
    expect(p.id).toBe('hed_abc123');
    expect(isGiftId(p.id)).toBe(true);
    expect(p.discountTiers).toEqual([]);
    expect(p.colors).toEqual([]);
    expect(p.active).toBe(true);
  });

  it('bölüm kapalıyken ya da ürün satışta değilken satılmaz', () => {
    expect(giftToProduct(gift, false).active).toBe(false);
    expect(giftToProduct({ ...gift, active: false }, true).active).toBe(false);
  });

  it('sepet satırı hediyelik sayfasına gider', () => {
    expect(lineHref('hed-abc123')).toBe('/hediyelik/abc123');
    expect(lineHref('elite-kupa')).toBe('/urun/elite-kupa');
  });

  it('fiyatsız ürün kaydedilmez', () => {
    expect(GiftInputSchema.safeParse({ ...gift, price: 0 }).success).toBe(false);
  });

  it('tedarik notu sepet ürününe geçmez', () => {
    expect(JSON.stringify(giftToProduct(gift, true))).not.toContain('tedarikçi');
  });

  it('satıcı bağlantısı yalnız https olur', () => {
    expect(GiftInputSchema.safeParse({ ...gift, supplierUrl: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('öneriye tedarik bilgisi girmez; yalnız hediyelik siparişte baskı aşaması yoktur', () => {
    expect(JSON.stringify(toSuggestion({ ...gift, id: 'a', createdAt: 0 }))).not.toContain('tedarikçi');
    const order = { status: 'yeni', createdAt: 1, items: [{ productId: 'hed_a' }] } as never;
    expect(buildTracking(order).steps.map((s) => s.label)).not.toContain('Baskı');
    expect(onlyGifts([{ productId: 'hed_a' }, { productId: 'kupa' }])).toBe(false);
  });

  it('stok bitince tükenir', () => {
    expect(productSoldOut([], [TEK])).toBe(true);
    expect(giftProductId('x')).toBe('hed_x');
  });
});
