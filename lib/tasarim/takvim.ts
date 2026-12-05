// Kupaya basılan takvim: tek bir boyanabilir şekil ('kt'). Ay, yıl ve işaretli günler şeklin adında durur,
// böylece kayıtlı siparişler, tasarım ekranı, 3B kupa ve baskı dosyası aynı takvimi çizer.
//   Aylık: takvim-2027-02-kalp-14-21   (ay, işaret, işaretli günler)
//   Yıllık: takvimyil-2027-kalp-0214-0523   (işaretli günler ay+gün)
// Ad yalnız a-z, 0-9 ve tire içerir ve en çok 80 harftir (katman şeması).

export const CAL_MARKS = ['kalp', 'daire', 'yildiz'] as const;
export type CalMark = (typeof CAL_MARKS)[number];

export const CAL_MARK_LABELS: Record<CalMark, string> = { kalp: 'Kalp', daire: 'Daire', yildiz: 'Yıldız' };

export interface MonthCal { kind: 'ay'; year: number; month: number; mark: CalMark; days: number[] }
/** Yıllıkta günler `ay * 100 + gün` (14 Şubat = 214). */
export interface YearCal { kind: 'yil'; year: number; mark: CalMark; days: number[] }
export type CalSpec = MonthCal | YearCal;

/** Ad 80 harfi geçmesin diye işaret sınırı. */
export const MAX_MONTH_MARKS = 20;
export const MAX_YEAR_MARKS = 11;

/** Şeklin genişlik / yükseklik oranı (katmanın `wide` değeri). */
export const CAL_WIDE: Record<CalSpec['kind'], number> = { ay: 1.2, yil: 1.55 };

export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/** Ayın ilk gününün pazartesiden başlayan sırası (0 = pazartesi). */
export const firstWeekday = (year: number, month: number) => (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;

const okYear = (y: number) => y >= 1900 && y <= 2100;
const uniq = (list: number[]) => Array.from(new Set(list)).sort((a, b) => a - b);

export const isCalendarName = (name: string) => parseCalendar(name) !== null;

export function parseCalendar(name: string): CalSpec | null {
  const m = /^takvim-(\d{4})-(\d{2})-(kalp|daire|yildiz)((?:-\d{1,2})*)$/.exec(name);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    if (!okYear(year) || month < 1 || month > 12) return null;
    const last = daysIn(year, month);
    const days = m[4].split('-').filter(Boolean).map(Number);
    if (days.some((d) => d < 1 || d > last)) return null;
    return { kind: 'ay', year, month, mark: m[3] as CalMark, days: uniq(days) };
  }
  const y = /^takvimyil-(\d{4})-(kalp|daire|yildiz)((?:-\d{4})*)$/.exec(name);
  if (y) {
    const year = Number(y[1]);
    if (!okYear(year)) return null;
    const days = y[3].split('-').filter(Boolean).map(Number);
    if (days.some((md) => { const mo = Math.floor(md / 100); return mo < 1 || mo > 12 || md % 100 < 1 || md % 100 > daysIn(year, mo); })) return null;
    return { kind: 'yil', year, mark: y[2] as CalMark, days: uniq(days) };
  }
  return null;
}

/** Takvimin şekil adı; fazla işaret sondan atılır. */
export function calendarName(spec: CalSpec): string {
  const pad = (n: number, w: number) => String(n).padStart(w, '0');
  if (spec.kind === 'ay') {
    const days = uniq(spec.days).filter((d) => d >= 1 && d <= daysIn(spec.year, spec.month)).slice(0, MAX_MONTH_MARKS);
    return [`takvim-${spec.year}-${pad(spec.month, 2)}-${spec.mark}`, ...days.map(String)].join('-');
  }
  const days = uniq(spec.days).slice(0, MAX_YEAR_MARKS);
  return [`takvimyil-${spec.year}-${spec.mark}`, ...days.map((d) => pad(d, 4))].join('-');
}

/** Aylık takvim adı: kısaltma (şablonlar için). */
export const monthCal = (year: number, month: number, mark: CalMark = 'kalp', days: number[] = []) =>
  calendarName({ kind: 'ay', year, month, mark, days });
export const yearCal = (year: number, mark: CalMark = 'kalp', days: number[] = []) => calendarName({ kind: 'yil', year, mark, days });

/** Bugünden başlayarak ayın ilk geldiği yıl (şablonlar hep yaklaşan tarihi gösterir). */
export function upcomingYear(month: number, now = new Date()): number {
  return now.getMonth() + 1 > month ? now.getFullYear() + 1 : now.getFullYear();
}

/** Ayın n. haftanın gününü verir (ör. mayısın ikinci pazarı: weekday 6, nth 2). */
export function nthWeekday(year: number, month: number, weekday: number, nth: number): number {
  return 1 + ((weekday - firstWeekday(year, month) + 7) % 7) + (nth - 1) * 7;
}

/** Bir ayın haftaları: her satır 7 gün, boş hücre 0. */
export function monthWeeks(year: number, month: number): number[][] {
  const lead = firstWeekday(year, month);
  const total = daysIn(year, month);
  const cells = [...Array(lead).fill(0), ...Array.from({ length: total }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export const calendarTitle = (spec: CalSpec) => (spec.kind === 'ay' ? `${MONTHS[spec.month - 1]} ${spec.year}` : `${spec.year} Takvimi`);
