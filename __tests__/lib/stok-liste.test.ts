import { colorState, matchColors, totalOf } from '@/app/admin/stok/liste';

const latte = {
  title: 'Latte Fincanı',
  colors: [
    { color: 'Sarı', adet: 5, bekleyen: 0 },
    { color: 'Siyah', adet: 2, esik: 3, bekleyen: 0 },
    { color: 'Beyaz', adet: 0, bekleyen: 0 },
    { color: 'Mor', bekleyen: 0 },
  ],
};
const names = (q: string, f: Parameters<typeof matchColors>[2]) => matchColors(latte, q, f).map((c) => c.color);

describe('stok sayfası listesi', () => {
  it('Türkçe harf yazmadan ürün ve renk bulunur', () => {
    expect(names('sari', 'hepsi')).toEqual(['Sarı']);
    expect(names('LATTE siyah', 'hepsi')).toEqual(['Siyah']);
    expect(names('fincani', 'hepsi')).toHaveLength(4);
    expect(names('pro', 'hepsi')).toEqual([]);
  });

  it('süzgeç duruma göre ayırır', () => {
    expect(latte.colors.map(colorState)).toEqual(['stokta', 'az', 'tukendi', 'sayimsiz']);
    expect(names('', 'stokta')).toEqual(['Sarı', 'Siyah']);
    expect(names('', 'az')).toEqual(['Siyah']);
    expect(names('', 'tukendi')).toEqual(['Beyaz']);
    expect(totalOf(latte)).toBe(7);
  });
});
