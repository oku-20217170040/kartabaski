'use client';

import Link from 'next/link';
import AdetFiyatlari from '@/components/AdetFiyatlari';
import TierRows, { TersFiyatUyarisi } from '@/components/admin/TierRows';
import { readDrafts, toDrafts, type DiscountTier, type TierDraft } from '@/lib/indirim';

export type DiscountMode = 'standart' | 'ozel' | 'yok';

export const discountModeOf = (tiers?: DiscountTier[] | null): DiscountMode =>
  !tiers ? 'standart' : tiers.length ? 'ozel' : 'yok';

const MODES: { id: DiscountMode; label: string }[] = [
  { id: 'standart', label: 'Standart' },
  { id: 'ozel', label: 'Bu ürüne özel' },
  { id: 'yok', label: 'İndirim yok' },
];

interface Props {
  mode: DiscountMode;
  drafts: TierDraft[];
  /** Tek adet fiyatı; önizleme bundan hesaplanır. */
  base: number;
  /** Panelden ayarlanan standart basamaklar. */
  standard: DiscountTier[];
  onChange: (mode: DiscountMode, drafts: TierDraft[]) => void;
}

export default function IndirimEditor({ mode, drafts, base, standard, onChange }: Props) {
  const custom = mode === 'ozel' ? readDrafts(drafts, base) : null;
  const shown = mode === 'standart' ? standard : custom && !custom.error ? custom.tiers : [];

  return (
    <div className="card adm-card-pad" id="pf-discount" tabIndex={-1}>
      <h2 className="adm-card-title">Adet İndirimi</h2>
      <p className="adm-card-sub">Aynı üründen çok alan müşteriye adet fiyatı düşer. Standart basamaklar <Link href="/admin/indirim">İndirim ve Kâr</Link> sayfasından değişir.</p>

      <div className="adm-seg" role="group" aria-label="İndirim türü">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            // Özele ilk geçişte standart aralıklar hazır gelir; yalnız değiştirmek yeter.
            onClick={() => onChange(m.id, m.id === 'ozel' && !drafts.length ? toDrafts(standard) : drafts)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'ozel' && (
        <div className="adm-tiers">
          <TierRows drafts={drafts} onChange={(next) => onChange(mode, next)} />
          {custom?.error && <div className="adm-field-error" role="alert">{custom.error}</div>}
        </div>
      )}

      {mode === 'yok' ? (
        <div className="adm-field-hint">Bu ürün her adette tek fiyattan satılır.</div>
      ) : !(base > 0) ? (
        <div className="adm-field-hint">Fiyatları görmek için tek adet fiyatını yazın.</div>
      ) : shown.length > 0 && (
        <div className="adm-tier-preview">
          <div className="adm-field-hint">Müşteri ürün sayfasında bunu görür:</div>
          <AdetFiyatlari base={base} tiers={shown} />
          <TersFiyatUyarisi base={base} tiers={shown} />
        </div>
      )}
    </div>
  );
}
