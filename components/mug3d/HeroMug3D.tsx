'use client';

import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { PrintContent, whenFontReady } from '@/lib/mug-print';
import { DEFAULT_PLACEMENT } from '@/lib/photo-layout';
import { VitrinScene, createVitrinScene } from './vitrin-scene';

/** Tuval dokunma kutusundan her yana bu oranda taşar. */
const BLEED = 0.18;

export interface HeroMugHandle {
  snapshot: (background: string) => Promise<Blob | null>;
}

interface Props extends PrintContent {
  handleColor: string;
  label: string;
  /** Yazı alanı doluyken dönüş bekler. */
  hold: boolean;
  /** `next/dynamic` ref geçirmediği için ayrı prop. */
  handle: MutableRefObject<HeroMugHandle | null>;
  onReady: () => void;
  onTouch: () => void;
}

/** Vitrindeki çevrilebilen fincan. Üç boyut açılamazsa hiçbir şey çizmez, alttaki görsel kalır. */
export default function HeroMug3D({ handleColor, label, hold, handle, onReady, onTouch, text, font, photo, placement = DEFAULT_PLACEMENT, layers, assets }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<VitrinScene | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number; at: number }>());
  const velocity = useRef(0);
  const engaged = useRef(false);
  const ready = useRef(onReady);
  ready.current = onReady;
  const firstColor = useRef(handleColor);

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    let alive = true;
    let made: VitrinScene | null = null;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    createVitrinScene(host, { handleColor: firstColor.current, bleed: BLEED, spinSpeed: calm ? 0.2 : 0.36 })
      .then((s) => {
        if (!alive) { s.dispose(); return; }
        made = s;
        setScene(s);
      })
      .catch(() => {});
    return () => { alive = false; made?.dispose(); };
  }, []);

  useEffect(() => {
    handle.current = scene ? { snapshot: scene.snapshot } : null;
    return () => { handle.current = null; };
  }, [scene, handle]);

  useEffect(() => {
    if (!scene) return;
    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      scene.paint({ text, font, photo, placement, layers, assets });
      ready.current();
    };
    if (layers) paint(); else whenFontReady(font, text, paint);
    return () => { cancelled = true; };
  }, [scene, text, font, photo, placement, layers, assets]);

  useEffect(() => { scene?.setHandle(handleColor); }, [scene, handleColor]);

  // Yazı, fotoğraf ya da renk değişince baskılı yüz karşıya gelir (ilk açılış hariç).
  const seen = useRef<string | null>(null);
  const change = `${handleColor}|${text}|${font}|${photo?.src ?? ''}|${layers?.length ?? 0}`;
  useEffect(() => {
    if (!scene) return;
    if (seen.current !== null && seen.current !== change) scene.face();
    seen.current = change;
  }, [scene, change]);

  useEffect(() => { scene?.setPaused(hold); }, [scene, hold]);

  // Tekerlek: fincana tıklandıysa (ya da dokunmatik yüzeyde iki parmak) yakınlaştırır, değilse sayfa kayar.
  useEffect(() => {
    const node = box.current;
    if (!node || !scene) return;
    const wheel = (e: WheelEvent) => {
      if (!engaged.current && !e.ctrlKey) return;
      e.preventDefault();
      scene.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [scene]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!scene) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    velocity.current = 0;
    engaged.current = true;
    scene.hold();
    onTouch();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    if (!before || !scene) return;
    const other = Array.from(pointers.current.entries()).find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    if (other) {
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      if (was) scene.zoomBy(Math.hypot(e.clientX - other.x, e.clientY - other.y) / was);
      return;
    }
    const width = e.currentTarget.clientWidth || 300;
    const dx = ((e.clientX - before.x) / width) * Math.PI * 1.3;
    const dy = ((e.clientY - before.y) / width) * Math.PI * 0.9;
    const seconds = Math.max(0.008, (e.timeStamp - before.at) / 1000);
    velocity.current = velocity.current * 0.4 + (dx / seconds) * 0.6;
    scene.turnBy(dx, dy);
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (!scene || pointers.current.size) return;
    // Parmak durduktan sonra kaldırıldıysa savurma yok.
    scene.release(before && e.timeStamp - before.at < 90 ? velocity.current : 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => scene?.turnBy(-0.3, 0),
      ArrowRight: () => scene?.turnBy(0.3, 0),
      ArrowUp: () => scene?.turnBy(0, 0.15),
      ArrowDown: () => scene?.turnBy(0, -0.15),
      '+': () => scene?.zoomBy(1.15),
      '-': () => scene?.zoomBy(1 / 1.15),
    };
    if (!actions[e.key]) return;
    e.preventDefault();
    actions[e.key]();
  };

  return (
    <div
      ref={box}
      className={`hero3d${scene ? ' is-ready' : ''}`}
      role="application"
      tabIndex={0}
      aria-label={`${label}. Çevirmek için sürükleyin ya da ok tuşlarını kullanın, artı ve eksi ile yakınlaştırın.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={() => { engaged.current = false; }}
      onDoubleClick={() => scene?.face()}
      onKeyDown={onKeyDown}
    >
      <div ref={stage} className="hero3d-canvas" style={{ inset: `-${BLEED * 100}%` }} />
    </div>
  );
}
