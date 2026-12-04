import { MUG_MODELS, REAL_SIZES, fitToSize, mugModelFor, mugPalette, printSize } from '@/lib/mug3d';
import { printWidthMm } from '@/lib/tasarim/netlik';
import { contentBounds } from '@/lib/trim';

describe('mugModelFor', () => {
  it.each([
    ['Lüks Kupa — Kişiye Özel Baskı', 'luks'],
    ['Luks Kupa', 'luks'],
    ['Pro Kupa — Kişiye Özel Baskı', 'pro'],
    ['Seramik Kahve Fincanı - Kişiye Özel Baskı', 'seramik'],
    ['Sihirli Kupa', 'sihirli'],
    ['TABAKLI KAHVE FİNCANI ', 'tabakli'],
    ['PORSELEN KAHVE FİNCANI ', 'porselen'],
    ['PORSELEN MOTTO FİNCAN', 'motto'],
    ['AFİLLİ PORSELEN KUPA', 'afilli'],
    ['Büyük Beyaz Kupa — Kişiye Özel Baskı', 'buyuk'],
    ['Latte Fincanı — Kişiye Özel Baskı', 'latte'],
    ['Kahve Fincanı — Kişiye Özel Baskı', 'kahve'],
    ['ELEGANCE BEYAZ KAHVE FİNCANI', 'elegance'],
    ['BELLA PORSELEN KUPA', 'bella'],
    ['KAHVE FİNCAN TAKIMI (T Kulplu)', 'takim'],
    ['KAHVE FİNCAN SETİ', 'set'],
    ['Halka Kulplu Kupa', 'halka'],
    ['Karizma Kupa', 'karizma'],
    ['EMAYE KUPA', 'emaye'],
  ])('%s → %s', (title, id) => {
    expect(mugModelFor(title)?.id).toBe(id);
  });

  it('modeli olmayan kupada null döner', () => {
    expect(mugModelFor('Termos Bardak')).toBeNull();
  });
});

describe('takım ve set renkleri', () => {
  it('kulp ve tabak boyanır, gövde beyaz kalır', () => {
    const c = mugPalette(MUG_MODELS.set, 'Kırmızı');
    expect([c.handle, c.saucer]).toEqual(['#E3231A', '#E3231A']);
    expect(c.body).not.toBe('#E3231A');
  });
});

describe('modeller', () => {
  it.each(Object.values(MUG_MODELS))('$id: baskı alanı gövdenin içinde, kulp ağzın altında', (m) => {
    const { centerY, height } = m.print;
    expect(centerY - height / 2).toBeGreaterThanOrEqual((m.band ?? m.base.rise));
    expect(centerY + height / 2).toBeLessThan(m.height - 0.05);
    for (const tube of m.tubes) {
      for (const [x, y] of tube.path) {
        expect(x).toBeGreaterThan(0.4);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(m.height);
      }
    }
  });
});

describe('mugPalette', () => {
  const { luks, pro, afilli, tabakli, kahve, sihirli } = MUG_MODELS;

  it('kulplu modelde gövde krem, kulp seçilen renktedir', () => {
    const red = mugPalette(luks, 'Kırmızı');
    expect(red.handle).not.toBe(red.body);
    expect(mugPalette(luks, 'KIRMIZI')).toEqual(red);
  });

  it('Beyaz ve bilinmeyen renkte her yer aynıdır', () => {
    const white = mugPalette(luks, 'Beyaz');
    expect(new Set([white.body, white.handle, white.band, white.saucer]).size).toBe(1);
    expect(mugPalette(luks, undefined)).toEqual(white);
  });

  it('renk modele göre doğru yere gider', () => {
    const band = mugPalette(pro, 'Mavi');
    expect(band.band).not.toBe(band.body);
    expect(band.handle).toBe(band.body);
    const accent = mugPalette(afilli, 'Mor');
    expect(accent.inner).toBe(accent.handle);
    expect(accent.handle).not.toBe(accent.body);
    const saucer = mugPalette(tabakli, 'Lacivert');
    expect(saucer.saucer).not.toBe(saucer.body);
    expect(saucer.handle).toBe(saucer.body);
  });

  it('pastel renkte kupanın tamamı boyalıdır', () => {
    const pastel = mugPalette(kahve, 'Pastel Mavi');
    expect(pastel.body).toBe(pastel.handle);
    expect(pastel.body).not.toBe(mugPalette(kahve, 'Beyaz').body);
  });

  it('Sihirli Kupa sıcakken beyazdır', () => {
    expect(mugPalette(sihirli, 'Siyah').body).toBe(mugPalette(luks, 'Beyaz').body);
  });
});

describe('gerçek ölçüler', () => {
  it.each(Object.entries(REAL_SIZES))('%s: boy / çap oranı tedarikçi ölçüsünde', (id, size) => {
    const m = MUG_MODELS[id as keyof typeof MUG_MODELS];
    expect(m.height).toBeCloseTo(size!.height / size!.diameter, 5);
    expect(m.size).toBe(size);
  });

  it('baskı alanı tedarikçi ebadında; yüz başına toplam enin yarısı', () => {
    const { afilli, emaye, elegance, motto } = MUG_MODELS;
    // Afilli: 6,5 × 20 cm, çap 8 cm.
    expect(afilli.print.height * 8).toBeCloseTo(6.5, 5);
    expect(printWidthMm(afilli)).toBeCloseTo(100, 5);
    expect(printWidthMm(emaye)).toBeCloseTo(100, 5);
    expect(motto.print.height * 8).toBeCloseTo(5, 5);
    expect(printWidthMm(elegance)).toBeCloseTo(90, 5);
    // Lüks: bayi açıklamasındaki 6,5 × 20 cm. Pro: 20 cm en, baskı renkli bandın üstünde.
    expect(MUG_MODELS.pro.print.centerY - MUG_MODELS.pro.print.height / 2).toBeGreaterThanOrEqual(MUG_MODELS.pro.band!);
    expect(MUG_MODELS.luks.print.height * 8).toBeCloseTo(6.5, 5);
    expect(printWidthMm(MUG_MODELS.pro)).toBeCloseTo(100, 5);
  });

  it('düz duvara sığmayan baskı kısaltılır, ölçüsü olmayan model aynı kalır', () => {
    const { bella } = MUG_MODELS;
    expect(bella.print.height * 8).toBeLessThan(8.5);
    expect(bella.print.centerY - bella.print.height / 2).toBeGreaterThanOrEqual(bella.base.rise);
    // Karizma: baskı siyah alt bandın üstünde kalır.
    const { karizma } = MUG_MODELS;
    expect(karizma.print.centerY - karizma.print.height / 2).toBeGreaterThanOrEqual(karizma.band!);
    expect(fitToSize(MUG_MODELS.luks, undefined)).toBe(MUG_MODELS.luks);
  });
});

describe('printSize', () => {
  it('yay uzunluğu ile yükseklik oranını korur', () => {
    const model = MUG_MODELS.luks;
    const { width, height } = printSize(model, 1000);
    expect(width / height).toBeCloseTo((model.radius * model.print.angle) / model.print.height, 2);
  });
});

describe('contentBounds', () => {
  const image = (width: number, height: number, ink: [number, number][]) => {
    const data = new Uint8ClampedArray(width * height * 4).fill(255);
    ink.forEach(([x, y]) => data.set([200, 80, 0, 255], (y * width + x) * 4));
    return data;
  };

  it('beyaz kenar payını atar', () => {
    expect(contentBounds(image(6, 5, [[2, 1], [4, 3]]), 6, 5)).toEqual({ x: 2, y: 1, width: 3, height: 3 });
  });

  /** Verilen dikdörtgeni tek renkle boyar. */
  const paint = (data: Uint8ClampedArray, width: number, [x0, y0, w, h]: number[], value: number) => {
    for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) data.set([value, value, value, 255], (y * width + x) * 4);
  };

  it('köşedeki soluk lekeyi yok sayar; koyu küçük noktayı korur', () => {
    const data = image(100, 100, []);
    paint(data, 100, [30, 60, 40, 30], 40);
    paint(data, 100, [0, 0, 3, 3], 228);
    expect(contentBounds(data, 100, 100)).toEqual({ x: 30, y: 60, width: 40, height: 30 });
    paint(data, 100, [0, 0, 3, 3], 40);
    expect(contentBounds(data, 100, 100)).toEqual({ x: 0, y: 0, width: 70, height: 90 });
  });

  it('büyük soluk bölüm tasarımın parçasıdır', () => {
    const data = image(100, 100, []);
    paint(data, 100, [30, 60, 40, 30], 40);
    paint(data, 100, [5, 5, 20, 20], 228);
    expect(contentBounds(data, 100, 100)).toEqual({ x: 5, y: 5, width: 65, height: 85 });
  });

  it('boş görselde null döner', () => {
    expect(contentBounds(image(3, 3, []), 3, 3)).toBeNull();
    expect(contentBounds(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });
});
