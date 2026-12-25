import { readFileSync } from 'fs';
import { join } from 'path';
import { MUG_MODELS, REAL_SIZES, fitToSize, handleFile, mugModelFor, mugPalette, printGround, printSize } from '@/lib/mug3d';
import { printWidthMm } from '@/lib/tasarim/netlik';
import { contentBounds } from '@/lib/trim';

describe('mugModelFor', () => {
  it.each([
    ['Lüks Kupa — Kişiye Özel Baskı', 'luks'],
    ['Luks Kupa', 'luks'],
    ['Pro Kupa — Kişiye Özel Baskı', 'pro'],
    ['Seramik Kahve Fincanı - Kişiye Özel Baskı', 'seramik'],
    ['Sihirli Kupa', 'sihirli'],
    ['Kalp Kulplu Sihirli Kupa', 'kalp'],
    ['KALP KULPLU BÜYÜK KUPA', 'kalpbuyuk'],
    ['ŞEFFAF CAM KUPA', 'cam'],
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
    ['ELİTE KUPA', 'elite'],
    ['SERAMİK TERMOS TİPİ KUPA', 'termos'],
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

describe('cam kupa', () => {
  it('camda baskının zemini boyanmaz, seramikte kupanın rengidir', () => {
    expect(printGround(mugPalette(MUG_MODELS.cam))).toBeUndefined();
    expect(printGround(mugPalette(MUG_MODELS.cam, 'Transparan'))).toBeUndefined();
    const white = mugPalette(MUG_MODELS.kalpbuyuk);
    expect(printGround(white)).toBe(white.body);
  });
});

describe('printSize', () => {
  it('yay uzunluğu ile yükseklik oranını korur', () => {
    const model = MUG_MODELS.luks;
    const { width, height } = printSize(model, 1000);
    expect(width / height).toBeCloseTo((model.radius * model.print.angle) / model.print.height, 2);
  });
});

describe('kayıtlı tasarımların baskı alanı', () => {
  // Siparişlerdeki konumlar baskı alanına oranlıdır: bu sayılar değişirse eski tasarımlar kayar.
  it.each([
    ['luks', 0.8125, 0.4688, 2.5],
    ['kahve', 0.5625, 0.3438, 2.5],
    ['latte', 0.7296, 0.5177, 2.5],
    ['pro', 0.6875, 0.7875, 2.5],
    ['seramik', 0.7204, 0.5223, 2.5],
    ['buyuk', 1.0625, 0.5938, 2.5],
    ['sihirli', 1.0625, 0.5938, 2.5],
    ['tabakli', 0.9491, 0.526, 2.4074],
    ['porselen', 0.8284, 0.5022, 2.4286],
    ['motto', 0.625, 0.3815, 2.5],
    ['afilli', 0.8125, 0.4688, 2.5],
    ['elegance', 0.6126, 0.6101, 2.5714],
    ['bella', 0.9236, 0.6707, 2.5],
    ['takim', 0.9834, 0.5442, 2.3636],
    ['set', 0.9825, 0.5447, 2.3636],
    ['halka', 0.75, 0.4688, 2.5],
    ['karizma', 0.75, 0.7208, 2.5],
    ['emaye', 0.5556, 0.4444, 2.2222],
    ['elite', 0.75, 0.695, 2.5],
    ['termos', 0.75, 1.3825, 3.1875],
    ['kalp', 1.0625, 0.5938, 2.5],
    ['kalpbuyuk', 1.0625, 0.5938, 2.5],
    ['cam', 1.0625, 0.5938, 2.5],
  ] as const)('%s', (id, height, centerY, angle) => {
    const { print } = MUG_MODELS[id];
    expect(print.height).toBeCloseTo(height, 3);
    expect(print.centerY).toBeCloseTo(centerY, 3);
    expect(print.angle).toBeCloseTo(angle, 3);
  });
});

describe('Blender kulp dosyaları', () => {
  it.each(Object.values(MUG_MODELS))('$id: dosya var, parçalar boyanabilir adlarda', (m) => {
    const glb = readFileSync(join(process.cwd(), 'public', handleFile(m)));
    expect(glb.length).toBeLessThan(250_000);
    const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')) as { nodes: { name: string }[] };
    const names = json.nodes.map((n) => n.name.split('_')[0]);
    // Pro Kupa'nın kulbu bant çizgisinde ikiye ayrılır: üstü gövde, altı renkli.
    expect(names).toContain(m.id === 'pro' ? 'alt' : m.lid ? 'kapak' : 'tutamak');
    names.forEach((name) => expect(['boyun', 'tutamak', 'alt', 'kapak']).toContain(name));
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
