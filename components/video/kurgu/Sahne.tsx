'use client';

// Önizleme: seçili öğe parmakla taşınır, iki parmakla büyür ve döner; köşesinden fareyle de olur.
import { useEffect, useRef, useState } from 'react';
import { IPencil, ISize, ITrash } from '@/components/tasarim/ikonlar';
import { Layer, Place, Project } from '@/lib/video/kurgu/proje';
import type { Kit } from './uret';

interface Props {
  canvas: React.RefObject<HTMLCanvasElement>; kit: Kit | null; p: Project; layers: Layer[]; width: number; height: number; version: number;
  sel: Layer | null; /** Seçili klip de sahnede taşınabilir. */ clip: { id: string; place: Place } | null;
  playing: boolean; at: () => number; onPick: (id: string | null) => void; onPlace: (id: string, place: Place, tag: string) => void; onRemove: (id: string) => void; onEdit: (id: string) => void; onTap: () => void; children?: React.ReactNode;
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const NEAR = 0.018;

export default function Sahne({ canvas, kit, p, layers, width, height, version, sel, clip, playing, at, onPick, onPlace, onRemove, onEdit, onTap, children }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const [guide, setGuide] = useState({ x: false, y: false });
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => { setBox(sel && kit ? kit.stage.box(sel, kit.frames, width, height) : null); }, [sel, kit, width, height, version]);

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const from = useRef<{ place: Place; id: string; cx: number; cy: number; gap: number; turn: number; tag: string; moved: boolean } | null>(null);
  const spot = (e: { clientX: number; clientY: number }) => { const r = area.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const hit = (x: number, y: number): Layer | null => {
    if (!kit) return null;
    const t = at();
    return [...layers].reverse().find((l) => {
      if (t < l.at || t >= l.at + l.len) return false;
      const b = kit.stage.box(l, kit.frames, width, height); const dx = (x - l.place.x) * width; const dy = (y - l.place.y) * height; const c = Math.cos(-l.place.rot); const s = Math.sin(-l.place.rot);
      return Math.abs(dx * c - dy * s) <= b.w / 2 + width * 0.03 && Math.abs(dx * s + dy * c) <= b.h / 2 + width * 0.03;
    }) ?? null;
  };
  const target = sel ?? clip;
  const measure = () => { const [a, b] = Array.from(fingers.current.values()); return b ? { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, gap: Math.max(1, Math.hypot((a.x - b.x) * width, (a.y - b.y) * height)), turn: Math.atan2((a.y - b.y) * height, (a.x - b.x) * width) } : { cx: a.x, cy: a.y, gap: 0, turn: 0 }; };
  const begin = (o: { id: string; place: Place }, moved = false) => { from.current = { id: o.id, place: o.place, ...measure(), tag: from.current?.tag ?? `sahne-${o.id}-${Date.now()}`, moved }; };
  const down = (e: React.PointerEvent) => {
    if (playing || e.button) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const s = spot(e); fingers.current.set(e.pointerId, s);
    if (fingers.current.size === 1) {
      from.current = null;
      const under = hit(s.x, s.y);
      if (under && under.id !== sel?.id) { onPick(under.id); begin(under); return; }
      // Seçili öğenin dışına dokunuş seçimi kaldırır; klip seçiliyken her yerden taşınır.
      if (target && (under || !sel)) begin(target);
    } else if (target) begin(target, from.current?.moved);
  };
  const move = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, spot(e));
    const f = from.current; if (!f) return;
    const now = measure();
    if (!f.moved && Math.hypot((now.cx - f.cx) * width, (now.cy - f.cy) * height) < width * 0.012 && !now.gap) return;
    f.moved = true;
    let x = f.place.x + now.cx - f.cx; let y = f.place.y + now.cy - f.cy; let rot = f.place.rot + (now.gap && f.gap ? now.turn - f.turn : 0);
    const gx = Math.abs(x - 0.5) < NEAR; const gy = Math.abs(y - 0.5) < NEAR; if (gx) x = 0.5; if (gy) y = 0.5;
    const right = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(rot - right) < 0.06) rot = right;
    setGuide({ x: gx, y: gy });
    onPlace(f.id, { ...f.place, x: clamp(x, -0.6, 1.6), y: clamp(y, -0.6, 1.6), rot, scale: clamp(f.place.scale * (now.gap && f.gap ? now.gap / f.gap : 1), 0.1, 8) }, f.tag);
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    const f = from.current;
    if (fingers.current.size === 1 && target) { begin(target, true); return; }
    if (fingers.current.size) return;
    setGuide({ x: false, y: false }); from.current = null;
    if (e.type === 'pointerup' && !f?.moved) { const s = spot(e); const under = hit(s.x, s.y); if (!under) { if (sel) onPick(null); else onTap(); } }
  };
  const wheel = (e: React.WheelEvent) => { if (target && !playing) onPlace(target.id, { ...target.place, scale: clamp(target.place.scale * Math.exp(-e.deltaY * 0.0012), 0.1, 8) }, `tekerlek-${target.id}`); };

  /** Sağ alt köşe: merkezden uzaklık büyüklüğü, açı dönüşü verir. */
  const corner = (e: React.PointerEvent) => {
    if (!sel) return;
    e.stopPropagation(); const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId);
    const { place, id } = sel; const tag = `kose-${id}-${Date.now()}`; const r = area.current!.getBoundingClientRect(); const cx = r.left + place.x * r.width; const cy = r.top + place.y * r.height;
    const d0 = Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy)); const a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    const go = (ev: PointerEvent) => {
      let rot = place.rot + Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0; const right = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(rot - right) < 0.07) rot = right;
      onPlace(id, { ...place, rot, scale: clamp((place.scale * Math.hypot(ev.clientX - cx, ev.clientY - cy)) / d0, 0.1, 8) }, tag);
    };
    const end = () => { el.removeEventListener('pointermove', go); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); };
    el.addEventListener('pointermove', go); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  const show = sel && box && !playing;
  const oran = `${width} / ${height}`;
  return (
    <div className="kur-stage">
      <div ref={area} className="kur-screen" style={{ '--oran': oran } as React.CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
        <canvas ref={canvas} width={width} height={height} aria-label="Video önizlemesi" role="img" />
        {guide.x && <i className="kur-guide is-x" />}{guide.y && <i className="kur-guide is-y" />}
        {show && (
          <div className="kur-frame" style={{ left: `${sel.place.x * 100}%`, top: `${sel.place.y * 100}%`, width: `${(box.w / width) * 100}%`, height: `${(box.h / height) * 100}%`, transform: `translate(-50%, -50%) rotate(${sel.place.rot}rad)` }}>
            <button type="button" className="is-tl" onPointerDown={(e) => e.stopPropagation()} onClick={() => onRemove(sel.id)} aria-label="Sil"><i><ITrash size={16} /></i></button>
            {sel.text && <button type="button" className="is-tr" onPointerDown={(e) => e.stopPropagation()} onClick={() => onEdit(sel.id)} aria-label="Yazıyı değiştir"><i><IPencil size={16} /></i></button>}
            <button type="button" className="is-br" onPointerDown={corner} aria-label="Büyüt ve döndür"><i><ISize size={16} /></i></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
