'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ICheck, IClose, IDown, IMusic, IPlus } from '@/components/tasarim/ikonlar';
import { AKIS_GRUPLARI, AkisGrubu, AkisKaresi, akisKareleri } from '@/lib/video/akis';
import { HAVALAR, Hava } from '@/lib/video/ilahiler';
import { TREND_STILLER, TrendStil } from '@/lib/video/trend-muzikler';
import { Plan, RATIOS } from '@/lib/video/model';
import type { VideoTemplate } from '@/lib/video/sablonlar';
import { Engine, makeCut } from './motor';
import { videoFont } from './use-studyo';
import Kare from './Kare';

/** Kaydırma durunca seçilir (ms). */
const SETTLE = 110;

/** Bekleyen karenin duran görüntüsü: yazının ve kupanın birlikte göründüğü an. */
function Afis({ engine, version, plan }: { engine: Engine; version: number; plan: Plan }) {
  const { cut, at } = useMemo(() => {
    const made = makeCut(plan, null, videoFont(plan.font));
    const slot = made.slots[0];
    return { cut: made, at: slot.from + (slot.to - slot.from) * 0.7 };
  }, [plan]);
  const { w, h } = RATIOS[plan.ratio];
  return <Kare engine={engine} cut={cut} at={at} width={270} height={Math.round((270 * h) / w)} version={version} />;
}

interface Props {
  engine: Engine | null; version: number; ready: boolean;
  /** Açıldığı andaki kurgu; `edited` ise ilk kare olarak durur ve kaybolmaz. */
  plan: Plan; edited: boolean;
  own: VideoTemplate[]; auto: (n: number, now: Plan) => Plan;
  /** Oynayan önizleme; yalnız ekrandaki karede durur. */
  live: React.ReactNode;
  /** `ahead`: sırayla gelecek kurgular; sesleri önceden hazırlanır. */
  onShow: (p: Plan, ahead: Plan[]) => void; onUse: (edited: boolean) => void; onClose: () => void;
  /** Tek tuşla Paylaşım Paneli havuzuna ekler (yalnız yönetici). */
  onPool?: (key: string) => void; poolBusy?: string; poolDone?: Set<string>; onCancelPool?: () => void;
}

/** Telefonda ilk ekran: hazır videolar parmakla kaydırılır, beğenilen tek düğmeyle alınır ya da havuza gönderilir. */
export default function Akis({ engine, version, ready, plan, edited, own, auto, live, onShow, onUse, onClose, onPool, poolBusy, poolDone, onCancelPool }: Props) {
  const [base] = useState(plan);
  const [grup, setGrup] = useState<AkisGrubu>('size');
  const [at, setAt] = useState(0);
  const [havalar, setHavalar] = useState<Record<string, Hava | TrendStil>>({});
  const list = useRef<HTMLDivElement>(null);
  const items = useMemo<AkisKaresi[]>(() => {
    if (!ready) return [];
    const found = akisKareleri(grup, own, auto);
    return edited && grup === 'size' ? [{ id: 'sizin', label: 'Düzenlediğiniz video', alt: 'Kaldığınız yerden sürdürün', plan: () => base }, ...found] : found;
    // Renk ya da şablon kitaplığı sonradan gelince sıra değişmesin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, grup, edited, base]);
  const made = useMemo(() => new Map<string, Plan>(), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const planOf = (item: AkisKaresi) => {
    const key = `${item.id}:${havalar[item.id] ?? ''}`;
    if (!made.has(key)) made.set(key, item.plan(base, havalar[item.id]));
    return made.get(key)!;
  };
  const item = items[Math.min(at, items.length - 1)];
  const hava = item?.ilahi ? (havalar[item.id] as Hava | undefined) ?? item.ilahi.hava : null;
  const stil = item?.trend ? (havalar[item.id] as TrendStil | undefined) ?? item.trend.stil : null;

  const show = useRef(onShow);
  show.current = onShow;
  const shown = useRef('');
  useEffect(() => {
    if (!item) return;
    const key = `${grup}:${item.id}:${hava ?? stil ?? ''}`;
    if (shown.current === key) return;
    shown.current = key;
    show.current(planOf(item), [items[at + 1], items[at + 2], items[at - 1]].filter(Boolean).map(planOf));
  });

  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const settle = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = list.current; const first = el?.firstElementChild;
      if (el && first) setAt(Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / first.getBoundingClientRect().height))));
    }, SETTLE);
  };
  const go = (n: number) => {
    const next = Math.max(0, Math.min(items.length - 1, n));
    const el = list.current;
    el?.children[next]?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(at + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(at - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const pickGroup = (id: AkisGrubu) => { window.clearTimeout(timer.current); if (list.current) list.current.scrollTop = 0; setAt(0); setGrup(id); };
  const groups = Object.entries({ ...AKIS_GRUPLARI, ...(own.length ? { kendi: 'Kaydettiklerim' } : {}) }) as [AkisGrubu, string][];
  const itemKey = item ? `${grup}:${item.id}:${hava ?? stil ?? ''}` : '';
  const inPool = Boolean(itemKey && poolDone?.has(itemKey));

  return (
    <div className="vid vid-sec">
      <header>
        <button type="button" className="std-icon-btn" onClick={onClose} aria-label="Kapat"><IClose /></button>
        <nav aria-label="Taslak türü">
          {groups.map(([id, name]) => <button key={id} type="button" aria-pressed={grup === id} onClick={() => pickGroup(id)}>{name}</button>)}
        </nav>
      </header>
      <div ref={list} className="vid-sec-liste" onScroll={settle} style={{ ['--oran' as string]: RATIOS[base.ratio].w / RATIOS[base.ratio].h }} tabIndex={0} role="group" aria-label={`${groups.find(([id]) => id === grup)?.[1]}: ${items.length} taslak`}>
        {!ready && <p className="vid-sec-bekle" role="status">Kupa hazırlanıyor…</p>}
        {engine && items.map((x, i) => (
          <section key={`${grup}-${x.id}`} aria-hidden={i !== at}>
            {Math.abs(i - at) <= 2 && <Afis engine={engine} version={version} plan={planOf(x)} />}
            {i === at && live}
          </section>
        ))}
      </div>
      <footer>
        {item && (
          <>
            <div className="vid-sec-ad" aria-live="polite">
              <b>{(item.ilahi || item.trend) && <IMusic size={18} />}<span>{item.label}</span></b>
              <small>{item.alt}</small>
            </div>
            <div className="vid-sec-nav">
              <button type="button" className="std-icon-btn vid-sec-onceki" disabled={at <= 0 || Boolean(poolBusy)} onClick={() => go(at - 1)} aria-label="Önceki taslak"><IDown /></button>
              <button type="button" className="std-icon-btn vid-sec-sonraki" disabled={at >= items.length - 1 || Boolean(poolBusy)} onClick={() => go(at + 1)} aria-label="Sonraki taslak"><IDown /></button>
            </div>
            {hava && (
              <div className="vid-sec-hava" role="group" aria-label="Videonun havası">
                {(Object.entries(HAVALAR) as [Hava, string][]).map(([id, name]) => <button key={id} type="button" disabled={Boolean(poolBusy)} aria-pressed={hava === id} onClick={() => setHavalar((h) => ({ ...h, [item.id]: id }))}>{name}</button>)}
              </div>
            )}
            {stil && (
              <div className="vid-sec-hava" role="group" aria-label="Kurgu stili">
                {(Object.entries(TREND_STILLER) as [TrendStil, string][]).map(([id, name]) => <button key={id} type="button" disabled={Boolean(poolBusy)} aria-pressed={stil === id} onClick={() => setHavalar((h) => ({ ...h, [item.id]: id }))}>{name}</button>)}
              </div>
            )}
            <div className={`vid-sec-eylem${onPool ? ' has-pool' : ''}`}>
              {onPool && (
                poolBusy ? (
                  <button type="button" className="btn vid-sec-havuz is-busy" onClick={onCancelPool}>
                    <span>{poolBusy}</span>
                  </button>
                ) : (
                  <button type="button" className={`btn vid-sec-havuz${inPool ? ' is-done' : ''}`} disabled={!ready} onClick={() => onPool(itemKey)}>
                    {inPool ? <ICheck size={18} /> : <IPlus size={18} />}
                    <span>{inPool ? 'Havuzda' : 'Havuza ekle'}</span>
                  </button>
                )
              )}
              <button type="button" className="btn vid-sec-kullan" disabled={Boolean(poolBusy)} onClick={() => onUse(item.id === 'sizin')}>{item.id === 'sizin' ? 'Düzenlemeye dön' : 'Bunu kullan'}</button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
