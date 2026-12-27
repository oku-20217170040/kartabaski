'use client';

// Çizelgedeki kliplerin küçük resimleri: videoda film şeridi, fotoğraf ve kupada tek kare.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Clip, Project } from '@/lib/video/kurgu/proje';
import type { Pulse } from '@/lib/video/kurgu/sesler';
import { frameSize } from './cizim';
import { filmstrip } from './kaynak';
import type { Kit } from './uret';

const FRAMES = 14;
export interface Thumb { url: string; frames: number }
export interface Thumbs { of: (c: Clip) => Thumb | null }
const keyOf = (c: Clip) => (c.kind === 'video' ? `v:${c.media}` : c.kind === 'foto' ? `f:${c.media}` : c.kind === 'imza' ? 'imza' : `k:${JSON.stringify(c.mug)}`);

export function useThumbs(p: Project, kit: Kit | null, pulse: Pulse, version: number, playing: boolean): Thumbs {
  const made = useRef(new Map<string, Thumb | 'bekle'>()); const [, tick] = useState(0);
  useEffect(() => {
    if (!kit || playing) return;
    let alive = true;
    // Önizleme çizildikten sonra, teker teker.
    const timer = window.setTimeout(async () => {
      for (const c of p.clips) {
        if (!alive) return;
        const key = keyOf(c);
        if (made.current.has(key)) continue;
        if (c.kind === 'video') {
          made.current.set(key, 'bekle');
          void filmstrip(c.media!, FRAMES).then((canvas) => { if (canvas) { made.current.set(key, { url: canvas.toDataURL('image/jpeg', 0.7), frames: FRAMES }); tick((n) => n + 1); } });
          continue;
        }
        const own = { ...p, clips: [{ ...c, len: Math.max(1, c.len), look: c.look }], cover: null };
        if (c.kind === 'foto' ? !kit.frames.get(c.id, c.media!, false) : !kit.stage.ready(own, 0)) continue;
        const { width, height } = frameSize(p, 90); const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
        kit.stage.still(canvas, own, own.clips[0].len * 0.55, kit.frames, pulse);
        made.current.set(key, { url: canvas.toDataURL('image/jpeg', 0.7), frames: 1 }); tick((n) => n + 1);
        await new Promise((ok) => { setTimeout(ok, 16); });
      }
    }, 250);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [p, kit, pulse, version, playing]);
  const of = useCallback((c: Clip) => { const t = made.current.get(keyOf(c)); return t && t !== 'bekle' ? t : null; }, []);
  return { of };
}
