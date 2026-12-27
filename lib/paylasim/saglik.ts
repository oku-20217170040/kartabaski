// Sağlık alarmı (saf, testli): canlıdayken paylaşım durduysa yöneticiye günde bir kez haber verilir.
import { trDayKey, trHour } from '../tr-time';
import type { Ayar } from './types';

export const SESSIZ_SINIR = 26 * 3600000;

/** `sonYayin`: en son başarılı gönderi (canlıya alındığında o an yazılır). */
export function saglikUyarisi(g: { ayar: Ayar; now: number; sonYayin?: number; uyariGunu?: string }): string | null {
  const { ayar, now, sonYayin, uyariGunu } = g;
  if (ayar.mode !== 'canli' || ayar.paused || !sonYayin) return null;
  if (!Object.values(ayar.kinds).some(Boolean)) return null;
  // Gece rahatsız edilmez.
  if (now - sonYayin < SESSIZ_SINIR || uyariGunu === trDayKey(now) || trHour(now) < 9) return null;
  const saat = Math.floor((now - sonYayin) / 3600000);
  return `${saat} saattir hiçbir paylaşım yayınlanmadı. Sırayı ve kanal bağlantılarını kontrol edin.`;
}
