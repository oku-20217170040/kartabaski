'use client';

import { useMemo, useState } from 'react';
import { RATIOS } from '@/lib/video/model';
import { DURUMLAR, GORUNUMLER, KONULAR, Konu, SOZLER, Soz, TURLER, applySoz, dressSoz, fitsDay, isDini, looksFor, sozCaption, sozIn, sozSearch, sozText } from '@/lib/video/dini';
import { gunTarihi, kalanYazi, upcoming } from '@/lib/video/dini-gunler';
import { SITE_URL } from '@/lib/site';
import { ICalendar, ICheck, ICopy, ISearch, IShuffle } from '@/components/tasarim/ikonlar';
import { Engine, makeCut } from './motor';
import type { Change } from './paneller';
import { videoFont } from './use-studyo';
import Kare from './Kare';
import type { Plan } from '@/lib/video/model';

const PAGE = 20;
type Filter = { by: 'hepsi' } | { by: 'konu'; id: Konu } | { by: 'gun'; id: string };

/** Ayet, hadis, dua ve mübarek gün sözleri: seçilen söz bütün sahneleriyle kurulur, paylaşım metni hazır gelir. */
export default function DiniPaneli({ plan, change, engine, version, onPlay }: { plan: Plan; change: Change; engine: Engine; version: number; onPlay: () => void }) {
  const [filter, setFilter] = useState<Filter>({ by: 'hepsi' });
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState(false);
  const days = useMemo(() => upcoming(Date.now()).slice(0, 4), []);
  const list = useMemo(() => {
    const found = query.trim() ? sozSearch(query) : SOZLER;
    return found.filter((s) => filter.by === 'hepsi' || (filter.by === 'konu' ? s.konu === filter.id : fitsDay(s, filter.id)));
  }, [filter, query]);
  const soz = sozIn(plan);
  const show = (next: Filter) => { setFilter(next); setShown(PAGE); };
  const use = (s: Soz) => { change((p) => applySoz(p, s)); setCopied(false); onPlay(); };
  const isOn = (by: Filter['by'], id?: string) => filter.by === by && (!id || (filter as { id: string }).id === id);

  const { w, h } = RATIOS[plan.ratio];
  const width = 220; const height = Math.round((width * h) / w);
  const { ratio, name } = plan;
  const looks = useMemo(() => {
    if (!soz) return [];
    const fit = new Set(looksFor(soz).map((g) => g.id));
    return [...GORUNUMLER].sort((a, b) => Number(fit.has(b.id)) - Number(fit.has(a.id))).map((g) => {
      const p = { ...dressSoz(g, soz), ratio, name, watermark: { on: false, place: 'alt' as const } };
      const cut = makeCut(p, null, videoFont(p.font));
      const slot = cut.slots[Math.min(soz.ar ? 2 : 1, cut.slots.length - 1)];
      return { g, cut, at: slot.from + (slot.to - slot.from) * 0.7 };
    });
  }, [soz, ratio, name]);

  return (
    <>
      {soz && (
        <div className="vid-soz">
          <b>{soz.hook}</b>
          {soz.ar && <p lang="ar" dir="rtl">{soz.ar}</p>}
          <p>{sozText(soz)}</p>
          {soz.kaynak && <small>{soz.kaynak}</small>}
          <div className="vid-actions">
            <button type="button" className="std-chip" onClick={() => { navigator.clipboard.writeText(sozCaption(soz, SITE_URL)).then(() => setCopied(true), () => setCopied(false)); }}>
              {copied ? <ICheck size={20} /> : <ICopy size={20} />} {copied ? 'Kopyalandı' : 'Paylaşım metnini kopyala'}
            </button>
            <button type="button" className="std-chip" disabled={list.length < 2} onClick={() => { const rest = list.filter((s) => s.id !== soz.id); if (rest.length) use(rest[Math.floor(Math.random() * rest.length)]); }}><IShuffle size={20} /> Başka söz</button>
          </div>
        </div>
      )}

      <div className="vid-field">
        <span className="std-sub">Yaklaşan günler</span>
        <div className="vid-days">
          {days.map((d) => (
            <button key={`${d.gun}-${d.bas}`} type="button" aria-pressed={isOn('gun', d.gun)} onClick={() => { setQuery(''); show(isOn('gun', d.gun) ? { by: 'hepsi' } : { by: 'gun', id: d.gun }); }}>
              <ICalendar size={20} /><b>{d.ad}</b><small>{gunTarihi(d.bas)} · {kalanYazi(d.kalan)}</small>
            </button>
          ))}
        </div>
      </div>

      <label className="vid-field"><span className="std-sub">Söz arayın</span>
        <span className="vid-find"><ISearch size={20} /><input className="std-input" type="search" value={query} placeholder="Ör. sabır, anne, Tirmizî" onChange={(e) => { setQuery(e.target.value); show({ by: 'hepsi' }); }} /></span>
      </label>
      <div className="vid-pick">
        <label className="vid-field"><span className="std-sub">Konu</span>
          <select className="std-input" value={filter.by === 'konu' ? filter.id : ''} onChange={(e) => show(e.target.value ? { by: 'konu', id: e.target.value as Konu } : { by: 'hepsi' })}>
            <option value="">Bütün konular</option>
            {(Object.entries(KONULAR) as [Konu, string][]).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="vid-field"><span className="std-sub">Kime, ne için?</span>
          <select className="std-input" value={filter.by === 'gun' && filter.id in DURUMLAR ? filter.id : ''} onChange={(e) => { setQuery(''); show(e.target.value ? { by: 'gun', id: e.target.value } : { by: 'hepsi' }); }}>
            <option value="">Fark etmez</option>
            {Object.entries(DURUMLAR).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </div>

      <ul className="vid-sozler">
        {list.slice(0, shown).map((s) => (
          <li key={s.id}>
            <button type="button" aria-pressed={soz?.id === s.id} onClick={() => use(s)}>
              <b>{s.hook}</b>
              <span>{sozText(s)}</span>
              <small>{s.kaynak ?? TURLER[s.tur]}{s.ar ? ' · Arapçasıyla' : ''}</small>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="std-note">Bu arama için söz bulunamadı.</p>}
      {list.length > shown && <button type="button" className="std-more" onClick={() => setShown((n) => n + PAGE)}>Daha fazla göster ({list.length - shown})</button>}

      {looks.length > 0 && (
        <div className="vid-field"><span className="std-sub">Bu sözün görünümü</span>
          <div className="vid-templates">
            {looks.map(({ g, cut, at }) => (
              <div key={g.id} className="vid-template">
                <button type="button" aria-pressed={isDini(plan) && plan.template === g.id} onClick={() => { change((p) => ({ ...dressSoz(g, soz!), name: p.name, ratio: p.ratio, watermark: p.watermark })); onPlay(); }}>
                  <Kare engine={engine} cut={cut} at={at} width={width} height={height} version={version} /><b>{g.label}</b>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="std-note">Türkçe karşılıklar kısa anlatımdır; ayetin ya da hadisin tamamı için yanındaki kaynağa bakın.</p>
    </>
  );
}
