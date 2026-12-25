// Yalnız sayısal bölüm denenir; three.js'in modül sürümü Jest'te açılmadığı için yerine boş sınıflar konur.
jest.mock('three', () => { const Bos = class {}; return new Proxy({ __esModule: true }, { get: (o, k) => (k in o ? o[k as keyof typeof o] : Bos), has: () => true }); });
import { buildEnv, neutral } from '@/components/mug3d/yazilim';
import { ROOMS } from '@/components/mug3d/studyo';

// Grafik hızlandırması kapalı tarayıcıda kupayı işlemciyle çizen yol: ışığı ve renk eğrisi.
describe('yazılım çizici', () => {
  it('renk eğrisi koyuyu korur, parlağı taşırmaz', () => {
    expect(neutral(0, 0, 0).every((v) => Math.abs(v) < 1e-6)).toBe(true);
    const [r, g, b] = neutral(0.5, 0.2, 0.1);
    expect(r).toBeGreaterThan(g); expect(g).toBeGreaterThan(b);
    neutral(9, 6, 3).forEach((v) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); });
  });
  it.each(Object.entries(ROOMS))('%s odasının ışığı her yönde sonlu ve aydınlık', (_, room) => {
    const env = buildEnv(room);
    [env.sharp, env.rough, env.diffuse].forEach((map) => {
      expect(map.length).toBeGreaterThan(0);
      expect(map.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      expect(Math.max(...Array.from(map.slice(0, 4000)))).toBeGreaterThan(0);
    });
  });
});
