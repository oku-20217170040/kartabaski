// Gönderim hedefi kuralları (saf, testli).
import type { SocialPlatform } from '../social-types';
import { MAX_DENEME, type HedefDurum, type Paylasim } from './types';

/**
 * Hata sonrası hedefin durumu. Zaman aşımı ya da kopan bağlantıda gönderi yayınlanmış olabilir:
 * kendiliğinden yeniden denenmez (çift yayın olmasın). TikTok'un bekleyen taslak sınırı hata sayılmaz.
 */
export function hataDurumu(error: string): Extract<HedefDurum, 'hata' | 'belirsiz' | 'atlandi'> {
  if (/too_many_pending/i.test(error)) return 'atlandi';
  return /abort|timeout|timed out|fetch failed|ETIMEDOUT|ECONNRESET|socket|terminated/i.test(error) ? 'belirsiz' : 'hata';
}

/** Açık kanallardan en az birine hâlâ gönderilecek (ya da yarım kalışı çözülecek) bir şey var mı? */
export function gonderilebilir(item: Paylasim, platforms: SocialPlatform[]): boolean {
  return platforms.some((p) => {
    const t = item.targets[p];
    if (!t || t.status === 'gonderiliyor') return true;
    return (t.status === 'bekliyor' || t.status === 'hata') && (t.attempts ?? 0) < MAX_DENEME;
  });
}
