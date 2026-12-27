import { borderWhiteRatio, isPlain } from '@/lib/paylasim/kapak';
import { colorImages, karuselSec, mixImages, stoklu, storyPick } from '@/lib/paylasim/sira';
import type { PaylasimUrun } from '@/lib/paylasim/types';

/** 24 bit BMP üretir: kenar `edge`, iç `inner` gri tonu. */
function bmp(w: number, h: number, edge: number, inner: number): Uint8Array {
  const row = Math.floor((24 * w + 31) / 32) * 4;
  const b = new Uint8Array(54 + row * h);
  const dv = new DataView(b.buffer);
  b[0] = 0x42; b[1] = 0x4d;
  dv.setUint32(10, 54, true); dv.setInt32(18, w, true); dv.setInt32(22, h, true); dv.setUint16(28, 24, true);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = x === 0 || y === 0 || x === w - 1 || y === h - 1 ? edge : inner;
    b.fill(v, 54 + y * row + x * 3, 54 + y * row + x * 3 + 3);
  }
  return b;
}

const urun = (id: string, createdAt: number, colors: [string, string[]][], images: string[] = []): PaylasimUrun => ({
  id, title: id, slug: id, category: 'Lüks Kupa', shortDesc: '', deliveryDays: 3, createdAt, images,
  colors: colors.map(([name, list]) => ({ name, images: list })), price: 250, indirim: true,
});

describe('kapak', () => {
  it('beyaz kenarlı görsel düz zemindir', () => {
    expect(borderWhiteRatio(bmp(8, 8, 250, 20))).toBe(1);
    expect(isPlain(bmp(8, 8, 120, 255))).toBe(false);
  });
  it('BMP olmayan veri hata verir', () => {
    expect(() => borderWhiteRatio(new Uint8Array(60))).toThrow('BMP');
  });
});

describe('görsel seçimi', () => {
  const u = urun('a', 1, [['Siyah', ['s1', 's2', 's3']], ['Mavi', ['m1', 'm2']]], ['ana']);
  it('karışık karusel temalı kapakla başlar, renkleri sırayla dolaşır, tekrar etmez', () => {
    const ids = mixImages(u, undefined, { ana: true, s1: true, s2: false }, {}, 5);
    expect(ids).toEqual(['s2', 's1', 'm1', 'm2', 's3']);
  });
  it('elle seçilen kapak geçerlidir', () => {
    expect(colorImages(u, 'Mavi', 'm2', {})).toEqual(['m2', 'm1']);
  });
});

describe('fotoğraf çeşitliliği', () => {
  const u = urun('a', 1, [['Siyah', ['s1', 's2', 's3']]]);
  const white = { s1: false, s2: false, s3: false };
  it('döngü başa dönünce kapak ve sıra değişir', () => {
    expect(colorImages(u, 'Siyah', undefined, white)).toEqual(['s1', 's2', 's3']);
    expect(colorImages(u, 'Siyah', undefined, white, { kapak: { s1: 5 } })).toEqual(['s2', 's1', 's3']);
    expect(colorImages(u, 'Siyah', undefined, white, { kapak: { s1: 5, s2: 6 }, gorsel: { s1: 6, s2: 6, s3: 6 } })[0]).toBe('s3');
  });
  it('aynı fotoğrafın ikinci yüklemesi karusele girmez', () => {
    const ozet = { s1: 'x', s2: 'x' };
    expect(colorImages(u, 'Siyah', undefined, white, { ozet })).toEqual(['s1', 's3']);
    expect(mixImages(u, undefined, white, { ozet })).toEqual(['s1', 's3']);
  });
  it('sığmayan fotoğraflar sonraki döngüde öne geçer', () => {
    expect(mixImages(u, undefined, white, { gorsel: { s1: 9, s2: 9 } }, 2)[0]).toBe('s3');
  });
});

describe('stoklu', () => {
  const u = urun('a', 1, [['Siyah', ['s1']], ['Kırmızı', ['r1']]], ['ana']);
  it('tükenen renk ve genel görseller düşer (büyük/küçük harf fark etmez)', () => {
    const r = stoklu(u, ['KIRMIZI'])!;
    expect(r.colors.map((c) => c.name)).toEqual(['Siyah']);
    expect(r.images).toEqual([]);
  });
  it('hepsi stoktaysa aynen kalır, hepsi tükendiyse ya da renksiz ürün tükendiyse null', () => {
    expect(stoklu(u, [])).toBe(u);
    expect(stoklu(u, ['Siyah', 'Kırmızı'])).toBeNull();
    expect(stoklu(urun('b', 1, [], ['x']), ['-'])).toBeNull();
  });
});

describe('karuselSec', () => {
  const a = urun('a', 1, [['Siyah', ['s1']], ['Mavi', ['m1']]]);
  const b = urun('b', 2, [['Sarı', ['y1']], ['Mor', ['p1']]]);
  const c = urun('c', 3, [], ['c1']);
  it('bütün ürünler dönmeden aynısı gelmez; sırası eşit olanlarda tek renk ve farklı renkler dönüşür', () => {
    const used: Record<string, number> = {};
    const picks: string[] = [];
    let before;
    for (let i = 1; i <= 6; i++) {
      before = karuselSec([a, b, c], used, before)!;
      used[before.color ? `${before.productId}:${before.color}` : before.productId] = i;
      picks.push(`${before.productId}${before.color ? ':' + before.color : ''}`);
    }
    expect(picks.slice(0, 3)).toEqual(['b', 'c', 'a']);
    expect(picks.slice(3).map((p) => p.split(':')[0])).toEqual(['b', 'c', 'a']);
    expect(picks[3]).toBe('b:Sarı');
  });
  it('ürün yoksa null', () => {
    expect(karuselSec([], {})).toBeNull();
  });
});

describe('storyPick', () => {
  const a = urun('a', 1, [['Siyah', ['s1', 's2']]]);
  const b = urun('b', 2, [['Sarı', ['y1']]]);
  const white = { s1: false, s2: false, y1: false };
  it('en uzun süredir paylaşılmayan ürün ve görsel', () => {
    expect(storyPick([a, b], { s1: 5 }, { b: 10, a: 1 }, white)).toEqual({ productId: 'a', imageId: 's2' });
  });
  it('düz beyaz ya da ölçülmemiş fotoğraf hikâyeye girmez', () => {
    expect(storyPick([a, b], {}, {}, { s1: true, y1: false })).toEqual({ productId: 'b', imageId: 'y1' });
    expect(storyPick([a], {}, {}, {})).toBeNull();
  });
});
