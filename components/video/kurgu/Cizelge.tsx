'use client';

// Zaman çizelgesi: ortadaki çizgi sabittir, altındaki şerit kayar. Uçtan kısaltma, basılı tutup taşıma ve iki parmakla yakınlaştırma.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IPlus } from '@/components/tasarim/ikonlar';
import { Clip, Layer, Project, SoundItem, lengthOf, moveClip, moveItem, rowsOf, snap, snapPoints, startsOf, trimClip, trimItem } from '@/lib/video/kurgu/proje';
import { JOINS } from '@/lib/video/kurgu/katalog';
import type { Rhythm } from '@/lib/video/ritim';
import { peaks } from '../ses';
import { IJoin } from './simge';
import type { Change, Player } from './use-masa';
import type { Thumbs } from './use-kucuk';

export const MIN_PPS = 12; export const MAX_PPS = 240;
const TILE = 40; const HOLD_MS = 320;
interface Props {
  p: Project; change: Change; player: Player; pps: number; onPps: (n: number) => void; sel: string | null; onSel: (id: string | null) => void;
  thumbs: Thumbs; rhythmOf: (track: string) => Rhythm | null; onJoin: (id: string) => void; onAdd: () => void;
}
const stamp = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${Math.round(s * 10) / 10}`.replace('.', ','));

/** Sürükleme: basılı parmağın yatay yolu. `hold` verilirse basılı tutunca başlar; önce kayarsa şerit kayar. */
function drag(e: React.PointerEvent, o: { hold?: boolean; onStart?: () => void; onMove: (dx: number, x: number) => void; onEnd: (moved: boolean) => void }) {
  const el = e.currentTarget as HTMLElement; const id = e.pointerId; const x0 = e.clientX; const y0 = e.clientY; let on = false; let moved = false;
  const begin = () => { on = true; try { el.setPointerCapture(id); } catch { /* parmak kalkmış olabilir */ } o.onStart?.(); };
  const timer = o.hold ? window.setTimeout(() => { begin(); navigator.vibrate?.(12); }, HOLD_MS) : 0;
  if (!o.hold) begin();
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    if (!on) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) finish(); return; }
    if (Math.abs(ev.clientX - x0) > 3) moved = true;
    if (moved) o.onMove(ev.clientX - x0, ev.clientX);
  };
  const still = (ev: TouchEvent) => { if (on && ev.cancelable) ev.preventDefault(); };
  const finish = () => {
    window.clearTimeout(timer); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', finish); window.removeEventListener('touchmove', still);
    if (on) o.onEnd(moved);
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', finish); window.addEventListener('pointercancel', finish); window.addEventListener('touchmove', still, { passive: false });
}

export default function Cizelge({ p, change, player, pps, onPps, sel, onSel, thumbs, rhythmOf, onJoin, onAdd }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [half, setHalf] = useState(180);
  const [lift, setLift] = useState<{ id: string; dx: number; to: number } | null>(null);
  const total = lengthOf(p); const starts = useMemo(() => startsOf(p.clips), [p.clips]);
  const live = useRef({ p, pps, total }); live.current = { p, pps, total };
  /** Programın kaydırdığı yer: kullanıcının kaydırmasından ayrılır. */
  const expected = useRef(0);
  const { seek, listen, stop, playing, time } = player;
  const goTo = useCallback((t: number) => { const el = box.current; if (!el) return; const x = t * live.current.pps; if (Math.abs(el.scrollLeft - x) > 0.5) el.scrollLeft = x; expected.current = el.scrollLeft; }, []);
  useEffect(() => listen(goTo), [listen, goTo]);
  useEffect(() => { goTo(time()); }, [pps, half, total, goTo, time]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    // Telefonda panel açıkken çizelge gizlidir: 0 genişlik ölçülmez, dönünce aynı ana kaydırılır.
    const fit = () => { if (!el.clientWidth) return; setHalf(el.clientWidth / 2); goTo(time()); };
    const o = new ResizeObserver(fit); o.observe(el); fit();
    return () => o.disconnect();
  }, [goTo, time]);
  const onScroll = () => {
    const el = box.current; if (!el || !el.clientWidth || Math.abs(el.scrollLeft - expected.current) < 1.5) return;
    expected.current = el.scrollLeft; seek(el.scrollLeft / live.current.pps);
  };

  // İki parmakla ya da Ctrl ve tekerlekle yakınlaştırma; ortadaki an yerinde kalır.
  useEffect(() => {
    const el = box.current; if (!el) return;
    let from = 0; let base = 0;
    const gap = (e: TouchEvent) => Math.abs(e.touches[0].clientX - e.touches[1].clientX) + 40;
    const zoom = (n: number) => onPps(Math.min(MAX_PPS, Math.max(MIN_PPS, n)));
    const start = (e: TouchEvent) => { if (e.touches.length === 2) { from = gap(e); base = live.current.pps; } };
    const move = (e: TouchEvent) => { if (e.touches.length === 2 && from) { e.preventDefault(); zoom((base * gap(e)) / from); } };
    const end = () => { from = 0; };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(live.current.pps * Math.exp(-e.deltaY * 0.004)); return; }
      if (!e.shiftKey && Math.abs(e.deltaX) < Math.abs(e.deltaY) && el.scrollHeight <= el.clientHeight + 2) { e.preventDefault(); el.scrollLeft += e.deltaY; }
    };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('wheel', wheel); };
  }, [onPps]);

  /** Kenar yakındaki sınıra, vuruşa ya da oynatma çizgisine yapışır. */
  const stick = (t: number, skip: string, reach = 8) => snap(t, snapPoints(live.current.p, skip, [time(), ...player.pulse.beats]), reach / live.current.pps) ?? t;
  const edge = (e: React.PointerEvent, x: { id: string; len: number }, at: number, side: 'sol' | 'sag', clip: boolean) => {
    e.stopPropagation(); e.preventDefault(); stop();
    const base = live.current.p; const tag = `uc-${x.id}-${Date.now()}`; const t0 = side === 'sol' ? at : at + x.len;
    drag(e, {
      onMove: (dx) => { const raw = t0 + dx / live.current.pps; const d = (clip && side === 'sol' ? raw : stick(raw, x.id)) - t0; change(() => (clip ? trimClip : trimItem)(base, x.id, side, d), tag); },
      onEnd: () => undefined,
    });
  };
  const grab = (e: React.PointerEvent, x: Layer | SoundItem) => {
    if (e.button) return;
    // Seçili olmayan öğede kaydırma öncelikli: taşımak için basılı tutulur.
    const base = live.current.p; const tag = `yer-${x.id}-${Date.now()}`;
    drag(e, {
      hold: sel !== x.id, onStart: () => { stop(); onSel(x.id); },
      onMove: (dx) => { const at = x.at + dx / live.current.pps; const a = stick(at, x.id); const b = stick(at + x.len, x.id) - x.len; const best = a !== at ? a : b; change(() => moveItem(base, x.id, best), tag); },
      onEnd: () => undefined,
    });
  };
  const carry = (e: React.PointerEvent, c: Clip, i: number) => {
    if (e.button || p.clips.length < 2) return;
    let to = i;
    drag(e, {
      hold: true, onStart: () => { stop(); onSel(c.id); setLift({ id: c.id, dx: 0, to: i }); },
      onMove: (dx) => {
        const mid = (starts[i] + c.len / 2) * live.current.pps + dx;
        to = p.clips.filter((o, k) => o.id !== c.id && (starts[k] + o.len / 2) * live.current.pps < mid).length;
        setLift({ id: c.id, dx, to });
      },
      onEnd: () => { setLift(null); if (to !== i) change((q) => moveClip(q, c.id, to)); },
    });
  };

  const layerRows = useMemo(() => rowsOf(p.layers), [p.layers]); const soundRows = useMemo(() => rowsOf(p.sounds), [p.sounds]);
  const step = [0.5, 1, 2, 5, 10, 15, 30].find((s) => s * pps >= 56) ?? 60;
  const marks = Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => i * step);
  const ends = (x: { id: string; len: number }, at: number, clip = false) => sel === x.id && (
    <>
      <i className="kur-end is-l" onPointerDown={(e) => edge(e, x, at, 'sol', clip)} aria-hidden="true" />
      <i className="kur-end is-r" onPointerDown={(e) => edge(e, x, at, 'sag', clip)} aria-hidden="true" />
    </>
  );
  const pickItem = (id: string) => onSel(sel === id ? null : id);
  // Bırakılacak yerin çizgisi, taşınan klip çıkarılmış sıraya göre.
  const mark = lift && (() => { const rest = p.clips.map((c, k) => ({ c, at: starts[k] })).filter((x) => x.c.id !== lift.id); const at = rest[lift.to]; const last = rest[rest.length - 1]; return at ? at.at : last.at + last.c.len; })();

  return (
    <div className="kur-time">
      <div className="kur-scroll" ref={box} onScroll={onScroll} onPointerDown={() => { if (playing) stop(); }} onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.bos) onSel(null); }}>
        <div className="kur-lane-all" data-bos="1" style={{ width: total * pps + half * 2, paddingInline: half }}>
          <div className="kur-ruler" data-bos="1" aria-hidden="true">
            {marks.map((t) => <span key={t} style={{ left: t * pps }}>{stamp(t)}</span>)}
            {player.pulse.bars.map((b) => <u key={b} style={{ left: b * pps }} />)}
          </div>
          <div className="kur-row is-main">
            {p.clips.map((c, i) => {
              const w = c.len * pps; const t = thumbs.of(c); const up = lift?.id === c.id;
              return (
                <div key={c.id} className={`kur-clip${sel === c.id ? ' is-on' : ''}${up ? ' is-up' : ''}`} style={{ left: starts[i] * pps, width: w, transform: up ? `translateX(${lift!.dx}px) scale(.94)` : undefined }}>
                  <button type="button" onClick={() => pickItem(c.id)} onPointerDown={(e) => carry(e, c, i)} onContextMenu={(e) => e.preventDefault()} aria-pressed={sel === c.id} aria-label={`${i + 1}. klip, ${c.name || c.kind}, ${stamp(c.len)} saniye`}>
                    {t && (t.frames > 1 ? Array.from({ length: Math.min(80, Math.ceil(w / TILE)) }, (_, k) => {
                      const at = c.in + ((k * TILE + TILE / 2) / pps) * c.speed; const n = Math.min(t.frames - 1, Math.max(0, Math.floor((at / Math.max(0.01, c.total)) * t.frames)));
                      return <span key={k} style={{ left: k * TILE, width: TILE, backgroundImage: `url(${t.url})`, backgroundSize: `${t.frames * 100}% auto`, backgroundPosition: `${t.frames > 1 ? (n / (t.frames - 1)) * 100 : 0}% 50%` }} />;
                    }) : <span className="is-still" style={{ backgroundImage: `url(${t.url})` }} />)}
                    <b>{c.speed !== 1 ? `${String(c.speed).replace('.', ',')}x · ` : ''}{stamp(c.len)} sn</b>
                  </button>
                  {ends(c, starts[i], true)}
                </div>
              );
            })}
            {!lift && p.clips.map((c, i) => i > 0 && !sel && (
              <button key={`g-${c.id}`} type="button" className={`kur-join${c.join.kind === 'kesme' ? '' : ' is-set'}`} style={{ left: starts[i] * pps }} onClick={() => onJoin(c.id)} aria-label={`${i}. ve ${i + 1}. klip arasındaki geçiş: ${JOINS[c.join.kind as keyof typeof JOINS] ?? 'Kesme'}`}><i><IJoin size={16} /></i></button>
            ))}
            {mark !== null && <i className="kur-drop" style={{ left: mark * pps }} />}
            <button type="button" className="kur-add" style={{ left: (p.clips.length ? total : 0) * pps + 8 }} onClick={onAdd} aria-label="Video, fotoğraf ya da kupa ekleyin"><IPlus size={24} /></button>
          </div>
          {layerRows.map((row, r) => (
            <div key={`k${r}`} className="kur-row" data-bos="1">
              {row.map((l) => (
                <div key={l.id} className={`kur-item is-${l.kind}${sel === l.id ? ' is-on' : ''}`} style={{ left: l.at * pps, width: Math.max(6, l.len * pps - 1) }}>
                  <button type="button" onClick={() => { if (sel !== l.id) onSel(l.id); }} onPointerDown={(e) => grab(e, l)} onContextMenu={(e) => e.preventDefault()} aria-pressed={sel === l.id}>{l.text ? l.text.text || 'Yazı' : { cikartma: 'Çıkartma', foto: 'Fotoğraf', video: 'Video', yazi: 'Yazı' }[l.kind]}</button>
                  {ends(l, l.at)}
                </div>
              ))}
            </div>
          ))}
          {soundRows.map((row, r) => (
            <div key={`s${r}`} className="kur-row" data-bos="1">
              {row.map((s) => (
                <div key={s.id} className={`kur-item is-${s.kind}${sel === s.id ? ' is-on' : ''}`} style={{ left: s.at * pps, width: Math.max(6, Math.min(s.len, total - s.at) * pps - 1) }}>
                  <button type="button" onClick={() => { if (sel !== s.id) onSel(s.id); }} onPointerDown={(e) => grab(e, s)} onContextMenu={(e) => e.preventDefault()} aria-pressed={sel === s.id}><Dalga s={s} rhythm={rhythmOf(s.track)} />{s.name}</button>
                  {ends(s, s.at)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <i className="kur-head" aria-hidden="true" />
    </div>
  );
}

/** Sesin dalgası; ritim çözülmeden boş kalır. */
function Dalga({ s, rhythm }: { s: SoundItem; rhythm: Rhythm | null }) {
  const path = useMemo(() => {
    if (!rhythm) return '';
    const all = peaks(rhythm, Math.min(1600, Math.ceil(s.total * 4))); const a = Math.floor((s.in / s.total) * all.length); const b = Math.ceil(((s.in + s.len) / s.total) * all.length);
    const part = all.slice(a, Math.max(a + 2, b));
    return part.map((v, i) => `M${i + 0.5} ${10 - v * 9}V${10 + v * 9}`).join('') + `|${part.length}`;
  }, [rhythm, s.in, s.len, s.total]);
  if (!path) return null;
  const [d, n] = path.split('|');
  return <svg viewBox={`0 0 ${n} 20`} preserveAspectRatio="none" aria-hidden="true"><path d={d} stroke="currentColor" strokeWidth=".6" /></svg>;
}
