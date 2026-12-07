import { MUG_MODELS, MugModelId } from '@/lib/mug3d';
import { silhouette } from '@/lib/siluet';

/** Kupanın silüeti. `scale` verilirse (px / cm) bütün kupalar gerçek oranlarıyla çizilir. */
export default function Siluet({ model, scale }: { model: MugModelId; scale?: number }) {
  const s = silhouette(MUG_MODELS[model]);
  return (
    <svg
      viewBox={`-0.6 -0.4 ${s.width + 1.2} ${s.height + 0.8}`}
      {...(scale ? { width: s.width * scale, height: s.height * scale } : {})}
      aria-hidden="true"
      focusable="false"
    >
      {s.body.map((d) => <path key={d} d={d} fill="currentColor" />)}
      {s.strokes.map((p) => <path key={p.d} d={p.d} fill="none" stroke="currentColor" strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
