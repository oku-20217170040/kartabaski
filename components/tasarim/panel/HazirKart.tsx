'use client';

import { cloudinaryUrl } from '@/lib/format';
import type { ReadyTemplate } from '@/lib/hazir-tasarimlar';

interface Props {
  design: ReadyTemplate;
  /** Kartın oranı baskı alanıyla aynıdır; zemin kupanın rengidir. */
  sheet: { width: number; height: number };
  background: string;
  onPick: (design: ReadyTemplate) => void;
}

/** Yönetim panelinden eklenen hazır tasarımın kartı. */
export default function HazirKart({ design, sheet, background, onPick }: Props) {
  return (
    <button type="button" className="std-card" aria-label={design.name} title={design.name} onClick={() => onPick(design)}>
      <span className="std-card-ready" style={{ aspectRatio: `${sheet.width} / ${sheet.height}`, background }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cloudinaryUrl(design.image, 'f_auto,q_auto,w_400,c_limit')} alt="" loading="lazy" />
      </span>
    </button>
  );
}
