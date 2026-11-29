// Ana sayfadaki kış satırı, kış vitrin stili ve kış şablonlarının paylaşım mevsimi (testli, saf).
import { TR_OFFSET_MS } from './tr-time';

export const KIS_NOTU = 'Hazır şablonlara bakın';

/** Kasımdan şubat sonuna kadar (Türkiye saatiyle). */
export const kisMevsimi = (now: number): boolean => [10, 11, 0, 1].includes(new Date(now + TR_OFFSET_MS).getUTCMonth());
