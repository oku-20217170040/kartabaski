'use client';

import { useMemo } from 'react';
import { cloudinaryUrl } from '@/lib/format';
import type { ReadyTemplate } from '@/lib/hazir-tasarim-turleri';
import { readyLayers } from '@/lib/tasarim/belge';
import { useAssets } from '@/lib/tasarim/use-varliklar';
import type { PhotoSource } from '@/lib/tasarim/varliklar';
import Kucuk from '../Kucuk';
import { useInView } from '../use-in-view';

interface Props {
  design: ReadyTemplate;
  /** Kartın oranı baskı alanıyla aynıdır; zemin kupanın rengidir. */
  sheet: { width: number; height: number };
  background: string;
  onPick: (design: ReadyTemplate) => void;
}

const WIDTH = 240;

/** Görsel, tahtadaki gibi çizilir: boş payı atılmış ve ortalanmış. */
function Drawing({ design, height, background }: { design: ReadyTemplate; height: number; background: string }) {
  const layers = useMemo(() => readyLayers(), []);
  const sources: PhotoSource[] = [{
    n: -1, key: `ready-kucuk:${design.image}`, url: cloudinaryUrl(design.image, 'f_auto,q_auto,w_500,c_limit'), trim: true,
  }];
  const { assets } = useAssets(layers, sources);
  return <Kucuk layers={layers} assets={assets} background={background} width={WIDTH} height={height} />;
}

/** Yönetim panelinden eklenen hazır tasarımın kartı. Yalnız ekrandaki kart çizilir. */
export default function HazirKart({ design, sheet, background, onPick }: Props) {
  const [ref, seen] = useInView<HTMLButtonElement>(false);
  const height = Math.round((WIDTH * sheet.height) / sheet.width);
  return (
    <button ref={ref} type="button" className="std-card" aria-label={design.name} title={design.name} onClick={() => onPick(design)}>
      {seen
        ? <Drawing design={design} height={height} background={background} />
        : <span className="std-card-space" style={{ aspectRatio: `${WIDTH} / ${height}` }} />}
    </button>
  );
}
