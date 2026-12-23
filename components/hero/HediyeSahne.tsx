'use client';

import { useEffect, useRef, useState } from 'react';
import { frameUrl, GIFT_FRAMES, type GiftKind } from './hediye-kareler';
import { GIFT_META } from './hediye-meta';

const cache = new Map<GiftKind, HTMLImageElement[]>();

/** Bir türün karelerini bir kez indirir; sonraki açılışlarda aynı resimler kullanılır. */
function framesOf(kind: GiftKind) {
  let list = cache.get(kind);
  if (!list) {
    list = Array.from({ length: GIFT_FRAMES }, (_, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = frameUrl(kind, i);
      return img;
    });
    cache.set(kind, list);
  }
  return list;
}

const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

/**
 * Bir hediyeliğin Blender'da çekilmiş çevirmeli görüntüsü: kendiliğinden döner, parmakla ya da fareyle çevrilir.
 * Mumun alev ışıması ve kar küresinin içinde düşen kar tarayıcıda çizilir.
 */
// Karelerde nesne ortada küçük kalıyor; oynatıcı yakınlaştırır (kenarlarda boş pay var).
const GIFT_ZOOM: Record<string, number> = { kure: 1.1, mum: 1.25, pelus: 1.4 };

export default function HediyeSahne({ kind, fallbackImage }: { kind: GiftKind; fallbackImage?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const drag = useRef({ down: false, x: 0, offset: 0, velocity: 0 });

  useEffect(() => {
    const node = canvas.current;
    const holder = box.current;
    const ctx = node?.getContext('2d');
    if (!node || !holder || !ctx) return;
    let frameId = 0;
    let visible = true;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let first = true;
    const flakes = Array.from({ length: 70 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()), p: Math.random(), v: 0.05 + Math.random() * 0.08, s: 0.6 + Math.random() * 0.9 }));

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.max(1, Math.round(holder.clientWidth * dpr));
      node.height = Math.max(1, Math.round(holder.clientHeight * dpr));
    };

    const draw = (now: number) => {
      const k = kindRef.current;
      const imgs = framesOf(k);
      const d = drag.current;
      if (!d.down) {
        d.offset += d.velocity;
        d.velocity *= 0.94;
      }
      // Kupa gibi kesintisiz hareket. Kar küresi ve mum yavaşça tam tur döner, peluş yüzü görünsün diye iki yana sallanır.
      const secs = (now - started) / 1000;
      const spin = k === 'pelus'
        ? Math.sin(secs / (calm ? 3.2 : 1.5)) * (calm ? 0.4 : 0.85)
        : secs * (calm ? 0.12 : 0.38);
      const angle = spin + d.offset;
      const pos = ((angle / (Math.PI * 2)) % 1 + 1) % 1 * GIFT_FRAMES;
      const i0 = Math.floor(pos) % GIFT_FRAMES;
      const i1 = (i0 + 1) % GIFT_FRAMES;
      const frac = pos - Math.floor(pos);
      // Kare henüz inmediyse en yakın inmiş kare gösterilir.
      let idx = i0;
      let step = 0;
      while (!ready(imgs[idx]) && step < GIFT_FRAMES) { step++; idx = (idx + GIFT_FRAMES - 1) % GIFT_FRAMES; }
      const img = imgs[idx];
      const w = node.width;
      const h = node.height;
      ctx.clearRect(0, 0, w, h);
      if (!ready(img)) return;
      if (first) { first = false; setShown(true); }
      const s = Math.min(w, h) * (GIFT_ZOOM[k] ?? 1);
      const ox = (w - s) / 2;
      const oy = (h - s) / 2;
      ctx.drawImage(img, ox, oy, s, s);
      // İki kare arası yumuşak geçiş: adım adım değil, akıcı dönüş.
      if (idx === i0 && ready(imgs[i1]) && frac > 0.001) {
        ctx.globalAlpha = frac;
        ctx.drawImage(imgs[i1], ox, oy, s, s);
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      const fx = ctx.createLinearGradient(ox, 0, ox + s, 0);
      fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.07, 'rgba(0,0,0,1)'); fx.addColorStop(0.93, 'rgba(0,0,0,1)'); fx.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fx; ctx.fillRect(ox, oy, s, s);
      const fy = ctx.createLinearGradient(0, oy, 0, oy + s);
      fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.07, 'rgba(0,0,0,1)'); fy.addColorStop(0.93, 'rgba(0,0,0,1)'); fy.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fy; ctx.fillRect(ox, oy, s, s);
      ctx.restore();
      const t = calm ? 0 : (now - started) / 1000;
      const meta = GIFT_META[k];
      if (meta?.flame) {
        const fa = meta.flame[i0];
        const fb = meta.flame[i1];
        const fx = fa[0] + (fb[0] - fa[0]) * frac;
        const fy = fa[1] + (fb[1] - fa[1]) * frac;
        const f = 1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 17.3) * 0.05;
        const cx = ox + fx * s;
        const cy = oy + fy * s;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = s * 0.2 * f;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, 'rgba(255,200,110,0.38)');
        g.addColorStop(0.35, 'rgba(255,150,60,0.16)');
        g.addColorStop(1, 'rgba(255,140,50,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        ctx.restore();
      }
      if (meta?.dome) {
        const { x, y, r } = meta.dome;
        const cx = ox + x * s;
        const cy = oy + y * s;
        const R = r * s * 0.86;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        flakes.forEach((p) => {
          const f = (p.p + t * p.v) % 1;
          const px = cx + Math.cos(p.a + t * 0.05) * p.r * R * 0.9 + Math.sin(t * 0.8 + p.a * 3) * R * 0.02;
          const py = cy - R * 0.8 + f * R * 1.45;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1, s * 0.0035 * p.s), 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      draw(now);
      frameId = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!frameId && visible && !document.hidden) { frameId = requestAnimationFrame(tick); } };

    size();
    framesOf(kindRef.current)[0].onerror = () => setFailed(true);
    start();
    const resized = new ResizeObserver(() => { size(); draw(performance.now()); });
    resized.observe(holder);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); });
    seen.observe(holder);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(frameId);
      resized.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, []);

  // Tür değişince yeni türün kareleri hemen indirilmeye başlar.
  useEffect(() => { framesOf(kind); }, [kind]);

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
    <div className={`dhero-model${shown ? ' is-ready' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} aria-hidden="true" />
      {failed && fallbackImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="dhero-yedek" src={fallbackImage} alt="" />
      )}
    </div>
  );
}
