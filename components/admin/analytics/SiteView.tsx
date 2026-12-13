'use client';

import { useMemo, useState } from 'react';
import { HERO_ACTIONS, type Counts, type DailyStats, type HeroAction } from '@/lib/analytics-types';
import { sourceLabel, unpathKey } from '@/lib/analytics-utils';
import { avgSeconds, bounceRate, fmtInt, fmtShare, formatDuration, groupSeries, returningShare, sumDays, topEntries } from '@/lib/analytics-stats';
import { aiBreakdown, delta, groupSources, hourMatrix, hourSeries, mergeByLabel, productRows, splitPeriods } from '@/lib/analytics-view';
import { templateById } from '@/lib/tasarim/sablonlar';
import { IconRefresh } from '@/components/admin/icons';
import { BarList, Calendar, Card, Chips, Donut, Funnel, HourHeatmap, Plot, Tile, type ChartPoint } from './Charts';

const RANGES = [{ id: 7, label: '7 gün' }, { id: 30, label: '30 gün' }, { id: 90, label: '90 gün' }, { id: 365, label: '1 yıl' }];
const VIEWS = [
  { id: 'genel', label: 'Genel' },
  { id: 'gun', label: 'Gün ayrıntısı' },
  { id: 'urun', label: 'Ürünler' },
  { id: 'kitle', label: 'Ziyaretçiler' },
  { id: 'icerik', label: 'İçerik' },
] as const;
type View = (typeof VIEWS)[number]['id'];

type MetricId = 'uv' | 'pv' | 'wa' | 'cart';
const METRICS: { id: MetricId; label: string; get: (d: DailyStats) => number }[] = [
  { id: 'uv', label: 'Ziyaretçi', get: (d) => d.uv },
  { id: 'pv', label: 'Görüntüleme', get: (d) => d.pv },
  { id: 'wa', label: 'WhatsApp', get: (d) => d.ev.whatsapp || 0 },
  { id: 'cart', label: 'Sepete ekleme', get: (d) => d.ev.cart_add || 0 },
];

const HERO_LABELS: Record<HeroAction, string> = { yazi: 'Yazı yazan', foto: 'Fotoğraf ekleyen', stil: 'Süslü stil seçen', basla: '“Tasarlamaya başlayın”', devam: '“Tasarıma devam et”', sepet: '“Sepete ekle”', cevir: 'Fincanı çeviren' };
const WA_SRC: Record<string, string> = { hero: 'Ana sayfa (üst düğme)', float: 'Yüzen WhatsApp düğmesi', urun: 'Ürün sayfası', sepet: 'Sepet' };

const at = (day: string) => new Date(`${day}T12:00:00Z`);
const dayText = (day: string, o: Intl.DateTimeFormatOptions) => at(day).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...o });
const shortDay = (day: string) => dayText(day, { day: 'numeric', month: 'short' });
const longDay = (day: string) => dayText(day, { day: 'numeric', month: 'long', weekday: 'long' });

function countryName(code: string): string {
  if (code === 'BILINMIYOR') return 'Bilinmiyor';
  try { return new Intl.DisplayNames(['tr'], { type: 'region' }).of(code) ?? code; } catch { return code; }
}
const unknown = (k: string) => (k === 'bilinmiyor' ? 'Bilinmiyor' : k);
const items = (m: Counts, label?: (k: string) => string) => topEntries(label ? mergeByLabel(m, label) : m, 100).map(([k, v]) => ({ label: k, value: v }));
const templateLabel = (id: string) => {
  const found = templateById(id);
  return found ? `${found.ad} · ${found.grup}` : id;
};

const steps = (s: DailyStats) => [
  { label: 'Ziyaretçi', value: s.uv },
  { label: 'Ürün incelemesi', value: Object.values(s.prodU).reduce((a, b) => a + b, 0) || Object.values(s.prod).reduce((a, b) => a + b, 0) },
  { label: 'Sepete ekleme', value: s.ev.cart_add || 0 },
  { label: 'Sepet gönderildi', value: s.ev.cart_send || 0 },
];

interface Props {
  raw: DailyStats[];
  titles: Record<string, string>;
  days: number;
  onDays: (d: number) => void;
  onReload: () => void;
  loading: boolean;
  error: string;
}

export default function SiteView({ raw, titles, days, onDays, onReload, loading, error }: Props) {
  const [view, setView] = useState<View>('genel');
  const [day, setDay] = useState<string | null>(null);

  const { cur, prev } = useMemo(() => splitPeriods(raw, days), [raw, days]);
  const prevDays = days <= 30 ? prev : null;
  const sum = useMemo(() => sumDays(cur), [cur]);
  const title = (slug: string) => titles[slug] ?? slug;
  const openDay = (d: string) => { setDay(d); setView('gun'); window.scrollTo({ top: 0 }); };

  return (
    <>
      <div className="st-toolbar">
        <Chips value={days} options={RANGES} onChange={onDays} />
        <button className="btn btn-secondary btn-sm" onClick={onReload} disabled={loading}><IconRefresh size={16} /> Yenile</button>
      </div>
      <nav className="st-views" aria-label="Görünüm">
        {VIEWS.map((v) => <button key={v.id} type="button" className={view === v.id ? 'on' : ''} aria-current={view === v.id} onClick={() => setView(v.id)}>{v.label}</button>)}
      </nav>

      {error && <div className="st-error">{error}</div>}
      {loading && <div className="st-loading"><div className="spinner" /></div>}

      {!loading && !error && cur.length > 0 && (
        <>
          {view === 'genel' && <Overview cur={cur} prev={prevDays} sum={sum} days={days} openDay={openDay} />}
          {view === 'gun' && <DayDetail all={raw} cur={cur} day={day && cur.some((d) => d.day === day) ? day : cur[cur.length - 1].day} setDay={setDay} title={title} />}
          {view === 'urun' && <Products sum={sum} title={title} />}
          {view === 'kitle' && <Audience cur={cur} sum={sum} />}
          {view === 'icerik' && <Content sum={sum} title={title} />}
        </>
      )}

      <p className="st-hint">Çerezsiz ve anonim sayım; kişi bazında kayıt tutulmaz, IP saklanmaz. Admin girişi yapılmış cihazlar (bu cihaz dahil) hiçbir istatistikte sayılmaz.</p>
    </>
  );
}

function Overview({ cur, prev, sum, days, openDay }: { cur: DailyStats[]; prev: DailyStats[] | null; sum: DailyStats; days: number; openDay: (d: string) => void }) {
  const [metric, setMetric] = useState<MetricId>('uv');
  const m = METRICS.find((x) => x.id === metric)!;
  const psum = prev ? sumDays(prev) : null;
  const d = (now: number, before: (s: DailyStats) => number) => (psum ? delta(now, before(psum)) : undefined);

  // 1 yılda haftalık, diğerlerinde günlük
  const weekly = days > 90;
  const points: ChartPoint[] = weekly
    ? groupSeries(cur, 'week').map((p) => ({ label: `${p.label} ${p.sub}`, title: `${p.label} ${p.sub} haftası`, value: metric === 'pv' ? p.pv : p.uv }))
    : cur.map((x, i) => ({ label: shortDay(x.day), title: longDay(x.day), value: m.get(x), ...(prev ? { prev: m.get(prev[i]) } : {}) }));
  const chartMetrics = weekly ? METRICS.slice(0, 2) : METRICS;

  return (
    <>
      <div className="st-tiles">
        {METRICS.map((x) => (
          <Tile key={x.id} label={x.label} value={fmtInt(x.get(sum))} delta={d(x.get(sum), x.get)} spark={cur.map(x.get)}
            on={metric === x.id} onClick={weekly && (x.id === 'wa' || x.id === 'cart') ? undefined : () => setMetric(x.id)} />
        ))}
      </div>

      <Card title={`${chartMetrics.some((x) => x.id === metric) ? m.label : 'Ziyaretçi'} · ${weekly ? 'hafta hafta' : 'gün gün'}`}
        note={weekly ? undefined : 'Bir güne dokunun, ayrıntısı açılsın'} wide>
        <Plot points={points} name={m.label} height={260} onPick={weekly ? undefined : (i) => openDay(cur[i].day)} />
        {prev && !weekly && <div className="st-legend"><span><i className="st-key" />Bu dönem</span><span><i className="st-key dashed" />Önceki {days} gün</span></div>}
      </Card>

      <div className="st-mini">
        <Tile label="Sayfada kalma" value={formatDuration(avgSeconds(sum))} delta={d(avgSeconds(sum), avgSeconds)} />
        <Tile label="Hemen çıkma" value={fmtShare(bounceRate(sum))} delta={d(bounceRate(sum), bounceRate)} invert />
        <Tile label="Oturum başına sayfa" value={sum.sess ? (sum.pv / sum.sess).toFixed(1).replace('.', ',') : '0'} />
        <Tile label="Geri dönen" value={fmtShare(returningShare(sum))} />
      </div>

      <div className="st-grid2">
        <Card title="Nereden geliyorlar?"><Donut unit="oturum" items={groupSources(sum.ref).map((g) => ({ label: g.group, value: g.value }))} /></Card>
        <Card title="Ziyaretten siparişe">
          <Funnel steps={steps(sum)} />
          <p className="st-hint">WhatsApp tıklaması: <b>{fmtInt(sum.ev.whatsapp || 0)}</b> (sipariş oradan da gelir).</p>
        </Card>
      </div>

      {cur.length <= 90 && (
        <Card title="Takvim" note="ziyaretçi · güne dokunun" wide>
          <Calendar days={cur.map((x) => ({ day: x.day, value: x.uv }))} onPick={openDay} />
        </Card>
      )}
    </>
  );
}

type HourId = 'pv' | 'sess' | 'wa' | 'cart';
const HOUR_METRICS: { id: HourId; label: string; get: (d: DailyStats) => Counts }[] = [
  { id: 'pv', label: 'Görüntüleme', get: (d) => d.hr },
  { id: 'sess', label: 'Oturum', get: (d) => d.hrS },
  { id: 'wa', label: 'WhatsApp', get: (d) => d.hrWa },
  { id: 'cart', label: 'Sepet', get: (d) => d.hrCart },
];

function DayDetail({ all, cur, day, setDay, title }: { all: DailyStats[]; cur: DailyStats[]; day: string; setDay: (d: string) => void; title: (s: string) => string }) {
  const [hm, setHm] = useState<HourId>('pv');
  const i = cur.findIndex((d) => d.day === day);
  const d = cur[i];
  const j = all.findIndex((x) => x.day === day);
  const before = j > 0 ? all[j - 1] : null;
  const lastWeek = j >= 7 ? all[j - 7] : null;
  const isToday = i === cur.length - 1;
  const metric = HOUR_METRICS.find((x) => x.id === hm)!;
  const hours = hourSeries(metric.get(d));
  const peak = hours.indexOf(Math.max(...hours));
  const weekHours = lastWeek ? hourSeries(metric.get(lastWeek)) : null;
  const hourName = (h: number) => `${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59`;
  const prods = productRows(d, 50);

  return (
    <>
      <div className="st-daynav">
        <button type="button" className="btn btn-secondary btn-sm" disabled={i <= 0} onClick={() => setDay(cur[i - 1].day)} aria-label="Önceki gün">‹</button>
        <label>
          <strong>{longDay(day)}{isToday && ' (bugün, sürüyor)'}</strong>
          <input type="date" value={day} min={cur[0].day} max={cur[cur.length - 1].day} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
        <button type="button" className="btn btn-secondary btn-sm" disabled={isToday} onClick={() => setDay(cur[i + 1].day)} aria-label="Sonraki gün">›</button>
      </div>

      <div className="st-tiles">
        {METRICS.map((x) => (
          <Tile key={x.id} label={x.label} value={fmtInt(x.get(d))} delta={before ? delta(x.get(d), x.get(before)) : undefined}
            sub={lastWeek ? `geçen hafta aynı gün: ${fmtInt(x.get(lastWeek))}` : undefined} />
        ))}
      </div>
      <div className="st-mini">
        <Tile label="Yeni ziyaretçi" value={fmtInt(d.newV)} />
        <Tile label="Oturum" value={fmtInt(d.sess)} />
        <Tile label="Sayfada kalma" value={d.durN ? formatDuration(avgSeconds(d)) : '—'} />
        <Tile label="Hemen çıkma" value={d.sess ? fmtShare(bounceRate(d)) : '—'} />
      </div>

      <Card title="Saat saat" note={hours[peak] ? `en yoğun ${hourName(peak)}` : undefined} wide>
        <Chips value={hm} options={HOUR_METRICS} onChange={setHm} />
        <Plot kind="columns" name={metric.label} height={220}
          points={hours.map((v, h) => ({ label: String(h).padStart(2, '0'), title: hourName(h), value: v, ...(weekHours ? { prev: weekHours[h] } : {}) }))} />
        {hm !== 'pv' && !hours[peak] && <p className="st-hint">Saatlik oturum, WhatsApp ve sepet dağılımı bu güncellemeden sonraki günlerde birikir.</p>}
      </Card>

      <div className="st-grid2">
        <Card title="Kaynaklar"><Donut unit="oturum" items={items(d.ref, sourceLabel)} /></Card>
        <Card title="Cihaz"><Donut unit="oturum" items={items(d.dev)} /></Card>
        <Card title="Bakılan ürünler" note="görüntüleme">
          <BarList empty="Ürün görüntülenmedi." items={prods.map((p) => ({ label: title(p.slug), value: p.views, href: `/urun/${p.slug}`, hint: `${title(p.slug)} · WhatsApp ${p.wa} · sepet ${p.cart}` }))} />
        </Card>
        <Card title="İlk açılan sayfa" note="oturum"><BarList items={items(d.land, unpathKey)} empty="Bu gün için kayıt yok." /></Card>
        <Card title="Gezilen sayfalar"><BarList items={items(d.page, unpathKey)} /></Card>
        <Card title="Şehir" note="tahmini"><BarList items={items(d.city, unknown)} /></Card>
        <Card title="Tarayıcı"><BarList items={items(d.br)} /></Card>
        <Card title="Sitede aranan"><BarList items={items(d.q)} empty="Arama yok." /></Card>
        {topEntries(d.tpl, 1).length > 0 && <Card title="Denenen şablonlar"><BarList items={items(d.tpl, templateLabel)} /></Card>}
        {topEntries(d.wasrc, 1).length > 0 && <Card title="WhatsApp hangi düğmeden?"><BarList items={items(d.wasrc, (k) => WA_SRC[k] ?? k)} /></Card>}
      </div>
    </>
  );
}

function Products({ sum, title }: { sum: DailyStats; title: (s: string) => string }) {
  const rows = productRows(sum, 100);
  const bars = (get: (r: (typeof rows)[number]) => number) => rows.filter((r) => get(r) > 0).sort((a, b) => get(b) - get(a))
    .map((r) => ({ label: title(r.slug), value: get(r), href: `/urun/${r.slug}` }));
  return (
    <>
      <div className="st-grid2">
        <Card title="En çok bakılan" note="görüntüleme"><BarList limit={10} items={bars((r) => r.views)} empty="Henüz ürün görüntülenmedi." /></Card>
        <Card title="En çok ilgi gören" note="(WhatsApp + sepet) ÷ görüntüleme">
          <BarList limit={10} items={bars((r) => r.rate)} format={fmtShare} empty="Henüz etkileşim yok." />
        </Card>
        <Card title="Sepete en çok eklenen"><BarList items={bars((r) => r.cart)} empty="Henüz sepete ekleme yok." /></Card>
        <Card title="WhatsApp'tan en çok sorulan"><BarList items={bars((r) => r.wa)} empty="Henüz tıklama yok." /></Card>
        <Card title="En uzun incelenen" note="ortalama süre"><BarList items={bars((r) => Math.round(r.avgSec))} format={formatDuration} empty="Henüz süre ölçülmedi." /></Card>
        <Card title="Sepete giren şablonlar"><BarList items={items(sum.tplc, templateLabel)} empty="Henüz şablonlu sepet yok." /></Card>
      </div>
    </>
  );
}

function Audience({ cur, sum }: { cur: DailyStats[]; sum: DailyStats }) {
  const ai = aiBreakdown(sum.ref, sum.utm).filter((x) => x.value > 0).map((x) => ({ label: x.name, value: x.value }));
  return (
    <>
      <Card title="Hangi gün, saat kaçta?" note="görüntüleme" wide><HourHeatmap matrix={hourMatrix(cur)} /></Card>
      <div className="st-grid2">
        <Card title="Kaynak ayrıntısı" note="oturum"><BarList limit={8} items={items(sum.ref, sourceLabel)} /></Card>
        <Card title="Yapay zeka asistanları"><BarList items={ai} empty="Bu aralıkta yapay zekadan gelen yok." /></Card>
        <Card title="Kampanya etiketleri" note="utm_source"><BarList items={items(sum.utm, sourceLabel)} empty="Etiketli bağlantıdan gelen yok." /></Card>
        <Card title="Cihaz"><Donut unit="oturum" items={items(sum.dev)} /></Card>
        <Card title="İşletim sistemi"><Donut unit="oturum" items={items(sum.os)} /></Card>
        <Card title="Tarayıcı"><Donut unit="oturum" items={items(sum.br)} /></Card>
        <Card title="Şehir" note="tahmini; mobil hatlarda yanıltabilir"><BarList limit={8} items={items(sum.city, unknown)} /></Card>
        <Card title="Ülke"><BarList items={items(sum.country, countryName)} /></Card>
      </div>
    </>
  );
}

function Content({ sum, title }: { sum: DailyStats; title: (s: string) => string }) {
  return (
    <div className="st-grid2">
      <Card title="En çok gezilen sayfalar"><BarList limit={8} items={items(sum.page, unpathKey)} /></Card>
      <Card title="İlk açılan sayfa" note="oturum"><BarList limit={8} items={items(sum.land, unpathKey)} empty="Kayıt bu güncellemeyle başladı." /></Card>
      <Card title="Blog okuma"><BarList items={topEntries(sum.blog, 100).map(([k, v]) => ({ label: k, value: v, href: `/blog/${k}` }))} empty="Henüz blog yazısı okunmadı." /></Card>
      <Card title="Ana sayfa vitrini"><BarList limit={7} items={HERO_ACTIONS.filter((a) => sum.hero[a]).map((a) => ({ label: HERO_LABELS[a], value: sum.hero[a] }))} empty="Henüz etkileşim yok." /></Card>
      <Card title="Sitede aranan"><BarList items={items(sum.q)} empty="Henüz arama yapılmadı." /></Card>
      <Card title="Sonuç bulunamayan aramalar"><BarList items={items(sum.qz)} empty="Sonuçsuz arama yok." /></Card>
      <Card title="Denenen şablonlar"><BarList items={items(sum.tpl, templateLabel)} empty="Henüz şablon seçilmedi." /></Card>
      <Card title="Kullanılan filtreler"><BarList items={items(sum.flt)} empty="Henüz filtre kullanılmadı." /></Card>
      <Card title="WhatsApp hangi düğmeden?"><BarList items={items(sum.wasrc, (k) => WA_SRC[k] ?? k)} empty="Henüz tıklama yok." /></Card>
      <Card title="Ürün adıyla en çok sorulan"><BarList items={topEntries(sum.pwa, 100).map(([k, v]) => ({ label: title(k), value: v }))} empty="Henüz yok." /></Card>
    </div>
  );
}
