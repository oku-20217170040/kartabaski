'use client';

import { useEffect, useRef } from 'react';
import { drawPrint } from '@/lib/mug-print';
import type { Layer } from '@/lib/tasarim/model';
import { DecoratedStyle, heroAssets, styleLayers } from '@/lib/vitrin-stil';

/** Karoda seçilebilsin diye yazı büyük, süs az: stilin yazı tipi ve iki süsü. */
function sample(style: DecoratedStyle, year: number): Layer[] {
  const [words, ...rest] = styleLayers(style, 'Aa', year);
  const marks = rest.filter((l) => l.kind === 'shape').slice(0, 2);
  return [{ ...words, y: 0.52, s: 0.56, mw: 0.74 } as Layer, ...marks.map((l, i) => ({ ...l, x: i ? 0.86 : 0.15, y: i ? 0.8 : 0.2, s: 0.28 }))];
}

/** Süslü stilin küçük örneği. */
export default function StilKarosu({ style, year, ready }: { style: DecoratedStyle; year: number; ready: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  // `ready`: yazı tipi inince yeniden çizilir.
  useEffect(() => {
    if (ref.current) drawPrint(ref.current, { text: '', font: 'duz', photo: null, layers: sample(style, year), assets: heroAssets() });
  }, [style, year, ready]);

  return <canvas ref={ref} width={168} height={144} aria-hidden="true" />;
}
