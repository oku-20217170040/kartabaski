'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { MugColors, MugModel } from '@/lib/mug3d';
import { printGround } from '@/lib/mug3d';
import { PrintContent, drawPrint, whenFontReady } from '@/lib/mug-print';
import { DEFAULT_PLACEMENT } from '@/lib/photo-layout';
import { SideId } from '@/lib/design-sides';
import { MugScene, VIEWS, createMugScene } from './scene';
import { ISnow, ISpin, IZoomIn, IZoomOut, MugGlyph } from '@/components/tasarim/ikonlar';

export interface Mug3DHandle {
  /** `scale`: 1 = 960×720 (sepet), 2 = yönetici önizlemesi. */
  snapshot: (background: string, twoSided?: boolean, scale?: number) => Promise<Blob | null>;
}

export interface Mug3DProps extends PrintContent {
  model: MugModel;
  colors: MugColors;
  label: string;
  /** Arka yüz baskısı (iki yüzlü üründe). */
  back?: PrintContent;
  /** Değişince kupa bu yüzü döner. */
  view?: SideId;
  /** "Ön" / "Arka" düğmesine basılınca. */
  onView?: (side: SideId) => void;
  /** Üç boyut açılamazsa (eski cihaz) çağrılır; üst bileşen düz önizlemeye döner. */
  onUnsupported?: () => void;
  /** Tarayıcıda grafik hızlandırma kapalı: kupa işlemciyle, biraz ağır çizilir. */
  onSoftware?: () => void;
  /**
   * Kupadaki baskıya dokunulunca sorulur (u, v: baskı alanında 0–1). `true` dönerse
   * sürükleme kupayı çevirmez, `onDrag` ile öğe taşınır.
   */
  onGrab?: (side: SideId, u: number, v: number) => boolean;
  /** Seçim yapmadan "burada tutulacak bir öğe var mı" sorusu (dokunmatikte kaydırmayı durdurmak için). */
  canGrab?: (side: SideId, u: number, v: number) => boolean;
  onDrag?: (u: number, v: number) => void;
  onDrop?: () => void;
  /** Stüdyoda: alanı doldurur, düğmeler yazısız simge olur. */
  compact?: boolean;
  /** Açılınca kendi kendine dönsün (paylaşılan tasarım). */
  autoSpin?: boolean;
}

const Mug3D = forwardRef<Mug3DHandle, Mug3DProps>(function Mug3D(
  { model, colors, label, onUnsupported, onSoftware, text, font, photo, placement = DEFAULT_PLACEMENT, layers, assets, back, view: shown, onView, onGrab, canGrab, onDrag, onDrop, compact, autoSpin },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<MugScene | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [cold, setCold] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  /** Ekran kartı sürücüsü çökerse ya da kulp inmezse sahne bir kez daha kurulur. */
  const [attempt, setAttempt] = useState(0);
  const unsupported = useRef(onUnsupported);
  unsupported.current = onUnsupported;
  const software = useRef(onSoftware);
  software.current = onSoftware;

  useEffect(() => {
    if (!host.current) return;
    let made: MugScene;
    try {
      made = createMugScene(host.current, model);
    } catch {
      unsupported.current?.();
      return;
    }
    setScene(made);
    if (made.software) software.current?.();
    let alive = true;
    const again = () => { if (alive) { if (attempt < 2) setAttempt(attempt + 1); else unsupported.current?.(); } };
    // Kulp modeli iki denemede de indirilemezse düz önizlemeye dönülür.
    made.ready.catch(again);
    made.canvas.addEventListener('webglcontextlost', again);
    return () => { alive = false; made.dispose(); setScene(null); };
  }, [model, attempt]);

  // "Döndür" düğmesine kendiliğinden basılmış gibi.
  useEffect(() => {
    if (!scene || !autoSpin || scene.software) return;
    scene.setSpinning(true);
    setSpinning(true);
  }, [scene, autoSpin]);

  useImperativeHandle(ref, () => ({ snapshot: (bg, two, scale) => scene?.snapshot(bg, two, scale) ?? Promise.resolve(null) }), [scene]);

  const ground = printGround(colors);
  useEffect(() => { scene?.setColors(colors); }, [scene, colors]);
  useEffect(() => { scene?.setCold(cold); }, [scene, cold]);
  useEffect(() => { setCold(false); }, [model]);

  useEffect(() => {
    if (!scene) return;
    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      drawPrint(scene.sheets.front, { text, font, photo, placement, layers, assets, base: ground });
      scene.printChanged('front');
    };
    // Katmanlı tasarımda yazı tipleri `assets` ile gelir.
    if (layers) paint(); else whenFontReady(font, text, paint);
    return () => { cancelled = true; };
  }, [scene, text, font, photo, placement, layers, assets, ground]);

  const hasBack = Boolean(back);
  const backText = back?.text ?? '';
  const backFont = back?.font ?? 'duz';
  const backPhoto = back?.photo ?? null;
  const backPlacement = back?.placement ?? DEFAULT_PLACEMENT;
  const backLayers = back?.layers;
  const backAssets = back?.assets;
  useEffect(() => {
    if (!scene) return;
    scene.setBackVisible(hasBack);
    if (!hasBack) return;
    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      drawPrint(scene.sheets.back, {
        text: backText, font: backFont, photo: backPhoto, placement: backPlacement, layers: backLayers, assets: backAssets, base: ground,
      });
      scene.printChanged('back');
    };
    if (backLayers) paint(); else whenFontReady(backFont, backText, paint);
    return () => { cancelled = true; };
  }, [scene, hasBack, backText, backFont, backPhoto, backPlacement, backLayers, backAssets, ground]);

  // Baskıdaki bir öğe tutulursa dokunma sayfayı kaydırmasın.
  const grabbing = useRef<{ pointer: number; side: SideId } | null>(null);
  const grabbable = useRef(canGrab);
  grabbable.current = canGrab;
  useEffect(() => {
    const node = host.current;
    if (!node || !scene) return;
    const guard = (e: TouchEvent) => {
      const hit = grabbable.current && e.touches.length === 1 ? scene.pick(e.touches[0].clientX, e.touches[0].clientY) : null;
      if (hit && grabbable.current?.(hit.side, hit.u, hit.v)) e.preventDefault();
    };
    node.addEventListener('touchstart', guard, { passive: false });
    return () => node.removeEventListener('touchstart', guard);
  }, [scene]);

  useEffect(() => {
    if (!shown) return;
    setSpinning(false);
    scene?.show(VIEWS[shown]);
  }, [scene, shown]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setSpinning(false);
    if (onGrab && scene && !pointers.current.size) {
      const hit = scene.pick(e.clientX, e.clientY);
      if (hit && onGrab(hit.side, hit.u, hit.v)) {
        scene.setSpinning(false);
        grabbing.current = { pointer: e.pointerId, side: hit.side };
        return;
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const held = grabbing.current;
    if (held) {
      const hit = held.pointer === e.pointerId ? scene?.pick(e.clientX, e.clientY) : null;
      if (hit && hit.side === held.side) onDrag?.(hit.u, hit.v);
      return;
    }
    const before = pointers.current.get(e.pointerId);
    if (!before || !scene) return;
    const others = Array.from(pointers.current.entries()).filter(([id]) => id !== e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (others.length) {
      // İki parmak: aralarındaki mesafe yakınlaştırır.
      const [, o] = others[0];
      const was = Math.hypot(before.x - o.x, before.y - o.y);
      if (was) scene.zoomBy(Math.hypot(e.clientX - o.x, e.clientY - o.y) / was);
      return;
    }
    // Tam ekran stüdyoda parmak da eğer; kaydırılan sayfada dikey hareket sayfaya kalır.
    scene.turnBy((e.clientX - before.x) * 0.012, compact || e.pointerType === 'mouse' ? (e.clientY - before.y) * 0.006 : 0);
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    if (grabbing.current?.pointer === e.pointerId) { grabbing.current = null; onDrop?.(); }
    pointers.current.delete(e.pointerId);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => scene?.turnBy(-0.25, 0),
      ArrowRight: () => scene?.turnBy(0.25, 0),
      ArrowUp: () => scene?.turnBy(0, 0.1),
      ArrowDown: () => scene?.turnBy(0, -0.1),
      '+': () => scene?.zoomBy(1.15),
      '-': () => scene?.zoomBy(1 / 1.15),
    };
    if (!actions[e.key]) return;
    e.preventDefault();
    setSpinning(false);
    actions[e.key]();
  };

  const view = (v: keyof typeof VIEWS) => {
    setSpinning(false);
    scene?.show(VIEWS[v]);
    if (v !== 'handle') onView?.(v);
  };

  return (
    <div className={`m3d${compact ? ' is-compact' : ''}`}>
      <div
        ref={host}
        className="m3d-stage"
        role="application"
        tabIndex={0}
        aria-label={`${label}. Döndürmek için sürükleyin ya da ok tuşlarını kullanın.`}
        data-ready={scene ? 'true' : 'false'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      />
      {!compact && (
        <p className="m3d-hint">
          {model.finish === 'magic' ? 'Soğukken siyah görünür; sıcak içecek koyunca baskı ortaya çıkar.' : onGrab ? 'Yazıyı ya da süsü kupanın üstünde sürükleyin; boş yerden tutup kupayı çevirin.' : 'Çevirmek için kupayı sürükleyin.'}
        </p>
      )}
      <div className="m3d-buttons" role="group" aria-label="Kupa görünümü">
        <button type="button" aria-label="Ön yüz" title="Ön yüz" onClick={() => view('front')}>{compact ? <><MugGlyph face="front" size={26} /><span>Ön</span></> : 'Ön'}</button>
        <button type="button" aria-label="Arka yüz" title="Arka yüz" onClick={() => view('back')}>{compact ? <><MugGlyph face="back" size={26} /><span>Arka</span></> : 'Arka'}</button>
        {!compact && model.tubes.length > 0 && <button type="button" onClick={() => view('handle')}>Kulp</button>}
        <button type="button" aria-label="Döndür" title="Döndür" aria-pressed={spinning} onClick={() => { scene?.setSpinning(!spinning); setSpinning(!spinning); }}>{compact ? <><ISpin size={22} /><span>Döndür</span></> : 'Döndür'}</button>
        <button type="button" aria-label="Uzaklaştır" onClick={() => scene?.zoomBy(1 / 1.2)}>{compact ? <IZoomOut size={22} /> : '−'}</button>
        <button type="button" aria-label="Yakınlaştır" onClick={() => scene?.zoomBy(1.2)}>{compact ? <IZoomIn size={22} /> : '+'}</button>
        {model.finish === 'magic' && (
          <button type="button" className="m3d-magic" aria-label="Soğuk hali" title="Soğuk hali" aria-pressed={cold} onClick={() => setCold(!cold)}>{compact ? <ISnow size={22} /> : 'Soğuk hali'}</button>
        )}
      </div>
    </div>
  );
});

export default Mug3D;
