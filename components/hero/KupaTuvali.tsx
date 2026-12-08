'use client';

import { useEffect, useRef, useState } from 'react';
import type { Studio } from '@/components/mug3d/raf-render';
import { MUG_MODELS, MugModelId } from '@/lib/mug3d';
import type { PrintContent } from '@/lib/mug-print';
import { ASSEMBLY_MS } from '@/lib/termos-birlesme';
import Siluet from './Siluet';

let studio: Promise<Studio | null> | null = null;

/** three.js ana sayfayı bekletmez; açılamazsa (eski cihaz) silüetler kalır. */
export function loadStudio(): Promise<Studio | null> {
  studio ??= import('@/components/mug3d/raf-render').then((m) => m.createStudio()).catch(() => null);
  return studio;
}

interface Props {
  model: MugModelId;
  color?: string;
  print: PrintContent;
  /** Kupa kendiliğinden sallanır; tabaklıysa tabağına iner, sihirliyse basılı tutunca ısınır. */
  live?: boolean;
  /** Yazı yazılırken ön yüz karşıda sabit durur. */
  hold?: boolean;
  frame?: 'fit' | 'real';
  /** false: üç boyut henüz istenmiyor, silüet durur. */
  load?: boolean;
}

/** Bir kupa: önce silüeti görünür, üç boyutlu hali hazır olunca üstüne gelir. */
export default function KupaTuvali({ model, color, print, live, hold, frame = 'fit', load = true }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState<{ studio: Studio; key: string } | null>(null);
  const key = `${model}:${live ? 'live' : 'thumb'}`;
  const made = ready?.key === key ? ready.studio : null;
  const [painted, setPainted] = useState(0);
  const warm = useRef(false);
  const magic = MUG_MODELS[model].finish === 'magic';
  const held = useRef(hold);
  held.current = hold;
  const lidded = Boolean(MUG_MODELS[model].lid);
  // Birleşme ortaya her gelişte bir kez oynar; renk ya da yazı değişince baştan başlamaz.
  const joined = useRef<number | null>(null);
  useEffect(() => { joined.current = null; }, [live, model]);

  // Kupayı kur, rengini ve baskısını ver.
  useEffect(() => {
    if (!load) return;
    let alive = true;
    loadStudio().then(async (s) => {
      if (!s || !alive) return;
      const mug = await s.mug(model, live ? 'live' : 'thumb');
      if (!alive) return;
      await mug.set(color, print);
      if (!alive) return;
      setReady({ studio: s, key: `${model}:${live ? 'live' : 'thumb'}` });
      setPainted((n) => n + 1);
    }).catch(() => {});
    return () => { alive = false; };
  }, [load, live, model, color, print]);

  useEffect(() => {
    const node = canvas.current;
    const holder = box.current;
    if (!made || !node || !holder) return;
    let frameId = 0;
    let visible = true;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let heat = magic && live ? 0 : 1;
    const saucer = Boolean(MUG_MODELS[model].saucer);

    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(holder.clientWidth * ratio);
      const h = Math.round(holder.clientHeight * ratio);
      if (node.width !== w || node.height !== h) { node.width = w; node.height = h; }
    };
    if (live && lidded) joined.current ??= started;
    const paint = (now: number) => {
      // Yazı yazılırken parçalar beklemeden takılı gösterilir.
      if (held.current && joined.current !== null) joined.current = now - ASSEMBLY_MS;
      const assembly = live && lidded && joined.current !== null ? now - joined.current : undefined;
      // Sallanma birleşme bitince, önden başlar.
      const passed = assembly === undefined ? now - started : Math.max(0, assembly - ASSEMBLY_MS);
      const turn = !live || held.current ? 0 : Math.sin(passed / (calm ? 3200 : 1500)) * (calm ? 0.4 : 0.85);
      if (magic && live) heat += ((warm.current ? 1 : 0) - heat) * 0.07;
      // Tabaklı fincan gelirken tabağına oturur.
      const fall = Math.min(1, passed / 650);
      const drop = live && saucer && !calm ? 0.55 * (1 - fall * fall) : 0;
      made.paint(key, node, { turn, heat, drop, assembly, frame });
    };
    const tick = (now: number) => {
      paint(now);
      frameId = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (live && !frameId && visible && !document.hidden) frameId = requestAnimationFrame(tick); };

    size();
    paint(live ? started : started + 1000);
    start();
    const resized = new ResizeObserver(() => { size(); paint(performance.now()); });
    resized.observe(holder);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); });
    seen.observe(holder);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(frameId);
      resized.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, [made, key, painted, live, model, frame, magic, lidded]);

  const press = (on: boolean) => { warm.current = on; };

  return (
    <span
      ref={box}
      className={`hro-tuval${ready ? ' is-ready' : ''}${live && magic ? ' is-magic' : ''}`}
      {...(live && lidded ? { onClick: () => { joined.current = performance.now(); } } : {})}
      {...(live && magic ? {
        onPointerDown: () => press(true),
        onPointerUp: () => press(false),
        onPointerLeave: () => press(false),
        onPointerCancel: () => press(false),
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      } : {})}
    >
      {!ready && <Siluet model={model} />}
      <canvas ref={canvas} aria-hidden="true" />
      {live && magic && <span className="hro-isit">Basılı tutun, ısınsın</span>}
    </span>
  );
}
