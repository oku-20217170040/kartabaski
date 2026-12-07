'use client';

import AdetFiyatlari from '@/components/AdetFiyatlari';
import { DEFAULT_TIERS, MAX_TIERS, readDrafts, toDrafts, type DiscountKind, type DiscountTier, type TierDraft } from '@/lib/indirim';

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
  onChange: (mode: DiscountMode, drafts: TierDraft[]) => void;
}

export default function IndirimEditor({ mode, drafts, base, onChange }: Props) {
  const custom = mode === 'ozel' ? readDrafts(drafts, base) : null;
  const shown = mode === 'standart' ? DEFAULT_TIERS : custom && !custom.error ? custom.tiers : [];

  const setRow = (i: number, patch: Partial<TierDraft>) =>
    onChange(mode, drafts.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  const addRow = () => {
    const last = Math.max(1, ...drafts.map((d) => Number(d.min) || 0));
    onChange(mode, [...drafts, { min: String(drafts.length ? last + 10 : 5), kind: 'yuzde', value: '' }]);
  };

  return (
    <div className="card adm-card-pad" id="pf-discount" tabIndex={-1}>
      <h2 className="adm-card-title">Adet İndirimi</h2>
      <p className="adm-card-sub">Aynı üründen çok alan müşteriye adet fiyatı düşer.</p>

      <div className="adm-seg" role="group" aria-label="İndirim türü">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            // Özele ilk geçişte standart aralıklar hazır gelir; yalnız değiştirmek yeter.
            onClick={() => onChange(m.id, m.id === 'ozel' && !drafts.length ? toDrafts(DEFAULT_TIERS) : drafts)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'ozel' && (
        <div className="adm-tiers">
          {drafts.map((d, i) => (
            <div className="adm-tier" key={i}>
              <label>
                <span>Kaç adetten itibaren</span>
                <input className="form-input" inputMode="numeric" value={d.min} onChange={(e) => setRow(i, { min: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
              </label>
              <label>
                <span>{d.kind === 'yuzde' ? 'İndirim (%)' : 'Adet başı indirim (₺)'}</span>
                <input className="form-input" inputMode="decimal" value={d.value} onChange={(e) => setRow(i, { value: e.target.value.replace(/[^\d.,]/g, '').slice(0, 7) })} />
              </label>
              <div className="adm-seg" role="group" aria-label="İndirim birimi">
                {(['yuzde', 'tl'] as DiscountKind[]).map((k) => (
                  <button key={k} type="button" aria-pressed={d.kind === k} aria-label={k === 'yuzde' ? 'Yüzde' : 'Lira'} onClick={() => d.kind !== k && setRow(i, { kind: k, value: '' })}>
                    {k === 'yuzde' ? '%' : '₺'}
                  </button>
                ))}
              </div>
              <button type="button" className="adm-tier-del" aria-label={`${d.min || ''} adet aralığını sil`} onClick={() => onChange(mode, drafts.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          {drafts.length < MAX_TIERS && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={addRow}>+ Aralık ekle</button>
          )}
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
        </div>
      )}
    </div>
  );
}
