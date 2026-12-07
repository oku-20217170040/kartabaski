'use client';

import Kucuk from '@/components/cart/Kucuk';
import { ICopy, IPlus } from '@/components/tasarim/ikonlar';
import { CloseIcon } from '@/components/icons';
import { MAX_CART_ITEMS, MAX_QTY, clampQty } from '@/lib/cart';
import { sideSummary } from '@/lib/design-sides';
import { formatPriceRange } from '@/lib/format';
import { unitPriceAt, type DiscountTier } from '@/lib/indirim';
import type { CartItem } from '@/lib/cart-types';

interface Props {
  /** Sepette bu kupanın satırları, eklenme sırasıyla. */
  lines: CartItem[];
  /** Ekranda açık olan satır; yoksa henüz kaydedilmemiş yeni tasarım. */
  current?: string;
  base: number;
  tiers: DiscountTier[];
  /** Sepetteki toplam satır sayısı (sınır için). */
  count: number;
  busy: boolean;
  onQty: (key: string, qty: number) => void;
  onEdit: (key: string) => void;
  onCopy: (key: string) => void;
  onRemove: (key: string) => void;
  onBlank: () => void;
  onCart: () => void;
}

/** Bir kupanın bütün tasarımları: her birine ayrı adet, çoğaltma ve silme. */
export default function TasarimSeti({ lines, current, base, tiers, count, busy, onQty, onEdit, onCopy, onRemove, onBlank, onCart }: Props) {
  const total = lines.reduce((n, l) => n + l.qty, 0);
  const unit = unitPriceAt(base, total, tiers);
  const full = count >= MAX_CART_ITEMS;
  return (
    <div className="std-set">
      <p className="std-note">Her tasarım sepete ayrı kaydedilir. İndirim hepsinin toplam adedine göre hesaplanır.</p>
      <ul className="std-set-list">
        {lines.map((l, i) => (
          <li key={l.key} className={l.key === current ? 'is-on' : undefined}>
            <button type="button" className="std-set-shot" onClick={() => onEdit(l.key)} disabled={busy} aria-label={`${i + 1}. tasarımı düzenle`}>
              <Kucuk item={l} />
            </button>
            <div className="std-set-info">
              <b>{i + 1}. tasarım{l.key === current && <small> · ekranda</small>}</b>
              <span>{[l.color, l.design && sideSummary(l.design)].filter(Boolean).join(' · ') || 'Boş'}</span>
              <div className="cart-qty" role="group" aria-label={`${i + 1}. tasarım adedi`}>
                <button type="button" onClick={() => onQty(l.key, clampQty(l.qty - 1))} disabled={busy || l.qty <= 1} aria-label="Adedi azalt">−</button>
                <input type="text" inputMode="numeric" aria-label="Adet" value={l.qty} disabled={busy} onChange={(e) => onQty(l.key, clampQty(Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || 1))} />
                <button type="button" onClick={() => onQty(l.key, clampQty(l.qty + 1))} disabled={busy || l.qty >= MAX_QTY} aria-label="Adedi artır">+</button>
              </div>
            </div>
            <div className="std-set-acts">
              <button type="button" className="std-chip" onClick={() => onCopy(l.key)} disabled={busy || full}><ICopy size={18} /> Çoğalt</button>
              <button type="button" className="std-set-del" onClick={() => onRemove(l.key)} disabled={busy} aria-label={`${i + 1}. tasarımı sil`} title="Sil"><CloseIcon size={18} /></button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="std-chip std-set-new" onClick={onBlank} disabled={busy || full}><IPlus size={18} /> Boş yeni tasarım</button>
      {full && <p className="std-note" role="status">Sepet {MAX_CART_ITEMS} tasarımla dolu. Daha fazlası için WhatsApp’tan yazın.</p>}
      {base > 0 && (
        <p className="std-total" role="status">
          <span>{total} adet × {formatPriceRange(unit, 0)}{unit < base && <s>{formatPriceRange(base, 0)}</s>}</span>
          <b>{formatPriceRange(unit * total, 0)}</b>
        </p>
      )}
      <button type="button" className="btn btn-primary btn-block" onClick={onCart} disabled={busy}>{busy ? 'Kaydediliyor…' : 'Sepete git'}</button>
    </div>
  );
}
