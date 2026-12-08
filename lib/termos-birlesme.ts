/**
 * Açılış ekranında termosun parçalarının birleşmesi: kılıf alttan geçer, kapak dönerek oturur, kupa yerine iner.
 * Uzunluklar model birimindedir (gövde çapı = 1), süre milisaniye.
 */
export const ASSEMBLY_MS = 2700;

export interface Assembly {
  /** Gövdenin (ve üstündekilerin) yerden yüksekliği. */
  lift: number;
  /** Kılıfın gövdeye göre yeri (eksi: altında). */
  sleeve: number;
  /** Kapağın gövdeye göre yüksekliği. */
  lid: number;
  /** Kapağın kalan dönüşü (radyan). */
  spin: number;
}

const between = (ms: number, from: number, to: number) => Math.min(1, Math.max(0, (ms - from) / (to - from)));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;

export function assemblyAt(ms: number): Assembly {
  return {
    lift: 0.5 * (1 - inOut(between(ms, 2100, ASSEMBLY_MS))),
    sleeve: -1.15 * (1 - inOut(between(ms, 350, 1350))),
    // Kapak ağza yaklaşır, son kısımda döne döne vidalanır.
    lid: 0.48 * (1 - inOut(between(ms, 900, 1750))) + 0.09 * (1 - between(ms, 1500, 2250)),
    spin: -Math.PI * 3 * (1 - out(between(ms, 900, 2250))),
  };
}
