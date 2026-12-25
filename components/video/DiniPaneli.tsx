'use client';

import { useMemo, useState } from 'react';
import { RATIOS } from '@/lib/video/model';
import { AKIS, BASLIKLAR, DURUMLAR, GORUNUMLER, KONULAR, Konu, Soz, applySoz, fitsDay, looksFor, sozCaption, sozIn, sozSearch, sozText, wearSoz } from '@/lib/video/dini';
import { gunTarihi, kalanYazi, upcoming } from '@/lib/video/dini-gunler';
import { SITE_URL } from '@/lib/site';
import { ICalendar, ICheck, ICopy, ISearch, IShuffle } from '@/components/tasarim/ikonlar';
import { Engine, makeCut } from './motor';
import type { Change } from './paneller';
import { videoFont } from './use-studyo';
import Kare from './Kare';
import type { Plan } from '@/lib/video/model';

const PAGE = 12;
/** Önce konuya uyan zeminler, sonra aynı türden öbürleri. */
const looksOf = (soz: Soz) => Array.from(new Set([...looksFor(soz), ...GORUNUMLER.filter((g) => Boolean(g.gunluk) === (soz.tur === 'gunluk'))]));
/** `hepsi`, başlık (`b:hayat`), konu (`k:sabir`) ya da gün ve durum (`g:anneler`). */
type Filter = string;
const passes = (filter: Filter) => {
  const id = filter.slice(2);
  if (filter.startsWith('b:')) return BASLIKLAR.find((b) => b.id === id)!.uyar;
  if (filter.startsWith('k:')) return (s: Soz) => s.konu === id;
  return filter.startsWith('g:') ? (s: Soz) => fitsDay(s, id) : () => true;
};

/** Dini içerik akışı: her kare hazır bir videodur; dokununca bütün sahneleriyle kurulur, paylaşım metni hazır gelir. */
export default function DiniPaneli({ plan, change, engine, version, onPlay }: { plan: Plan; change: Change; engine: Engine; version: number; onPlay: () => void }) {
  const [filter, setFilter] = useState<Filter>('hepsi');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState(false);
  const days = useMemo(() => upcoming(Date.now()).slice(0, 4), []);
  const list = useMemo(() => {
    const found = query.trim() ? new Set(sozSearch(query)) : null;
    return AKIS.filter((s) => (!found || found.has(s)) && passes(filter)(s));
  }, [filter, query]);
  const soz = sozIn(plan);
  const show = (next: Filter) => { setFilter((now) => (now === next ? 'hepsi' : next)); setQuery(''); setShown(PAGE); };
  const put = (next: (p: Plan) => Plan) => { change(next); setCopied(false); onPlay(); };

  const { w, h } = RATIOS[plan.ratio];
  const width = 264; const height = Math.round((width * h) / w);
  const { ratio, name } = plan;
  const cards = useMemo(() => {
    const cardOf = (p: Plan) => {
      const cut = makeCut({ ...p, ratio, name, watermark: { on: false, place: 'alt' } }, null, videoFont(p.font));
      return { p, cut, at: cut.slots[0].from + (cut.slots[0].to - cut.slots[0].from) * 0.7 };
    };
    return list.slice(0, shown).map((s) => ({ s, ...cardOf(wearSoz(plan, s)) }));
    // Akış yalnız seçilen ada, boyuta ve süzgece bağlıdır; kurgudaki öbür değişiklikler kareleri yeniden kurmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, shown, ratio, name]);
  const looks = useMemo(() => (soz ? looksOf(soz).map((g) => {
    const p = { ...wearSoz(plan, soz, g), watermark: { on: false, place: 'alt' as const } };
    const cut = makeCut(p, null, videoFont(p.font));
    const slot = cut.slots[Math.min(soz.ar ? 2 : 1, cut.slots.length - 1)];
    return { g, cut, at: slot.from + (slot.to - slot.from) * 0.7 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }) : []), [soz, ratio, name]);

  return (
    <>
      {soz && (
        <div className="vid-soz">
          <b>{soz.hook}</b>
          <div className="vid-actions">
            <button type="button" className="std-chip" onClick={() => { navigator.clipboard.writeText(sozCaption(soz, SITE_URL)).then(() => setCopied(true), () => setCopied(false)); }}>
              {copied ? <ICheck size={20} /> : <ICopy size={20} />} {copied ? 'Kopyalandı' : 'Metni kopyala'}
            </button>
            <button type="button" className="std-chip" disabled={list.length < 2} onClick={() => { const rest = list.filter((s) => s.id !== soz.id); put((p) => applySoz(p, rest[Math.floor(Math.random() * rest.length)])); }}><IShuffle size={20} /> Başka söz</button>
          </div>
          <details>
            <summary>{soz.kaynak ? 'Metni ve kaynağı göster' : 'Metni göster'}</summary>
            {soz.ar && <p lang="ar" dir="rtl">{soz.ar}</p>}
            <p>{sozText(soz)}</p>
            {soz.kaynak && <small>{soz.kaynak}. Türkçe karşılık kısa anlatımdır; tamamı için kaynağa bakın.</small>}
          </details>
          {looks.length > 1 && (
            <div className="vid-serit" role="group" aria-label="Bu sözün zemini">
              {looks.map(({ g, cut, at }) => (
                <button key={g.id} type="button" aria-label={g.label} aria-pressed={plan.template === g.id} onClick={() => put((p) => wearSoz(p, soz, g))}>
                  <Kare engine={engine} cut={cut} at={at} width={132} height={Math.round((132 * h) / w)} version={version} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="vid-basliklar" role="group" aria-label="İçerik türü">
        {BASLIKLAR.map((b) => (
          <button key={b.id} type="button" aria-pressed={filter === `b:${b.id}`} style={{ backgroundImage: `url(/video-zemin/${b.foto.slice(2)}.webp)` }} onClick={() => show(`b:${b.id}`)}><b>{b.ad}</b></button>
        ))}
      </div>

      <label className="vid-find"><ISearch size={20} />
        <input className="std-input" type="search" value={query} aria-label="Söz arayın" placeholder="Arayın: sabır, anne, uyku" onChange={(e) => { setQuery(e.target.value); setFilter('hepsi'); setShown(PAGE); }} />
      </label>

      <details className="vid-daha" open={/^[kg]:/.test(filter) || undefined}>
        <summary>Yaklaşan günler ve bütün konular</summary>
        <div className="vid-days">
          {days.map((d) => (
            <button key={`${d.gun}-${d.bas}`} type="button" aria-pressed={filter === `g:${d.gun}`} onClick={() => show(`g:${d.gun}`)}>
              <ICalendar size={20} /><b>{d.ad}</b><small>{gunTarihi(d.bas)} · {kalanYazi(d.kalan)}</small>
            </button>
          ))}
        </div>
        <div className="std-chips">
          {(Object.entries(KONULAR) as [Konu, string][]).filter(([id]) => !BASLIKLAR.some((b) => b.id === id)).map(([id, label]) => (
            <button key={id} type="button" className="std-chip" aria-pressed={filter === `k:${id}`} onClick={() => show(`k:${id}`)}>{label}</button>
          ))}
          {Object.entries(DURUMLAR).map(([id, label]) => (
            <button key={id} type="button" className="std-chip" aria-pressed={filter === `g:${id}`} onClick={() => show(`g:${id}`)}>{label}</button>
          ))}
        </div>
      </details>

      <div className="vid-akis">
        {cards.map(({ s, cut, at }) => (
          <button key={s.id} type="button" aria-label={s.hook} aria-pressed={soz?.id === s.id} onClick={() => put((p) => wearSoz(p, s))}>
            <Kare engine={engine} cut={cut} at={at} width={width} height={height} version={version} />
          </button>
        ))}
      </div>
      {!list.length && <p className="std-note">Bu arama için söz bulunamadı.</p>}
      {list.length > shown && <button type="button" className="std-more" onClick={() => setShown((n) => n + PAGE)}>Daha fazla göster ({list.length - shown})</button>}
    </>
  );
}
