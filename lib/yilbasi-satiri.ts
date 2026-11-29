// Ana sayfadaki yılbaşı satırı: yalnız kasım ve aralıkta (testli, saf).
import { TR_OFFSET_MS } from './tr-time';

export interface YilbasiSatiri {
  note: string;
  /** Yılbaşı stilinin kupaya yazdığı yıl. */
  year: number;
}

/** 2026 için yetişme önerisi (cuma). Başka yılda tarih yazılmaz. */
const ADVICE = { year: 2026, day: 18 };

export function yilbasiSatiri(now: number): YilbasiSatiri | null {
  const d = new Date(now + TR_OFFSET_MS);
  const month = d.getUTCMonth();
  if (month !== 10 && month !== 11) return null;
  const year = d.getUTCFullYear();
  const dated = year === ADVICE.year && (month === 10 || d.getUTCDate() <= ADVICE.day);
  return { note: dated ? `Sipariş için öneri: ${ADVICE.day} Aralık` : 'Hazır şablonlara bakın', year: year + 1 };
}
