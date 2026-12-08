import { ASSEMBLY_MS, assemblyAt } from '@/lib/termos-birlesme';

describe('termos birleşmesi', () => {
  it('parçalar ayrık başlar', () => {
    const start = assemblyAt(0);
    expect(start.sleeve).toBeLessThan(-1);
    expect(start.lid).toBeGreaterThan(0.5);
    // Kılıfın ağzı gövdenin tabanının altındadır (kılıf yüksekliği 0.98).
    expect(start.sleeve + 0.98).toBeLessThan(0);
  });

  it('süre sonunda her parça yerindedir', () => {
    for (const ms of [ASSEMBLY_MS, ASSEMBLY_MS + 5000]) {
      for (const value of Object.values(assemblyAt(ms))) expect(Math.abs(value)).toBe(0);
    }
  });

  it('vidalanırken iniş dönüşle orantılıdır', () => {
    const [a, b] = [assemblyAt(2200), assemblyAt(3000)];
    expect((a.lid - b.lid) / (a.spin - b.spin)).toBeCloseTo(a.lid / a.spin);
    expect(a.spin - b.spin).toBeGreaterThan(Math.PI);
  });

  it('kılıf yükselir, kapak yalnız alçalır', () => {
    let before = assemblyAt(0);
    for (let ms = 50; ms <= ASSEMBLY_MS; ms += 50) {
      const now = assemblyAt(ms);
      expect(now.sleeve).toBeGreaterThanOrEqual(before.sleeve);
      expect(now.lid).toBeLessThanOrEqual(before.lid);
      // Dönüş hep aynı yöndedir (sıkma yönü).
      expect(now.spin).toBeLessThanOrEqual(before.spin);
      before = now;
    }
  });
});
