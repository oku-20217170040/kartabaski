'use client';

import { useEffect, useRef } from 'react';
import { useInView } from '@/components/tasarim/use-in-view';

// Seçeneklerin örnek kareleri sırayla çizilir; önizleme takılmaz.
const queue: (() => void)[] = []; let running = false;
function enqueue(job: () => void) {
  queue.push(job);
  if (running) return;
  running = true;
  const step = () => { const from = performance.now(); do { try { queue.shift()?.(); } catch (e) { console.warn('Örnek kare çizilemedi:', e); } } while (queue.length && performance.now() - from < 9); if (queue.length) requestAnimationFrame(step); else running = false; };
  requestAnimationFrame(step);
}
/** Görününce çizilen küçük resim; `draw` ya da `version` değişince yenilenir. */
export default function Resim({ width, height, draw, version = 0, className }: { width: number; height: number; draw: (c: HTMLCanvasElement) => void; version?: string | number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null); const [ref, seen] = useInView<HTMLSpanElement>(false);
  const job = useRef(draw); job.current = draw;
  useEffect(() => {
    if (!seen) return;
    let alive = true;
    enqueue(() => { if (alive && canvas.current) job.current(canvas.current); });
    return () => { alive = false; };
  }, [seen, version, width, height]);
  return <span ref={ref} className={`kur-pic${className ? ` ${className}` : ''}`} style={{ aspectRatio: `${width} / ${height}` }}><canvas ref={canvas} width={width} height={height} /></span>;
}
