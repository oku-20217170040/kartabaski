'use client';

import { useEffect, useRef, useState } from 'react';
import type { GiftKind, GiftScene } from '@/components/mug3d/hediye-nesneler';

/** Bir hediyeliğin üç boyutlu modeli: kendiliğinden döner, parmakla ya da fareyle çevrilir. WebGL yoksa fotoğraf kalır. */
export default function HediyeSahne({ kind, fallbackImage }: { kind: GiftKind; fallbackImage?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<GiftScene | null>(null);
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const drag = useRef({ down: false, x: 0, offset: 0, velocity: 0 });

  useEffect(() => {
    const node = canvas.current;
    const holder = box.current;
    if (!node || !holder) return;
    let alive = true;
    let frameId = 0;
    let visible = true;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let last = started;
    let auto = 0.5;

    const size = () => {
      scene.current?.resize(Math.max(1, holder.clientWidth), Math.max(1, holder.clientHeight));
    };
    const tick = (now: number) => {
      const s = scene.current;
      if (s) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const d = drag.current;
        if (!d.down) {
          d.offset += d.velocity;
          d.velocity *= 0.94;
          auto += calm ? 0 : dt * 0.55;
        }
        // Peluşun yüzü hep görünsün: tam tur yerine iki yana sallanır.
        const sway = kindRef.current === 'pelus';
        s.render(calm ? 0 : (now - started) / 1000, (sway ? Math.sin(auto * 1.3) * 0.55 : auto) + d.offset);
      }
      frameId = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!frameId && visible && !document.hidden && scene.current) { last = performance.now(); frameId = requestAnimationFrame(tick); } };

    import('@/components/mug3d/hediye-nesneler').then((m) => {
      if (!alive) return;
      try {
        scene.current = m.createGiftScene(node);
      } catch {
        setFailed(true);
        return;
      }
      void scene.current.show(kindRef.current).catch(() => {});
      size();
      setReady(true);
      start();
    }).catch(() => setFailed(true));

    const resized = new ResizeObserver(size);
    resized.observe(holder);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); });
    seen.observe(holder);
    document.addEventListener('visibilitychange', start);
    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      resized.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', start);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => { void scene.current?.show(kind).catch(() => {}); }, [kind, ready]);

  const down = (e: React.PointerEvent) => {
    drag.current = { ...drag.current, down: true, x: e.clientX, velocity: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    const delta = (e.clientX - d.x) * 0.012;
    d.x = e.clientX;
    d.offset += delta;
    d.velocity = delta;
  };
  const up = () => { drag.current.down = false; };

  return (
    <div className={`dhero-model${ready ? ' is-ready' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} aria-hidden="true" />
      {failed && fallbackImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="dhero-yedek" src={fallbackImage} alt="" />
      )}
    </div>
  );
}
