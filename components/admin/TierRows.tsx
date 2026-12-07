'use client';

import { MAX_TIERS, inversions, type DiscountKind, type DiscountTier, type TierDraft } from '@/lib/indirim';

const fmt = (n: number) => new Intl.NumberFormat('tr-TR').format(n);

/** Basamak satırları: kaç adetten itibaren, ne kadar indirim (% ya da ₺). */
export default function TierRows({ drafts, onChange }: { drafts: TierDraft[]; onChange: (drafts: TierDraft[]) => void }) {
  const setRow = (i: number, patch: Partial<TierDraft>) => onChange(drafts.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  const addRow = () => {
    const last = Math.max(1, ...drafts.map((d) => Number(d.min) || 0));
    onChange([...drafts, { min: String(drafts.length ? last + 10 : 5), kind: 'yuzde', value: '' }]);
  };

  return (
    <>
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
          <button type="button" className="adm-tier-del" aria-label={`${d.min || ''} adet aralığını sil`} onClick={() => onChange(drafts.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      {drafts.length < MAX_TIERS && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={addRow}>+ Aralık ekle</button>
      )}
    </>
  );
}

/** Basamak sınırında az alan daha çok ödüyorsa yöneticiye söyler. */
export function TersFiyatUyarisi({ base, tiers }: { base: number; tiers: DiscountTier[] }) {
  const list = inversions(base, tiers);
  if (!list.length) return null;
  return (
    <div className="adm-field-warn" role="note">
      {list.map((x) => (
        <div key={x.to}>
          {x.from === x.to - 1 ? x.from : `${x.from}–${x.to - 1}`} adet alan, {x.to} adet alandan fazla ödüyor (en çok {fmt(x.gap)}₺).
        </div>
      ))}
    </div>
  );
}
