'use client';

import { useState } from 'react';
import {
  CAL_MARKS, CAL_MARK_LABELS, CAL_WIDE, CalMark, CalSpec, MAX_MONTH_MARKS, MAX_YEAR_MARKS, MONTHS, WEEKDAYS,
  calendarName, monthWeeks, parseCalendar,
} from '@/lib/tasarim/takvim';
import { IBack } from '../ikonlar';

interface Props {
  name: string;
  /** Yeni şekil adı; tür değişince yeni genişlik oranı da gelir. */
  onChange: (name: string, wide?: number) => void;
}

/** İşaret seçeneklerinin küçük çizimi. */
function MarkIcon({ mark }: { mark: CalMark }) {
  const d = mark === 'kalp'
    ? 'M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3a4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z'
    : mark === 'yildiz'
      ? 'M12 2.5l2.8 6.1 6.7.7-5 4.5 1.4 6.6L12 17l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z'
      : 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z';
  return <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden="true"><path d={d} fill="currentColor" /></svg>;
}

/** Seçili takvimin ayı, yılı, işareti ve işaretli günleri. */
export default function TakvimPaneli({ name, onChange }: Props) {
  const spec = parseCalendar(name);
  const [shownMonth, setShownMonth] = useState(() => (spec?.kind === 'yil' && spec.days.length ? Math.floor(spec.days[0] / 100) : 1));
  if (!spec) return null;

  const set = (next: CalSpec, wide?: number) => onChange(calendarName(next), wide);
  const month = spec.kind === 'ay' ? spec.month : shownMonth;
  const marked = new Set(spec.kind === 'ay' ? spec.days : spec.days.filter((d) => Math.floor(d / 100) === month).map((d) => d % 100));
  const limit = spec.kind === 'ay' ? MAX_MONTH_MARKS : MAX_YEAR_MARKS;
  const full = spec.days.length >= limit;

  const step = (by: number) => {
    if (spec.kind === 'yil') { set({ ...spec, year: spec.year + by, days: spec.days.filter((d) => d !== 229) }); return; }
    const total = spec.year * 12 + spec.month - 1 + by;
    set({ ...spec, year: Math.floor(total / 12), month: (total % 12) + 1, days: [] });
  };

  const toggle = (day: number) => {
    if (spec.kind === 'ay') {
      set({ ...spec, days: marked.has(day) ? spec.days.filter((d) => d !== day) : [...spec.days, day] });
      return;
    }
    const md = month * 100 + day;
    set({ ...spec, days: spec.days.includes(md) ? spec.days.filter((d) => d !== md) : [...spec.days, md] });
  };

  const switchKind = (kind: CalSpec['kind']) => {
    if (kind === spec.kind) return;
    if (kind === 'yil') set({ kind, year: spec.year, mark: spec.mark, days: spec.kind === 'ay' ? spec.days.map((d) => spec.month * 100 + d) : [] }, CAL_WIDE.yil);
    else set({ kind, year: spec.year, month, mark: spec.mark, days: spec.kind === 'yil' ? spec.days.filter((d) => Math.floor(d / 100) === month).map((d) => d % 100) : [] }, CAL_WIDE.ay);
  };

  return (
    <div className="std-cal-panel">
      <div className="std-segment" role="group" aria-label="Takvim türü">
        <button type="button" aria-pressed={spec.kind === 'ay'} onClick={() => switchKind('ay')}>Bir ay</button>
        <button type="button" aria-pressed={spec.kind === 'yil'} onClick={() => switchKind('yil')}>Bütün yıl</button>
      </div>

      <div className="std-cal-nav">
        <button type="button" className="std-icon-btn is-boxed" aria-label={spec.kind === 'ay' ? 'Önceki ay' : 'Önceki yıl'} onClick={() => step(-1)}><IBack /></button>
        <b>{spec.kind === 'ay' ? `${MONTHS[spec.month - 1]} ${spec.year}` : spec.year}</b>
        <button type="button" className="std-icon-btn is-boxed is-flip" aria-label={spec.kind === 'ay' ? 'Sonraki ay' : 'Sonraki yıl'} onClick={() => step(1)}><IBack /></button>
      </div>

      {spec.kind === 'yil' && (
        <div className="std-cal-months" role="group" aria-label="Gün işaretlenecek ay">
          {MONTHS.map((m, i) => {
            const count = spec.days.filter((d) => Math.floor(d / 100) === i + 1).length;
            return (
              <button key={m} type="button" className="std-chip" aria-pressed={month === i + 1} onClick={() => setShownMonth(i + 1)}>
                {m.slice(0, 3)}{count ? ` · ${count}` : ''}
              </button>
            );
          })}
        </div>
      )}

      <h3 className="std-sub">İşaretlemek istediğiniz günlere dokunun</h3>
      <div className="std-cal" role="group" aria-label={`${MONTHS[month - 1]} günleri`}>
        {WEEKDAYS.map((d) => <span key={d} aria-hidden="true">{d}</span>)}
        {monthWeeks(spec.year, month).flat().map((day, i) => (day ? (
          <button key={i} type="button" aria-pressed={marked.has(day)} disabled={!marked.has(day) && full} onClick={() => toggle(day)}>{day}</button>
        ) : <i key={i} />))}
      </div>
      {full && <p className="std-warn" role="status">En çok {limit} gün işaretlenebilir.</p>}

      <h3 className="std-sub">İşaret</h3>
      <div className="std-row">
        {CAL_MARKS.map((m) => (
          <button key={m} type="button" className="std-chip" aria-pressed={spec.mark === m} onClick={() => set({ ...spec, mark: m })}>
            <MarkIcon mark={m} />{CAL_MARK_LABELS[m]}
          </button>
        ))}
        {spec.days.length > 0 && (
          <button type="button" className="std-chip" onClick={() => set({ ...spec, days: [] })}>İşaretleri temizle</button>
        )}
      </div>
    </div>
  );
}
