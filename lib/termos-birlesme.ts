/**
 * Açılış ekranında termosun parçalarının birleşmesi: kılıf alttan geçer, kapak dönerek oturur, kupa yerine iner.
 * Uzunluklar model birimindedir (gövde çapı = 1), süre milisaniye.
 */
export const ASSEMBLY_MS = 4400;

/** Kapağın vida yolu: bu kadar dönerken bu kadar iner (diş adımı sabittir). */
const THREAD = { turn: Math.PI * 3.5, height: 0.11 };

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
/** Elle çevirme: yavaş başlar, sona doğru sıkışarak durur. */
const twist = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export function assemblyAt(ms: number): Assembly {
  // Kapak önce dönmeden ağza iner, diş tutunca saat yönünde (üstten bakışta) vidalanır.
  const screwed = twist(between(ms, 1850, 3700));
  return {
    lift: 0.5 * (1 - inOut(between(ms, 3800, ASSEMBLY_MS))),
    sleeve: -1.15 * (1 - inOut(between(ms, 350, 1350))),
    lid: THREAD.height * (1 - screwed) + 0.46 * (1 - inOut(between(ms, 900, 1850))),
    spin: THREAD.turn * (1 - screwed),
  };
}
