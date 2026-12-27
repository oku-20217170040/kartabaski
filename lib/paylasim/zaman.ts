import { DAY_MS, trDayKey, trHour, trTime } from '../tr-time';

export function slotTimes(times: string[], now: number, days: number): number[] {
  const out: number[] = [];
  for (let d = 0; d < days; d++) {
    const day = trDayKey(now + d * DAY_MS);
    for (const t of times) {
      const [h, m] = t.split(':').map(Number);
      const at = trTime(day, h, m);
      if (at > now) out.push(at);
    }
  }
  return out.sort((a, b) => a - b);
}

export const isDue = (at: number, now: number) => at <= now && trDayKey(at) === trDayKey(now);
export const isMissed = (at: number, now: number) => at <= now && trDayKey(at) !== trDayKey(now);

/** Elle seçilen paylaşım saati: ileride, en fazla 30 gün sonra ve zamanlayıcının çalıştığı saatlerde (07:00–23:30 TSİ; son tur 00:00'dadır, sonrası ertesi güne kalıp düşer). */
export function saatHatasi(at: number, now: number): string | null {
  if (!Number.isFinite(at) || at <= now) return 'İleri bir tarih ve saat seçin.';
  if (at > now + 30 * DAY_MS) return 'En fazla 30 gün sonrasını seçebilirsiniz.';
  if (trHour(at) < 7 || at > trTime(trDayKey(at), 23, 30)) return 'Paylaşımlar 07:00 ile 23:30 arasında yapılır.';
  return null;
}
