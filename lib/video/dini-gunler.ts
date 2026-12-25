// Mübarek günler: Diyanet takvimi (2027). Kandil gecesi, yazılan günün akşamıdır. 2028 takvimi açıklanınca eklenir.
export type DiniGun = 'cuma' | 'uc-aylar' | 'regaib' | 'mirac' | 'berat' | 'ramazan' | 'kadir' | 'ramazan-bayrami' | 'arefe' | 'kurban-bayrami' | 'hicri' | 'asure' | 'mevlid';

export interface TakvimGunu { gun: DiniGun; ad: string; bas: string; son?: string }
export const TAKVIM: TakvimGunu[] = [
  { gun: 'mirac', ad: 'Miraç Kandili', bas: '2027-01-04' },
  { gun: 'berat', ad: 'Berat Kandili', bas: '2027-01-22' },
  { gun: 'ramazan', ad: 'Ramazan', bas: '2027-02-08', son: '2027-03-08' },
  { gun: 'kadir', ad: 'Kadir Gecesi', bas: '2027-03-05' },
  { gun: 'ramazan-bayrami', ad: 'Ramazan Bayramı', bas: '2027-03-09', son: '2027-03-11' },
  { gun: 'arefe', ad: 'Kurban arefesi', bas: '2027-05-15' },
  { gun: 'kurban-bayrami', ad: 'Kurban Bayramı', bas: '2027-05-16', son: '2027-05-19' },
  { gun: 'hicri', ad: 'Muharrem ayının ilk günü', bas: '2027-06-06' },
  { gun: 'asure', ad: 'Aşure Günü', bas: '2027-06-15' },
  { gun: 'mevlid', ad: 'Mevlid Kandili', bas: '2027-08-13' },
  { gun: 'uc-aylar', ad: 'Üç ayların başlangıcı', bas: '2027-11-29' },
  { gun: 'regaib', ad: 'Regaib Kandili', bas: '2027-12-02' },
  { gun: 'mirac', ad: 'Miraç Kandili', bas: '2027-12-24' },
];

const DAY = 86_400_000;
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
/** İstanbul takvim günü. */
export const today = (now: number) => new Date(now + 3 * 3_600_000).toISOString().slice(0, 10);

export interface Yaklasan extends TakvimGunu { /** 0: bugün ya da sürüyor. */ kalan: number }

/** Süren ve `within` gün içinde gelecek günler, yakından uzağa; en az `least` tane. Gelecek cuma her zaman listededir. */
export function upcoming(now: number, within = 45, least = 2): Yaklasan[] {
  const t = day(today(now));
  const rest = TAKVIM.filter((g) => day(g.son ?? g.bas) >= t)
    .map((g) => ({ ...g, kalan: Math.max(0, Math.round((day(g.bas) - t) / DAY)) }))
    .filter((g, i) => g.kalan <= within || i < least);
  const wait = (5 - new Date(t).getUTCDay() + 7) % 7;
  const cuma: Yaklasan = { gun: 'cuma', ad: 'Cuma', bas: new Date(t + wait * DAY).toISOString().slice(0, 10), kalan: wait };
  return [cuma, ...rest].sort((a, b) => a.kalan - b.kalan);
}

export const gunTarihi = (iso: string) => new Date(day(iso)).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const kalanYazi = (n: number) => (n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün kaldı`);
