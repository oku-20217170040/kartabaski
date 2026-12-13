import type { Counts, DailyStats } from './analytics-types';
import { topEntries } from './analytics-stats';
import { AI_SOURCES, sourceGroup, sourceLabel, type SourceGroup } from './analytics-utils';

// İstatistik sayfası için saf hesaplamalar (testli). Veri: günlük toplam sayaçlar (kişi bazında kayıt yok).

/** Aynı anahtar adına düşen sayaçları birleştirir (ör. eski "chatgpt.com" + yeni "ChatGPT"). */
export function mergeByLabel(map: Counts, label: (k: string) => string): Counts {
  const out: Counts = {};
  for (const [k, v] of Object.entries(map)) {
    const l = label(k);
    out[l] = (out[l] || 0) + v;
  }
  return out;
}

/** Son `n` gün ve ondan önceki `n` gün (yeterli veri yoksa prev null). `days` eskiden yeniye. */
export function splitPeriods(days: DailyStats[], n: number): { cur: DailyStats[]; prev: DailyStats[] | null } {
  const cur = days.slice(-n);
  const prev = days.length >= n * 2 ? days.slice(-n * 2, -n) : null;
  return { cur, prev };
}

/** Yüzde değişim; önceki 0 ise null. */
export const delta = (cur: number, prev: number): number | null => (prev ? (cur - prev) / prev : null);

export const SOURCE_GROUPS: SourceGroup[] = ['Arama motoru', 'Sosyal medya', 'Yapay zeka', 'Doğrudan', 'Diğer siteler'];

/** Trafik kaynaklarını gruplar (oturum sayısı). Boş gruplar da 0 olarak döner. */
export function groupSources(ref: Counts): { group: SourceGroup; value: number }[] {
  const totals = new Map<SourceGroup, number>(SOURCE_GROUPS.map((g) => [g, 0]));
  for (const [k, v] of Object.entries(ref)) {
    const g = sourceGroup(sourceLabel(k));
    totals.set(g, (totals.get(g) || 0) + v);
  }
  return SOURCE_GROUPS.map((group) => ({ group, value: totals.get(group) || 0 }));
}

/**
 * Yapay zeka asistanlarından gelen oturumlar (hepsi listelenir, gelmeyenler 0).
 * Kaynak sayacı ile utm sayacı aynı oturumu iki kez sayabileceği için toplanmaz, büyüğü alınır.
 */
export function aiBreakdown(ref: Counts, utm: Counts): { name: string; value: number }[] {
  const r = mergeByLabel(ref, sourceLabel);
  const u = mergeByLabel(utm, sourceLabel);
  return AI_SOURCES.map((name) => ({ name, value: Math.max(r[name] || 0, u[name] || 0) }))
    .sort((a, b) => b.value - a.value || AI_SOURCES.indexOf(a.name) - AI_SOURCES.indexOf(b.name));
}

const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export interface ProductRow { slug: string; views: number; unique: number; avgSec: number; wa: number; cart: number; rate: number }

/** Ürün tablosu: görüntüleme, tekil görüntüleme, süre, WhatsApp, sepet ve ilgi oranı ((WA+sepet)/görüntüleme). */
export function productRows(s: DailyStats, n = 15): ProductRow[] {
  return topEntries(s.prod, n).map(([slug, views]) => {
    const dn = s.prodDurN[slug] || 0;
    const wa = s.pwa[slug] || 0;
    const cart = s.pcart[slug] || 0;
    return { slug, views, unique: s.prodU?.[slug] || 0, avgSec: dn ? (s.prodDur[slug] || 0) / dn : 0, wa, cart, rate: views ? (wa + cart) / views : 0 };
  });
}

/** Haftanın günü (0 = Pazartesi). */
export const weekdayIndex = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay() + 6) % 7;
};

/** Haftanın günü × saat tablosu: [7][24] sayfa görüntüleme. */
export function hourMatrix(days: DailyStats[]): number[][] {
  const out = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  for (const d of days) {
    const row = out[weekdayIndex(d.day)];
    for (let h = 0; h < 24; h++) row[h] += d.hr[String(h)] || 0;
  }
  return out;
}

/** Saat sayacını 24 elemanlı diziye çevirir. */
export const hourSeries = (m: Counts) => Array.from({ length: 24 }, (_, h) => m[String(h)] || 0);

/** Arama sırasına göre gösterim/tıklama dağılımı. */
export function positionBuckets(rows: { position: number; clicks: number; impressions: number }[]) {
  const buckets = [
    { label: '1–3. sıra', max: 3.5, count: 0, clicks: 0, impressions: 0 },
    { label: '4–10. sıra', max: 10.5, count: 0, clicks: 0, impressions: 0 },
    { label: '11–20. sıra', max: 20.5, count: 0, clicks: 0, impressions: 0 },
    { label: '21 ve sonrası', max: Infinity, count: 0, clicks: 0, impressions: 0 },
  ];
  for (const r of rows) {
    const b = buckets.find((x) => r.position < x.max)!;
    b.count += 1; b.clicks += r.clicks; b.impressions += r.impressions;
  }
  return buckets;
}

