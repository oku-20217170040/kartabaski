'use client';

import { useEffect, useState } from 'react';
import type { SearchDay, SearchPerformance } from '@/lib/search-console';
import { fmtCtr, fmtPos, pctChange, type GscRow } from '@/lib/search-console-format';
import { fmtInt } from '@/lib/analytics-stats';
import { dayRange } from '@/lib/analytics-stats';
import { positionBuckets } from '@/lib/analytics-view';
import { IconRefresh } from '@/components/admin/icons';
import { BarList, Card, Chips, Donut, Plot, Tile, type ChartPoint } from './Charts';

const RANGES = [{ id: 7, label: '7 gün' }, { id: 28, label: '28 gün' }, { id: 90, label: '90 gün' }];
const DEVICE: Record<string, string> = { MOBILE: 'Mobil', DESKTOP: 'Masaüstü', TABLET: 'Tablet' };
// Search Console ülke kodları ISO alpha-3 (tur, deu…); yaygın olanlar Türkçe gösterilir
const COUNTRY: Record<string, string> = { tur: 'Türkiye', deu: 'Almanya', usa: 'ABD', gbr: 'Birleşik Krallık', nld: 'Hollanda', fra: 'Fransa', aze: 'Azerbaycan', irq: 'Irak', syr: 'Suriye', rus: 'Rusya', ukr: 'Ukrayna', bgr: 'Bulgaristan' };

type Field = 'clicks' | 'impressions' | 'ctr' | 'position';
const FIELDS: { id: Field; label: string; fmt: (n: number) => string }[] = [
  { id: 'clicks', label: 'Tıklama', fmt: fmtInt },
  { id: 'impressions', label: 'Gösterim', fmt: fmtInt },
  { id: 'ctr', label: 'Tıklama oranı', fmt: (n) => fmtCtr(n / 100) },
  { id: 'position', label: 'Ortalama sıra', fmt: fmtPos },
];
/** Grafik değeri: tıklama oranı yüzde olarak çizilir. */
const value = (r: GscRow | undefined, f: Field) => (!r ? 0 : f === 'ctr' ? r.ctr * 100 : r[f]);

const at = (day: string) => new Date(`${day}T12:00:00Z`);
const shortDay = (day: string) => at(day).toLocaleDateString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const longDay = (day: string) => at(day).toLocaleDateString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long', weekday: 'long' });
const pageLabel = (url: string) => { try { return decodeURIComponent(new URL(url).pathname) || '/'; } catch { return url; } };

interface Props {
  data: SearchPerformance | null;
  days: number;
  onDays: (d: number) => void;
  onReload: () => void;
  loading: boolean;
  error: string | null;
  notConnected: boolean;
  loadDay: (day: string) => Promise<SearchDay | string>;
}

export default function GoogleView({ data, days, onDays, onReload, loading, error, notConnected, loadDay }: Props) {
  return (
    <>
      <div className="st-toolbar">
        <Chips value={days} options={RANGES} onChange={onDays} disabled={loading} />
        <button className="btn btn-secondary btn-sm" onClick={onReload} disabled={loading}><IconRefresh size={16} /> Yenile</button>
        {data && <span className="st-muted">{shortDay(data.startDate)} – {shortDay(data.endDate)}</span>}
      </div>
      {loading && <div className="st-loading"><div className="spinner" /></div>}
      {error && !loading && (notConnected
        ? <Card title="Search Console bağlı değil"><p className="st-muted">{error}</p><p className="st-hint">Bağlandıktan sonra hizmet hesabı e-postasını Search Console&apos;da (Ayarlar → Kullanıcılar ve izinler) kullanıcı olarak ekleyin ve Google Cloud&apos;da &quot;Search Console API&quot;yi etkinleştirin. Site: https://www.kartabaski.com</p></Card>
        : <div className="st-error">{error}</div>)}
      {data && !loading && <Body data={data} days={days} loadDay={loadDay} />}
    </>
  );
}

function Body({ data, days, loadDay }: { data: SearchPerformance; days: number; loadDay: Props['loadDay'] }) {
  const [field, setField] = useState<Field>('clicks');
  const [day, setDay] = useState<string | null>(null);
  const f = FIELDS.find((x) => x.id === field)!;
  const t = data.totals;
  const p = data.prevTotals;

  // Google verisi olmayan günleri atlar: aralıktaki her gün için satır kurulur
  const allDays = dayRange(data.endDate, days);
  const prevDays = dayRange(dayRange(data.startDate, 2)[0], days);
  const byDay = new Map(data.daily.map((r) => [r.key, r]));
  const prevByDay = new Map(data.prevDaily.map((r) => [r.key, r]));
  const points: ChartPoint[] = allDays.map((d, i) => ({
    label: shortDay(d),
    title: longDay(d),
    value: value(byDay.get(d), field),
    ...(data.prevDaily.length ? { prev: value(prevByDay.get(prevDays[i]), field) } : {}),
  }));

  return (
    <>
      <div className="st-tiles">
        {FIELDS.map((x) => (
          <Tile key={x.id} label={x.label}
            value={x.id === 'ctr' ? fmtCtr(t.ctr) : x.id === 'position' ? (t.impressions ? fmtPos(t.position) : '—') : fmtInt(t[x.id])}
            delta={pctChange(t[x.id], p[x.id])} invert={x.id === 'position'}
            spark={x.id === 'position' ? undefined : allDays.map((d) => value(byDay.get(d), x.id))}
            sub={x.id === 'position' ? 'küçük sayı daha iyi' : undefined}
            on={field === x.id} onClick={() => setField(x.id)} />
        ))}
      </div>

      <Card title={`${f.label} · gün gün`} note={field === 'position' ? 'üst = daha iyi sıra · güne dokunun' : 'güne dokunun, o günün kelimeleri açılsın'} wide>
        <Plot points={points} name={f.label} format={f.fmt} invert={field === 'position'} height={260}
          onPick={(i) => setDay(allDays[i])} selected={day ? allDays.indexOf(day) : undefined} />
        {data.prevDaily.length > 0 && <div className="st-legend"><span><i className="st-key" />Bu dönem</span><span><i className="st-key dashed" />Önceki {days} gün</span></div>}
      </Card>

      {day
        ? <DayPanel day={day} days={allDays} setDay={setDay} loadDay={loadDay} />
        : <button type="button" className="btn btn-secondary btn-sm st-daybtn" onClick={() => setDay(data.daily[data.daily.length - 1]?.key ?? data.endDate)}>Tek bir günü incele</button>}

      <div className="st-grid2">
        <Card title="Arama sırası dağılımı" note={`ilk ${data.queries.length} kelime`}>
          <BarList limit={4} items={positionBuckets(data.queries).map((b) => ({ label: b.label, value: b.count, hint: `${fmtInt(b.clicks)} tıklama · ${fmtInt(b.impressions)} gösterim` }))} />
          <p className="st-hint">1–10 arası Google&apos;ın ilk sayfasıdır.</p>
        </Card>
        <Card title="Fırsat kelimeler" note="çok görünüyor, az tıklanıyor">
          <BarList empty="Şu an belirgin fırsat yok." items={data.queries.filter((r) => r.impressions >= 20 && r.ctr < 0.03).sort((a, b) => b.impressions - a.impressions)
            .map((r) => ({ label: r.key, value: r.impressions, hint: `${fmtInt(r.clicks)} tıklama · sıra ${fmtPos(r.position)}` }))} />
          <p className="st-hint">Sayı gösterimdir; bu kelimelerde başlık ve açıklamayı iyileştirmek tıklamayı artırır.</p>
        </Card>
      </div>

      <Card title="Aranan kelimeler" wide><GscTable rows={data.queries} keyLabel="Kelime" search /></Card>
      <Card title="Google'da görünen sayfalar" wide><GscTable rows={data.pages} keyLabel="Sayfa" fmtKey={pageLabel} /></Card>

      <div className="st-grid2">
        <Card title="Cihaz" note="tıklama"><Donut unit="tıklama" items={data.devices.map((r) => ({ label: DEVICE[r.key] ?? r.key, value: r.clicks }))} empty="Henüz tıklama yok." /></Card>
        <Card title="Ülke" note="tıklama"><BarList items={data.countries.filter((r) => r.clicks > 0).map((r) => ({ label: COUNTRY[r.key] ?? r.key.toUpperCase(), value: r.clicks, hint: `${fmtInt(r.impressions)} gösterim` }))} empty="Henüz tıklama yok." /></Card>
      </div>

      <p className="st-hint">
        Kaynak: Google Search Console ({data.site}). Veri Google tarafında 1–2 gün gecikmeli oturur; en son gün eksik görünebilir. Bu sayılar Google&apos;ın kendi kayıtlarıdır; sizin Google&apos;da yaptığınız aramalar buradan çıkarılamaz.
      </p>
    </>
  );
}

function DayPanel({ day, days, setDay, loadDay }: { day: string; days: string[]; setDay: (d: string) => void; loadDay: Props['loadDay'] }) {
  const [res, setRes] = useState<SearchDay | string | null>(null);
  useEffect(() => {
    let live = true;
    setRes(null);
    loadDay(day).then((r) => { if (live) setRes(r); });
    return () => { live = false; };
  }, [day, loadDay]);
  const i = days.indexOf(day);

  return (
    <section className="st-daypanel">
      <div className="st-daynav">
        <button type="button" className="btn btn-secondary btn-sm" disabled={i <= 0} onClick={() => setDay(days[i - 1])} aria-label="Önceki gün">‹</button>
        <label>
          <strong>{longDay(day)}</strong>
          <input type="date" value={day} min={days[0]} max={days[days.length - 1]} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
        <button type="button" className="btn btn-secondary btn-sm" disabled={i >= days.length - 1} onClick={() => setDay(days[i + 1])} aria-label="Sonraki gün">›</button>
      </div>
      {res === null && <div className="st-loading"><div className="spinner" /></div>}
      {typeof res === 'string' && <div className="st-error">{res}</div>}
      {res && typeof res !== 'string' && (
        <>
          <div className="st-mini">
            <Tile label="Tıklama" value={fmtInt(res.totals.clicks)} />
            <Tile label="Gösterim" value={fmtInt(res.totals.impressions)} />
            <Tile label="Tıklama oranı" value={fmtCtr(res.totals.ctr)} />
            <Tile label="Ortalama sıra" value={res.totals.impressions ? fmtPos(res.totals.position) : '—'} />
          </div>
          <Card title="O gün aranan kelimeler" wide><GscTable rows={res.queries} keyLabel="Kelime" /></Card>
          <Card title="O gün görünen sayfalar" wide><GscTable rows={res.pages} keyLabel="Sayfa" fmtKey={pageLabel} /></Card>
        </>
      )}
    </section>
  );
}

const SORTS: { id: Field; label: string }[] = [{ id: 'clicks', label: 'Tıklama' }, { id: 'impressions', label: 'Gösterim' }, { id: 'ctr', label: 'Oran' }, { id: 'position', label: 'Sıra' }];

function GscTable({ rows, keyLabel, fmtKey = (k) => k, search }: { rows: GscRow[]; keyLabel: string; fmtKey?: (k: string) => string; search?: boolean }) {
  const [sort, setSort] = useState<Field>('clicks');
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <p className="st-muted">Bu aralıkta veri yok.</p>;
  const needle = q.trim().toLocaleLowerCase('tr-TR');
  const list = rows.filter((r) => fmtKey(r.key).toLocaleLowerCase('tr-TR').includes(needle))
    .sort((a, b) => (sort === 'position' ? a.position - b.position : b[sort] - a[sort] || b.impressions - a.impressions));
  const max = Math.max(1, ...rows.map((r) => r.impressions));

  return (
    <>
      <div className="st-tablebar">
        {search && <input type="search" className="st-search" placeholder="Kelime ara" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Kelime ara" />}
        <Chips value={sort} options={SORTS} onChange={setSort} />
      </div>
      <div className="st-table-wrap">
        <table className="st-table">
          <thead><tr><th>{keyLabel}</th><th className="num">Tıklama</th><th className="num">Gösterim</th><th className="num">Oran</th><th className="num">Sıra</th></tr></thead>
          <tbody>
            {(all ? list : list.slice(0, 10)).map((r) => (
              <tr key={r.key}>
                <td className="st-key-cell">{fmtKey(r.key)}<span className="st-mini-bar"><i style={{ width: `${(r.impressions / max) * 100}%` }} /></span></td>
                <td className="num" data-label="Tıklama">{fmtInt(r.clicks)}</td>
                <td className="num" data-label="Gösterim">{fmtInt(r.impressions)}</td>
                <td className="num" data-label="Oran">{fmtCtr(r.ctr)}</td>
                <td className="num" data-label="Sıra"><span className={`st-rank ${r.position < 3.5 ? 'top' : r.position < 10.5 ? 'first' : ''}`}>{fmtPos(r.position)}</span></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="st-muted">Eşleşen yok.</td></tr>}
          </tbody>
        </table>
      </div>
      {list.length > 10 && <button type="button" className="st-more" onClick={() => setAll(!all)}>{all ? 'Daha az göster' : `Tümünü göster (${list.length})`}</button>}
    </>
  );
}
