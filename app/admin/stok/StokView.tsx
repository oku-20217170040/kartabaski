'use client';

import { useState } from 'react';
import type { StockColor, StockPage, StockProduct } from '@/lib/actions-stok';
import { TEK, isLow, isSoldOut, rowName, stockLabel, type StockChange } from '@/lib/stok';

export interface StockHandlers {
  change: (input: { productId: string; color: string; kind: StockChange; qty: number; amount?: number; name?: string }) => Promise<void>;
  threshold: (productId: string, color: string, esik: number | null) => Promise<void>;
  untrack: (productId: string, color: string) => Promise<void>;
}

const KINDS: Record<StockChange, string> = { ekle: 'Ekle', azalt: 'Azalt', say: 'Sayımı düzelt' };
const REASONS = { ekle: 'Eklendi', azalt: 'Azaltıldı', say: 'Sayım', baski: 'Baskıya alındı', geri: 'Geri eklendi' } as const;
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 6);
const asRow = (c: StockColor) => (c.adet === undefined ? undefined : { adet: c.adet, esik: c.esik });
const needsAttention = (c: StockColor) => isSoldOut(asRow(c), c.bekleyen) || isLow(asRow(c), c.bekleyen);
const when = (ts: number) => new Date(ts).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function Satir({ product, c, handlers }: { product: StockProduct; c: StockColor; handlers: StockHandlers }) {
  const [open, setOpen] = useState<StockChange | null>(null);
  const [qty, setQty] = useState('');
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState(c.esik === undefined ? '' : String(c.esik));
  const [busy, setBusy] = useState(false);
  const row = asRow(c);
  const tracked = Boolean(row);
  const out = isSoldOut(row, c.bekleyen);
  const low = !out && isLow(row, c.bekleyen);
  const name = rowName({ productId: product.id, color: c.color, title: product.title });
  const label = c.color === TEK ? 'Tek renk' : c.color;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try { await task(); setOpen(null); setQty(''); setAmount(''); }
    finally { setBusy(false); }
  };
  const start = (kind: StockChange) => { setOpen(open === kind ? null : kind); setQty(''); setAmount(''); };
  const valid = qty !== '' && (open === 'say' || Number(qty) > 0);
  const saveLimit = () => {
    const next = limit === '' ? null : Number(limit);
    if (next !== (c.esik ?? null)) void run(() => handlers.threshold(product.id, c.color, next));
  };

  return (
    <li className="adm-stok-row">
      <div className="adm-stok-head">
        <b>{label}</b>
        <span className={`adm-stok-durum${out ? ' is-out' : low ? ' is-low' : ''}`}>
          {stockLabel(out)}{low ? ' · az kaldı' : ''}{!tracked ? ' · sayım girilmedi' : ''}
        </span>
      </div>
      {tracked && (
        <p className="adm-stok-nums">
          Elde <b>{c.adet}</b>{c.bekleyen > 0 && <> · baskı bekleyen <b>{c.bekleyen}</b> · kullanılabilir <b>{c.adet! - c.bekleyen}</b></>}
        </p>
      )}
      <div className="adm-stok-actions">
        {(tracked ? (['ekle', 'azalt', 'say'] as StockChange[]) : (['say'] as StockChange[])).map((k) => (
          <button key={k} type="button" className={`btn btn-sm ${open === k ? 'btn-primary' : 'btn-outline'}`} aria-expanded={open === k} onClick={() => start(k)} disabled={busy}>
            {tracked ? KINDS[k] : 'Sayım gir'}
          </button>
        ))}
        {tracked && (
          <label className="adm-stok-limit">
            <span>Uyarı sınırı</span>
            <input className="form-input" inputMode="numeric" placeholder="yok" aria-label={`${name} uyarı sınırı`} value={limit} disabled={busy}
              onChange={(e) => setLimit(digits(e.target.value))} onBlur={saveLimit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          </label>
        )}
      </div>
      {open && (
        <form className="adm-stok-form" onSubmit={(e) => {
          e.preventDefault();
          if (!valid || busy) return;
          const money = Number(amount.replace(',', '.'));
          void run(() => handlers.change({ productId: product.id, color: c.color, kind: open, qty: Number(qty), name, ...(open === 'ekle' && money > 0 ? { amount: money } : {}) }));
        }}>
          <label>
            <span>{open === 'say' ? 'Sayılan adet' : open === 'ekle' ? 'Gelen adet' : 'Eksilen adet'}</span>
            <input className="form-input" inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(digits(e.target.value))} />
          </label>
          {open === 'ekle' && (
            <label>
              <span>Alış tutarı, toplam ₺ (isteğe bağlı)</span>
              <input className="form-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} />
            </label>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={!valid || busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
          {open === 'say' && tracked && (
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void run(() => handlers.untrack(product.id, c.color))}>Takibi bırak</button>
          )}
        </form>
      )}
    </li>
  );
}

export default function StokView({ data, handlers }: { data: StockPage; handlers: StockHandlers }) {
  const [only, setOnly] = useState(false);
  const all = data.products.flatMap((p) => p.colors);
  const attention = all.filter(needsAttention).length;
  const shown = only
    ? data.products.map((p) => ({ ...p, colors: p.colors.filter(needsAttention) })).filter((p) => p.colors.length)
    : data.products;
  const titles = new Map(data.products.map((p) => [p.id, p.title]));

  return (
    <>
      <div className="admin-header"><h1>Stok</h1></div>
      {data.deneme && (
        <div className="adm-alert" role="status">Deneme modu: girdiğiniz sayılar ayrı tutulur, canlı siteyi ve Muhasebe’yi etkilemez.</div>
      )}
      <p className="adm-card-sub">
        Boş kupa sayıları. Makine’de iş baskıya geçince adet kendiliğinden düşer. Sayım girilmemiş renk sitede “Stokta” görünür.
      </p>
      <div className="adm-stok-filter" role="group" aria-label="Liste">
        <button type="button" className={`btn btn-sm ${only ? 'btn-outline' : 'btn-primary'}`} aria-pressed={!only} onClick={() => setOnly(false)}>Hepsi</button>
        <button type="button" className={`btn btn-sm ${only ? 'btn-primary' : 'btn-outline'}`} aria-pressed={only} onClick={() => setOnly(true)}>Az kalan ve tükenen ({attention})</button>
      </div>

      {shown.length === 0 && <p className="adm-empty">{only ? 'Az kalan kupa yok.' : 'Ürün yok.'}</p>}
      {shown.map((p) => (
        <section key={p.id} className="card adm-card-pad adm-stok-card">
          <h2 className="adm-card-title">{p.title}</h2>
          <ul>{p.colors.map((c) => <Satir key={c.color} product={p} c={c} handlers={handlers} />)}</ul>
        </section>
      ))}

      <section className="card adm-card-pad adm-stok-card">
        <h2 className="adm-card-title">Son hareketler</h2>
        {data.moves.length === 0 ? <p className="adm-empty">Henüz hareket yok.</p> : (
          <ul className="adm-stok-moves">
            {data.moves.map((m) => (
              <li key={m.id}>
                <span>{rowName({ productId: m.productId, color: m.color, title: titles.get(m.productId) ?? 'Silinmiş ürün' })}</span>
                <b>{m.delta > 0 ? `+${m.delta}` : m.delta} → {m.adet}</b>
                <small>{REASONS[m.reason]} · {m.by} · {when(m.ts)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
