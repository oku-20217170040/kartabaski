'use client';

import { useEffect, useRef, useState } from 'react';
import { frameUrl, GIFT_FRAMES, type GiftKind } from './hediye-kareler';
import { GIFT_META } from './hediye-meta';

type Store = { blobs: (Blob | null)[]; maps: Map<number, ImageBitmap>; pending: Set<number>; failed: boolean };
const cache = new Map<GiftKind, Store>();
/** Çözülmüş kare sayısı (bellek): kare başına yaklaşık 1,6 MB, yalnız yakındakiler tutulur. */
const KEEP = 72;

/** Bir türün sıkıştırılmış karelerini bir kez indirir (toplam birkaç MB); çözme işi yalnız gereken karelere yapılır. */
function storeOf(kind: GiftKind): Store {
  let st = cache.get(kind);
  if (!st) {
    const count = GIFT_FRAMES[kind];
    const s: Store = { blobs: Array.from({ length: count }, () => null), maps: new Map(), pending: new Set(), failed: false };
    st = s;
    cache.set(kind, s);
    // Önce seyrek kareler (hızlı ilk görüntü), sonra aradakiler.
    const rank = (i: number) => (i % 16 === 0 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3);
    const order = Array.from({ length: count }, (_, i) => i).sort((x, y) => rank(x) - rank(y) || x - y);
    let at = 0;
    const worker = async () => {
      while (at < order.length) {
        const i = order[at++];
        try {
          const r = await fetch(frameUrl(kind, i));
          if (!r.ok) throw new Error('kare yok');
          s.blobs[i] = await r.blob();
        } catch {
          if (i === 0) s.failed = true;
        }
      }
    };
    for (let n = 0; n < 6; n++) void worker();
  }
  return st;
}

/** Kareyi çözülmüş hâlde verir; henüz çözülmediyse çözmeye başlar ve boş döner. */
function bitmapOf(st: Store, i: number): ImageBitmap | undefined {
  const got = st.maps.get(i);
  if (got) { st.maps.delete(i); st.maps.set(i, got); return got; }
  const blob = st.blobs[i];
  if (blob && !st.pending.has(i)) {
    st.pending.add(i);
    createImageBitmap(blob).then((bm) => {
      st.pending.delete(i);
      st.maps.set(i, bm);
      while (st.maps.size > KEEP) {
        const oldest = st.maps.keys().next().value as number;
        st.maps.get(oldest)?.close();
        st.maps.delete(oldest);
      }
    }).catch(() => st.pending.delete(i));
  }
  return undefined;
}

/**
 * Bir hediyeliğin Blender'da çekilmiş çevirmeli görüntüsü: kendiliğinden döner, parmakla ya da fareyle çevrilir.
 * Mumun alev ışıması ve kar küresinin içinde düşen kar tarayıcıda çizilir.
 */
// Karelerde nesne ortada küçük kalıyor; oynatıcı yakınlaştırır (kenarlarda boş pay var).
const GIFT_ZOOM: Record<string, number> = { kure: 1.1, mum: 1.25, pelus: 1.4 };

// Gölgenin kare içindeki yüksekliği (y) ve yarıçapı (r), karenin kenarına oranla.
const GIFT_SHADOW: Record<GiftKind, { y: number; r: number }> = { kure: { y: 0.93, r: 0.4 }, mum: { y: 0.66, r: 0.34 }, pelus: { y: 0.68, r: 0.3 } };

// Nesnenin bütün açılarda kapladığı en geniş yer, kare genişliğine oranla (küçük pay dahil).
const GIFT_SPAN: Record<GiftKind, number> = { kure: 0.72, mum: 0.91, pelus: 0.95 };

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
      node.width = Math.max(1, Math.round(node.clientWidth * dpr));
      node.height = Math.max(1, Math.round(node.clientHeight * dpr));
    };

    const draw = (now: number) => {
      const k = kindRef.current;
      const st = storeOf(k);
      const count = GIFT_FRAMES[k];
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
      const pos = ((angle / (Math.PI * 2)) % 1 + 1) % 1 * count;
      const i0 = Math.floor(pos) % count;
      const i1 = (i0 + 1) % count;
      const frac = pos - Math.floor(pos);
      // Gereken kareler ve önündekiler çözülür; çözülmemişse en yakın çözülmüş kare gösterilir.
      for (let j = -12; j <= 24; j++) bitmapOf(st, ((i0 + j) % count + count) % count);
      let img: ImageBitmap | undefined;
      let idx = i0;
      for (let step = 0; step < count / 2 && !img; step++) {
        img = st.maps.get((i0 - step + count) % count) ?? st.maps.get((i0 + step) % count);
        if (img) idx = st.maps.get((i0 - step + count) % count) ? (i0 - step + count) % count : (i0 + step) % count;
      }
      const w = node.width;
      const h = node.height;
      ctx.clearRect(0, 0, w, h);
      if (!img) { if (st.failed) setFailed(true); return; }
      if (first) { first = false; setShown(true); }
      // Nesne hiçbir açıda çizim alanından geniş olmasın (kenarda kırpılma olmaz).
      const s = Math.min(h * (GIFT_ZOOM[k] ?? 1), w / GIFT_SPAN[k]);
      const ox = (w - s) / 2;
      const oy = (h - s) / 2;
      // Kupadaki gibi yalnız nesnenin altında yumuşak bir temas gölgesi (karelerde zemin yok).
      const sh = GIFT_SHADOW[k];
      ctx.save();
      ctx.translate(ox + 0.5 * s, oy + sh.y * s);
      ctx.scale(1, 0.2);
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, sh.r * s);
      shade.addColorStop(0, 'rgba(0,0,0,0.5)');
      shade.addColorStop(0.55, 'rgba(0,0,0,0.26)');
      shade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shade;
      ctx.fillRect(-sh.r * s, -sh.r * s, sh.r * s * 2, sh.r * s * 2);
      ctx.restore();
      // İki kare arası doğrusal geçiş ('lighter' toplamı): yarı saydam gölge ve tüy kenarları titremez.
      const nxt = idx === i0 && frac > 0.001 ? st.maps.get(i1) : undefined;
      if (nxt) {
        ctx.globalAlpha = 1 - frac;
        ctx.drawImage(img, ox, oy, s, s);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = frac;
        ctx.drawImage(nxt, ox, oy, s, s);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(img, ox, oy, s, s);
      }
      const t = calm ? 0 : (now - started) / 1000;
      const meta = GIFT_META[k];
      if (meta?.flame) {
        // Alev verisi render edilen 192 kare içindir.
        const fa = meta.flame[Math.floor((i0 / count) * meta.flame.length)];
        const fb = fa;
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
  useEffect(() => { storeOf(kind); }, [kind]);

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
