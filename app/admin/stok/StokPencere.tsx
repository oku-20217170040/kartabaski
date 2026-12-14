'use client';

import { useEffect, useState } from 'react';
import type { StockColor, StockPage, StockProduct } from '@/lib/actions-stok';
import { STOK_MAX, TEK, applyChange, rowName, type StockChange } from '@/lib/stok';
import { Foto, Nokta, reasonLabel, when, type StockHandlers } from './StokView';

const KINDS: { key: StockChange; label: string }[] = [
  { key: 'ekle', label: 'Geldi' },
  { key: 'azalt', label: 'Çıkar' },
  { key: 'say', label: 'Sayım' },
];
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 5);

/** Bir rengin adedini değiştirme penceresi. */
export default function StokPencere({ product, c, handlers, moves, onClose }: {
  product: StockProduct; c: StockColor; handlers: StockHandlers; moves: StockPage['moves']; onClose: () => void;
}) {
  const tracked = c.adet !== undefined;
  const [kind, setKind] = useState<StockChange>(tracked ? 'ekle' : 'say');
  const [qty, setQty] = useState('');
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState(c.esik === undefined ? '' : String(c.esik));
  const [busy, setBusy] = useState(false);
  const n = Number(qty);
  const valid = qty !== '' && (kind === 'say' || n > 0);
  const next = valid ? applyChange(c.adet ?? 0, kind, n) : null;
  const name = rowName({ productId: product.id, color: c.color, title: product.title });

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const run = async (task: () => Promise<void>, close: boolean) => {
    setBusy(true);
    try { await task(); if (close) onClose(); } catch { /* hata bildirimi sayfada gösterildi */ }
    setBusy(false);
  };
  const step = (by: number) => setQty(String(Math.min(STOK_MAX, Math.max(0, n + by))));
  const saveLimit = () => {
    const value = limit === '' ? null : Number(limit);
    if (value !== (c.esik ?? null)) void run(() => handlers.threshold(product.id, c.color, value), false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    const money = Number(amount.replace(',', '.'));
    void run(() => handlers.change({ productId: product.id, color: c.color, kind, qty: n, name, ...(kind === 'ekle' && money > 0 ? { amount: money } : {}) }), true);
  };
  const action = !valid ? 'Adet girin' : kind === 'ekle' ? `${n} adet ekle` : kind === 'azalt' ? `${n} adet çıkar` : `Sayımı ${n} yap`;

  return (
    <div className="adm-modal-backdrop" onClick={onClose}>
      <div className="adm-modal adm-stok-pencere" role="dialog" aria-modal="true" aria-label={name} onClick={(e) => e.stopPropagation()}>
        <div className="adm-stok-bas">
          <Foto image={product.image} />
          <div>
            <h2>{product.title}</h2>
            <p><Nokta color={c.color} />{c.color === TEK ? 'Tek renk' : c.color}</p>
          </div>
          <button type="button" className="adm-stok-kapat" onClick={onClose} aria-label="Kapat">×</button>
        </div>

        <p className="adm-stok-simdi">
          <b>{c.adet ?? '–'}</b>
          <span>{!tracked ? 'sayım girilmedi' : c.bekleyen > 0 ? `elde · ${c.bekleyen} tanesi baskı bekliyor` : 'adet elde'}</span>
        </p>

        <form onSubmit={submit}>
          {tracked && (
            <div className="adm-stok-secim" role="group" aria-label="İşlem">
              {KINDS.map((k) => (
                <button key={k.key} type="button" className={kind === k.key ? 'is-on' : ''} aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>{k.label}</button>
              ))}
            </div>
          )}
          <div className="adm-stok-adim">
            <button type="button" onClick={() => step(-1)} aria-label="Bir azalt">−</button>
            <input className="form-input" inputMode="numeric" placeholder="0" aria-label={kind === 'say' ? 'Sayılan adet' : 'Adet'} value={qty} onChange={(e) => setQty(digits(e.target.value))} />
            <button type="button" onClick={() => step(1)} aria-label="Bir artır">+</button>
          </div>
          <div className="adm-stok-hizli">
            {[5, 10, 25, 50].map((v) => <button key={v} type="button" onClick={() => step(v)}>+{v}</button>)}
          </div>
          {kind === 'ekle' && (
            <label className="adm-stok-tutar">
              <span>Ödenen toplam ₺ (yazarsanız Muhasebe’ye gider olur)</span>
              <input className="form-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} />
            </label>
          )}
          <p className="adm-stok-sonra" aria-live="polite">{next !== null && tracked ? <>Yeni adet: <b>{next}</b></> : ' '}</p>
          <button type="submit" className="btn btn-primary adm-stok-kaydet" disabled={!valid || busy}>{busy ? 'Kaydediliyor…' : action}</button>
        </form>

        {tracked && (
          <div className="adm-stok-alt">
            <label>
              <span>Şu sayıya inince uyar</span>
              <input className="form-input" inputMode="numeric" placeholder="yok" value={limit} disabled={busy}
                onChange={(e) => setLimit(digits(e.target.value))} onBlur={saveLimit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
            </label>
            <button type="button" disabled={busy} onClick={() => void run(() => handlers.untrack(product.id, c.color), true)}>Takibi bırak</button>
          </div>
        )}

        {moves.length > 0 && (
          <ul className="adm-stok-moves">
            {moves.map((m) => (
              <li key={m.id}>
                <span>{reasonLabel(m.reason)}</span>
                <b>{m.delta > 0 ? `+${m.delta}` : m.delta} → {m.adet}</b>
                <small>{m.by} · {when(m.ts)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
