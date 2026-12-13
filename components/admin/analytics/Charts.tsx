'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { fmtInt } from '@/lib/analytics-stats';

// İstatistik grafikleri: gerçek piksel genişliğinde SVG, üzerine gelince/dokununca değer kutusu.
// Renkler istatistik.css'teki --st-c1…c4 değişkenlerinden (renk körlüğü denetiminden geçirildi).

/** Kategorik renk sırası: sabit, döndürülmez; son renk "diğer". */
export const SERIES = ['var(--st-c1)', 'var(--st-c2)', 'var(--st-c3)', 'var(--st-c4)', 'var(--st-other)'];

const short = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)} B` : n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} B` : fmtInt(n));

/** Eksenin üst değeri: 1/2/5 katlarına yuvarlanır. */
function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 4, 5, 6, 8, 10].find((m) => m * p >= v) ?? 10) * p;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export interface ChartPoint {
  /** Eksen etiketi */
  label: string;
  /** Kutudaki başlık */
  title: string;
  value: number;
  /** Önceki dönemin aynı sıradaki değeri (kesikli çizgi) */
  prev?: number;
}

interface PlotProps {
  points: ChartPoint[];
  kind?: 'area' | 'columns';
  height?: number;
  name: string;
  format?: (n: number) => string;
  onPick?: (i: number) => void;
  selected?: number;
  /** Küçük değer iyiyse (arama sırası) eksen ters çevrilir */
  invert?: boolean;
}

/** Tek ölçülü zaman grafiği (alan ya da sütun); tek y ekseni. */
export function Plot({ points, kind = 'area', height = 240, name, format = fmtInt, onPick, selected, invert = false }: PlotProps) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 40, R = 8, T = 10, B = 24;
  const n = points.length;
  const max = niceMax(Math.max(0, ...points.map((p) => p.value), ...points.map((p) => p.prev ?? 0)));
  const iw = Math.max(width - L - R, 1);
  const ih = height - T - B;
  const step = iw / Math.max(n, 1);
  const x = (i: number) => L + step * (i + 0.5);
  const y = (v: number) => T + (invert ? v / max : 1 - v / max) * ih;
  const base = invert ? T : T + ih;
  const path = (get: (p: ChartPoint) => number | undefined) => {
    let d = '', pen = false;
    points.forEach((p, i) => {
      const v = get(p);
      if (v === undefined || (invert && v === 0)) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const line = path((p) => p.value);
  const every = Math.max(1, Math.ceil(n / Math.max(Math.floor(iw / 46), 2)));
  const at = hover ?? (selected !== undefined && selected >= 0 ? selected : null);
  const colW = Math.max(Math.min(step - 2, 28), 2);

  const index = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left - L) / step)));
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setHover((h) => Math.min(n - 1, Math.max(0, (h ?? n - 1) + (e.key === 'ArrowLeft' ? -1 : 1))));
    } else if (e.key === 'Enter' && hover !== null) onPick?.(hover);
  };

  if (n === 0) return <p className="st-muted">Veri yok.</p>;
  return (
    <div ref={ref} className="st-plot" style={{ height }}>
      {width > 0 && (
        <svg
          width={width} height={height} role="img" aria-label={`${name} grafiği`} tabIndex={0}
          className={onPick ? 'pick' : undefined}
          onPointerMove={(e) => setHover(index(e))} onPointerLeave={() => setHover(null)}
          onPointerDown={(e) => setHover(index(e))} onClick={(e) => onPick?.(index(e as unknown as PointerEvent<SVGSVGElement>))}
          onKeyDown={key} onBlur={() => setHover(null)}
        >
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line className="st-grid" x1={L} x2={width - R} y1={y(max * f)} y2={y(max * f)} />
              <text className="st-tick" x={L - 6} y={y(max * f) + 4} textAnchor="end">{short(max * f)}</text>
            </g>
          ))}
          {kind === 'columns' && points.map((p, i) => {
            const h = (p.value / max) * ih;
            if (!h) return null;
            const r = Math.min(4, colW / 2, h);
            const x0 = x(i) - colW / 2;
            return <path key={i} className={`st-col ${at === i ? 'on' : ''}`} d={`M${x0},${base}v${-(h - r)}q0,${-r} ${r},${-r}h${colW - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />;
          })}
          {kind === 'area' && line && (
            <>
              {!invert && <path className="st-area" d={`${line}L${x(n - 1)},${base}L${x(0)},${base}z`} />}
              {points.some((p) => p.prev !== undefined) && <path className="st-prevline" d={path((p) => p.prev)} />}
              <path className="st-line" d={line} />
              {(n <= 14 || invert) && points.map((p, i) => (invert && !p.value ? null : <circle key={i} className="st-pt" cx={x(i)} cy={y(p.value)} r={3.5} />))}
            </>
          )}
          {at !== null && points[at] && (
            <>
              <line className="st-cross" x1={x(at)} x2={x(at)} y1={T} y2={T + ih} />
              {kind === 'area' && !(invert && !points[at].value) && <circle className="st-pt big" cx={x(at)} cy={y(points[at].value)} r={5} />}
            </>
          )}
          {points.map((p, i) => ((n - 1 - i) % every === 0 ? <text key={i} className="st-tick" x={x(i)} y={height - 6} textAnchor="middle">{p.label}</text> : null))}
        </svg>
      )}
      {hover !== null && points[hover] && (
        <div className="st-tip" style={{ left: Math.min(Math.max(x(hover), 80), Math.max(width - 80, 80)) }}>
          <small>{points[hover].title}</small>
          <strong>{format(points[hover].value)}</strong> {name.toLocaleLowerCase('tr-TR')}
          {points[hover].prev !== undefined && <small>önceki dönem: {format(points[hover].prev!)}</small>}
          {onPick && <small className="st-tip-go">Ayrıntı için dokunun</small>}
        </div>
      )}
    </div>
  );
}

/** Seçilebilir ölçü kutusu: büyük sayı, değişim ve küçük eğri. */
export function Tile({ label, value, sub, delta, invert, spark, on, onClick }: {
  label: string; value: string; sub?: ReactNode; delta?: number | null; invert?: boolean; spark?: number[]; on?: boolean; onClick?: () => void;
}) {
  const body = (
    <>
      <small>{label}</small>
      <span className="st-tile-val"><strong>{value}</strong>{delta !== undefined && <Delta value={delta} invert={invert} />}</span>
      {sub && <em>{sub}</em>}
      {spark && spark.length > 1 && <Spark values={spark} />}
    </>
  );
  return onClick
    ? <button type="button" className={`card st-tile ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>{body}</button>
    : <div className="card st-tile">{body}</div>;
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 100).toFixed(2)},${(26 - (v / max) * 24).toFixed(2)}`).join('');
  return (
    <svg className="st-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** Önceki döneme göre değişim: ▲ %12 / ▼ %8. `invert`: düşüş iyi (hemen çıkma, arama sırası). */
export function Delta({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null || !Number.isFinite(value)) return <span className="st-delta flat">yeni</span>;
  const pct = Math.round(value * 100);
  if (pct === 0) return <span className="st-delta flat">±%0</span>;
  const good = invert ? pct < 0 : pct > 0;
  return <span className={`st-delta ${good ? 'up' : 'down'}`}>{pct > 0 ? '▲' : '▼'} %{Math.abs(pct)}</span>;
}

export interface Slice { label: string; value: number }

/** En büyük 4 dilim; kalanı "Diğer". Renk sırası sabit. */
function fold(items: Slice[]): Slice[] {
  const list = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  if (list.length <= 5) return list;
  return [...list.slice(0, 4), { label: 'Diğer', value: list.slice(4).reduce((s, i) => s + i.value, 0) }];
}

export function Donut({ items, unit, empty = 'Henüz veri yok.' }: { items: Slice[]; unit: string; empty?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const list = fold(items);
  const total = list.reduce((s, i) => s + i.value, 0);
  if (!total) return <p className="st-muted">{empty}</p>;
  const C = 2 * Math.PI * 40;
  let offset = 0;
  const color = (i: number) => (list[i].label === 'Diğer' ? SERIES[4] : SERIES[i]);
  return (
    <div className="st-donut">
      <div className="st-donut-ring">
        <svg viewBox="0 0 100 100" role="img" aria-label={`${unit} dağılımı`}>
          {list.map((s, i) => {
            const len = (s.value / total) * C;
            const el = (
              <circle key={s.label} cx="50" cy="50" r="40" fill="none" stroke={color(i)} strokeWidth={hover === i ? 18 : 14}
                strokeDasharray={`${Math.max(len - (list.length > 1 ? 1.2 : 0), 0.4)} ${C}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)"
                onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} />
            );
            offset += len;
            return el;
          })}
        </svg>
        <span><strong>{fmtInt(hover === null ? total : list[hover].value)}</strong><small>{hover === null ? unit : list[hover].label}</small></span>
      </div>
      <ul>
        {list.map((s, i) => (
          <li key={s.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <i style={{ background: color(i) }} /><span>{s.label}</span><b>%{Math.round((s.value / total) * 100)}</b><small>{fmtInt(s.value)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface BarItem { label: string; value: number; hint?: string; href?: string }

/** Sıralı yatay çubuklar; ilk `limit` satır, gerisi "Tümünü göster" ile. */
export function BarList({ items, empty = 'Henüz veri yok.', limit = 6, format = fmtInt }: { items: BarItem[]; empty?: string; limit?: number; format?: (n: number) => string }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return <p className="st-muted">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="st-list">
      {(all ? items : items.slice(0, limit)).map((it) => (
        <div key={it.label} className="st-bar" title={it.hint ?? it.label}>
          <i style={{ width: `${(it.value / max) * 100}%` }} />
          {it.href ? <a href={it.href} target="_blank" rel="noreferrer">{it.label}</a> : <span>{it.label}</span>}
          <b>{format(it.value)}</b>
        </div>
      ))}
      {items.length > limit && <button type="button" className="st-more" onClick={() => setAll(!all)}>{all ? 'Daha az göster' : `Tümünü göster (${items.length})`}</button>}
    </div>
  );
}

/** Ziyaretten siparişe adımlar: her adımın bir öncekine oranı. */
export function Funnel({ steps }: { steps: Slice[] }) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <ol className="st-funnel">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div><span>{s.label}</span><b>{fmtInt(s.value)}</b></div>
          <div className="st-funnel-track"><i style={{ width: `${s.value ? Math.max((s.value / max) * 100, 2) : 0}%` }} /></div>
          {i > 0 && <small>{steps[i - 1].value ? `önceki adıma göre %${Math.round((s.value / steps[i - 1].value) * 100)}` : '—'}</small>}
        </li>
      ))}
    </ol>
  );
}

/** Tek renk, açıktan koyuya: değer büyüdükçe koyulaşır. */
const heat = (v: number, max: number) => (v ? `color-mix(in srgb, var(--st-c1) ${Math.round(18 + (v / max) * 82)}%, var(--paper))` : 'var(--paper-2)');

/** Haftanın günü × saat ısı haritası. */
export function HourHeatmap({ matrix }: { matrix: number[][] }) {
  const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const max = Math.max(1, ...matrix.flat());
  const [tip, setTip] = useState<string | null>(null);
  return (
    <div>
      <div className="st-heat">
        {matrix.map((row, d) => [
          <span key={d} className="st-heat-day">{days[d]}</span>,
          ...row.map((v, h) => {
            const text = `${days[d]} ${String(h).padStart(2, '0')}:00 · ${fmtInt(v)} görüntüleme`;
            return <i key={`${d}-${h}`} style={{ background: heat(v, max) }} title={text} onPointerDown={() => setTip(text)} onPointerEnter={() => setTip(text)} />;
          }),
        ])}
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="st-heat-hour">{h % 6 === 0 ? String(h).padStart(2, '0') : ''}</span>)}
      </div>
      <p className="st-hint">{tip ?? 'Koyu kare = daha yoğun saat. Değeri görmek için karenin üzerine gelin.'}</p>
    </div>
  );
}

export interface CalendarDay { day: string; value: number }

/** Takvim: her gün bir kare; dokununca o günün ayrıntısı açılır. */
export function Calendar({ days, onPick }: { days: CalendarDay[]; onPick: (day: string) => void }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const pad = days.length ? (new Date(`${days[0].day}T12:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const month = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('tr-TR', { month: 'short', timeZone: 'UTC' });
  return (
    <div className="st-cal">
      {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((w) => <span key={w}>{w}</span>)}
      {Array.from({ length: pad }, (_, i) => <span key={`b${i}`} />)}
      {days.map((d, i) => {
        const num = Number(d.day.slice(8));
        const strong = d.value / max > 0.45;
        return (
          <button key={d.day} type="button" className={strong ? 'dark' : ''} style={{ background: heat(d.value, max) }} onClick={() => onPick(d.day)} title={`${num} ${month(d.day)}: ${fmtInt(d.value)} ziyaretçi`}>
            <small>{num}{(num === 1 || i === 0) && ` ${month(d.day)}`}</small>
            <b>{fmtInt(d.value)}</b>
          </button>
        );
      })}
    </div>
  );
}

export function Card({ title, note, children, wide }: { title: string; note?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`card st-card ${wide ? 'wide' : ''}`}>
      <h2>{title}{note && <span>{note}</span>}</h2>
      {children}
    </section>
  );
}

export function Chips<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="st-chips">
      {options.map((o) => <button key={o.id} type="button" className={value === o.id ? 'on' : ''} aria-pressed={value === o.id} disabled={disabled} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  );
}
