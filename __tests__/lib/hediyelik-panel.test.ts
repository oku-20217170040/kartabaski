import { filterGifts, marginPercent, sortGifts, summarize, type PanelGift } from '@/lib/hediyelik-panel';
import { adminGroupsFor, adminPageTitle, filterAdminLinks } from '@/lib/admin-nav';

const g = (o: Partial<PanelGift> & { id: string }): PanelGift => ({ title: 'Ürün', supplier: '', price: 100, active: true, ...o });

describe('hediyelik paneli', () => {
  it('kâr payı satış fiyatına göre; alış yoksa boş', () => {
    expect(marginPercent(249, 72)).toBe(71);
    expect(marginPercent(100, undefined)).toBeNull();
    expect(marginPercent(0, 50)).toBeNull();
  });

  it('özet yalnız satıştaki ürünlerin ortalama kârını ve bütün planlanan alımı verir', () => {
    const s = summarize([g({ id: 'a', price: 200, cost: 100, adet: 3 }), g({ id: 'b', price: 100, cost: 80, adet: 2, active: false }), g({ id: 'c' })]);
    expect(s).toEqual({ total: 3, onSale: 2, plannedBuy: 460, avgMargin: 50 });
  });

  it('arama harfsiz Türkçe bulur, süzgeçler çalışır', () => {
    const list = [g({ id: 'a', title: 'Işıklı kar küresi', supplier: 'Dinç' }), g({ id: 'b', title: 'Mum', active: false, adet: 2 })];
    expect(filterGifts(list, 'isikli kure', 'hepsi').map((x) => x.id)).toEqual(['a']);
    expect(filterGifts(list, 'dinc', 'hepsi').map((x) => x.id)).toEqual(['a']);
    expect(filterGifts(list, '', 'degil').map((x) => x.id)).toEqual(['b']);
    expect(filterGifts(list, '', 'az').map((x) => x.id)).toEqual(['b']);
  });

  it('satıştakiler önce gelir', () => {
    expect(sortGifts([g({ id: 'x', title: 'A', active: false }), g({ id: 'y', title: 'B' })]).map((x) => x.id)).toEqual(['y', 'x']);
  });
});

describe('deneme menüsü', () => {
  it('Hediyelik yalnız deneme tarayıcısında, Stok’un altında görünür', () => {
    const hrefs = (trial: boolean) => adminGroupsFor(trial).flatMap((x) => x.items).map((l) => l.href);
    expect(hrefs(false)).not.toContain('/admin/hediyelik');
    const on = hrefs(true);
    expect(on[on.indexOf('/admin/stok') + 1]).toBe('/admin/hediyelik');
    expect(filterAdminLinks('hediyelik')).toEqual([]);
    expect(filterAdminLinks('hediyelik', true).map((l) => l.href)).toEqual(['/admin/hediyelik']);
    expect(adminPageTitle('/admin/hediyelik')).toBe('Hediyelik');
  });
});

import { pickGifts } from '@/lib/hediyelik-vitrin';

describe('deneme açılışı', () => {
  const s = (id: string, title: string, price: number, active = true) => ({ id, title, price, images: [], active });
  it('küre, mum ve peluş seçilir; mumluk mum sayılmaz; en ucuz olan gelir', () => {
    const out = pickGifts([
      s('1', 'Müzikli büyük kar küresi', 799), s('2', 'Işıklı mini kar küresi', 249), s('3', 'Isıyla dönen metal mumluk (fil)', 379),
      s('4', 'Metal kutuda kokulu mum', 199), s('5', 'Capybara peluş anahtarlık', 149), s('6', 'Kabartmalı oyun kolu kupası', 99, false),
    ]);
    expect(out.map((x) => [x.kind, x.id])).toEqual([['kure', '2'], ['mum', '4'], ['pelus', '5']]);
  });
  it('benzer yazılı ürünler yanlış eşleşmez', () => {
    expect(pickGifts([s('1', 'Bahçe küreği', 50), s('2', 'Isıyla dönen metal mumluk (fil)', 379), s('3', 'Peluşlu yastık', 80)])).toEqual([]);
  });
  it('satışta olmayan ya da eşleşmeyen yoksa boş döner', () => {
    expect(pickGifts([s('1', 'Işıklı kar küresi', 100, false), s('2', 'Defter seti', 90)])).toEqual([]);
  });
});
