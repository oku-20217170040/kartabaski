// Gerçek teslim bilgisi: onay gününe iş günü eklenir. Uydurma geri sayım ya da stok yoktur.

/** Bu saatten sonraki onay ertesi iş gününe sayılır (İstanbul). */
export const APPROVAL_CUTOFF = 17;

/** Resmî tatiller (ay-gün) ve 2027 dini bayram günleri. Yeni yıl için bayram günleri eklenmeli. */
const FIXED = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];
const FEASTS = ['2027-03-09', '2027-03-10', '2027-03-11', '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'];

const DAY = 24 * 60 * 60 * 1000;
/** İstanbul saatini UTC alanlarından okunacak biçime çevirir (Türkiye hep UTC+3). */
const istanbul = (now: Date) => new Date(now.getTime() + 3 * 60 * 60 * 1000);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const isWorkday = (d: Date) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !FIXED.includes(iso(d).slice(5)) && !FEASTS.includes(iso(d));
const nextWorkday = (d: Date) => {
  let next = new Date(d.getTime() + DAY);
  while (!isWorkday(next)) next = new Date(next.getTime() + DAY);
  return next;
};
const midnight = (d: Date) => new Date(Date.parse(iso(d)));
const label = (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('tr-TR', { ...options, timeZone: 'UTC' }).format(d);

/** "Bugün onaylarsanız 10 Aralık Perşembe kargoda": `when` onay günü, `date` kargo günü. */
export function shipEstimate(now: Date, days: number): { when: string; date: string } {
  const local = istanbul(now);
  const today = midnight(local);
  const approval = isWorkday(today) && local.getUTCHours() < APPROVAL_CUTOFF ? today : nextWorkday(today);
  let ship = approval;
  for (let i = 0; i < Math.max(1, Math.floor(days)); i += 1) ship = nextWorkday(ship);
  const gap = Math.round((approval.getTime() - today.getTime()) / DAY);
  return {
    when: gap === 0 ? 'Bugün' : gap === 1 ? 'Yarın' : label(approval, { weekday: 'long' }),
    date: `${label(ship, { day: 'numeric', month: 'long' })} ${label(ship, { weekday: 'long' })}`,
  };
}

/** Bugünün onay saatine kalan dakika; tatilde ya da saat geçtiyse null. Gerçek süredir, her gün 17:00'de biter. */
export function cutoffLeft(now: Date): number | null {
  const local = istanbul(now);
  if (!isWorkday(midnight(local))) return null;
  const left = APPROVAL_CUTOFF * 60 - (local.getUTCHours() * 60 + local.getUTCMinutes());
  return left > 0 ? left : null;
}

/** Ayın n. pazarı (ay 0'dan). */
const nthSunday = (year: number, month: number, n: number) => {
  const first = new Date(Date.UTC(year, month, 1));
  return new Date(Date.UTC(year, month, 1 + ((7 - first.getUTCDay()) % 7) + 7 * (n - 1)));
};

/** Yaklaşan hediye günü (30 gün içinde). Yılbaşı sahiplerin isteğiyle yoktur. */
export function nearOccasion(now: Date): { name: string; days: number } | null {
  const today = midnight(istanbul(now));
  const year = today.getUTCFullYear();
  const all = [year, year + 1].flatMap((y) => [
    { name: 'Sevgililer Günü', at: new Date(Date.UTC(y, 1, 14)) },
    { name: 'Anneler Günü', at: nthSunday(y, 4, 2) },
    { name: 'Babalar Günü', at: nthSunday(y, 5, 3) },
    { name: 'Öğretmenler Günü', at: new Date(Date.UTC(y, 10, 24)) },
  ]);
  const found = all
    .map((o) => ({ name: o.name, days: Math.round((o.at.getTime() - today.getTime()) / DAY) }))
    .filter((o) => o.days > 0 && o.days <= 30)
    .sort((a, b) => a.days - b.days)[0];
  return found ?? null;
}
