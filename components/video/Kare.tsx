'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from '@/components/tasarim/use-in-view';
import type { Cut, Engine } from './motor';
import { readyFont } from './use-studyo';

// Küçük resimler sırayla, kare başına en çok 10 ms çizilir; önizleme takılmaz.
const queue: (() => void)[] = [];
let running = false;
function enqueue(job: () => void) {
  queue.push(job);
  if (running) return;
  running = true;
  const step = () => {
    const from = performance.now();
    do queue.shift()?.(); while (queue.length && performance.now() - from < 10);
    if (queue.length) requestAnimationFrame(step); else running = false;
  };
  requestAnimationFrame(step);
}

interface Props { engine: Engine; cut: Cut; at: number; width: number; height: number; bare?: boolean; version: number }

/** Kurgudan tek kare; fare üstüne gelince oynar. */
export default function Kare({ engine, cut, at, width, height, bare, version }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ref, seen] = useInView<HTMLSpanElement>(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!seen || live) return;
    let alive = true;
    const paint = () => enqueue(() => { if (alive && canvas.current) engine.render(canvas.current, cut, at, bare); });
    if (bare) paint(); else void readyFont(cut.plan.font).then(() => { if (alive) paint(); });
    return () => { alive = false; };
  }, [engine, cut, at, bare, seen, live, version]);

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    const from = performance.now();
    const tick = () => {
      if (canvas.current) engine.render(canvas.current, cut, ((performance.now() - from) / 1000) % cut.plan.seconds, bare);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [live, engine, cut, bare]);

  return (
    <span
      ref={ref} className="vid-kare" style={{ aspectRatio: `${width} / ${height}` }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setLive(true); }} onPointerLeave={() => setLive(false)}
    >
      <canvas ref={canvas} width={width} height={height} />
    </span>
  );
}
