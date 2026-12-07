'use client';

import { useState } from 'react';
import Link from 'next/link';
import Kucuk from '@/components/cart/Kucuk';
import SatirEkleri from '@/components/cart/SatirEkleri';
import { PlusIcon } from '@/components/cart/PlusIcon';
import { MAX_CART_ITEMS, MAX_QTY, clampQty } from '@/lib/cart';
import { formatPriceRange } from '@/lib/format';
import { lineHref } from '@/lib/configurator-lines';
import type { CartItem } from '@/lib/cart-types';

type Priced = CartItem & { listPrice: number };

interface Props {
  /** Aynı kupanın satırları, eklenme sırasıyla (en az iki). */
  items: Priced[];
  busy: boolean;
  /** Sepetteki toplam satır (sınır için). */
  count: number;
  summary: (item: CartItem) => string[];
  onQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onCopy: (key: string) => void;
  /** "Az farkla fazlası" kutusu; adet seçili tasarıma eklenir. */
  upsell: (item: Priced) => React.ReactNode;
}

/** Aynı kupanın bütün tasarımları tek kartta: küçük resimler yan yana, seçilenin ayrıntısı altta. */
export default function SepetGrubu({ items, busy, count, summary, onQty, onRemove, onCopy, upsell }: Props) {
  const [picked, setPicked] = useState('');
  const [all, setAll] = useState(false);
  const item = items.find((i) => i.key === picked) ?? items[items.length - 1];
  const no = items.indexOf(item) + 1;
  const { title, slug, unitPrice, listPrice } = item;
  const qty = items.reduce((n, i) => n + i.qty, 0);
  return (
    <li className="cart-group">
      <div className="cart-group-head">
        <div>
          <Link href={lineHref(slug)} className="cart-row-title">{title}</Link>
          <div className="cart-row-meta">{items.length} tasarım · {qty} adet</div>
          <div className="cart-row-price">
            {unitPrice > 0 ? (
              <>
                {listPrice > unitPrice && <s>{formatPriceRange(listPrice, 0)}</s>}
                {formatPriceRange(unitPrice, 0)}<small> / adet</small>
                {listPrice > unitPrice && <em>%{Math.round((1 - unitPrice / listPrice) * 100)} indirim</em>}
              </>
            ) : 'Fiyat için yazın'}
          </div>
        </div>
        {unitPrice > 0 && <b className="cart-group-total">{formatPriceRange(unitPrice * qty, 0)}</b>}
      </div>

      <ul className={`cart-strip${all ? ' is-all' : ''}`} aria-label={`${title} tasarımları`}>
        {count < MAX_CART_ITEMS && (
          <li>
            <Link href={`/tasarla/${slug}`} className="cart-strip-new"><PlusIcon /> Yeni tasarım</Link>
          </li>
        )}
        {/* En son eklenen önde; numaralar eklenme sırasıdır. */}
        {[...items].reverse().map((i) => {
          const n = items.indexOf(i) + 1;
          return (
            <li key={i.key}>
              <button type="button" aria-pressed={i.key === item.key} onClick={() => setPicked(i.key)} aria-label={`${n}. tasarım, ${i.qty} adet`}>
                <Kucuk item={i} />
                <span>×{i.qty}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {items.length > 3 && (
        <button type="button" className="cart-edit cart-copy" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? 'Daha az göster' : `${items.length} tasarımın hepsini göster`}
        </button>
      )}

      <div className="cart-detail">
        <div className="cart-detail-head">
          <b>{no}. tasarım{item.color ? ` · ${item.color}` : ''}</b>
          <span>{[...summary(item), item.note ? `Not: ${item.note}` : ''].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="cart-row-controls">
          <div className="cart-qty" role="group" aria-label={`${no}. tasarım adedi`}>
            <button type="button" onClick={() => onQty(item.key, item.qty - 1)} disabled={item.qty <= 1 || busy} aria-label="Adedi azalt">−</button>
            <input type="text" inputMode="numeric" aria-label="Adet" value={item.qty} disabled={busy} onChange={(e) => onQty(item.key, clampQty(Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || 1))} />
            <button type="button" onClick={() => onQty(item.key, item.qty + 1)} disabled={item.qty >= MAX_QTY || busy} aria-label="Adedi artır">+</button>
          </div>
          {item.unitPrice > 0 && <span className="cart-row-line">{formatPriceRange(item.unitPrice * item.qty, 0)}</span>}
        </div>
        <div className="cart-detail-acts">
          <Link href={`/tasarla/${item.slug}?satir=${encodeURIComponent(item.key)}`} className="cart-edit">Düzenle</Link>
          {item.design && count < MAX_CART_ITEMS && <button type="button" className="cart-edit cart-copy" disabled={busy} onClick={() => onCopy(item.key)}>Kopyala</button>}
          <button type="button" className="cart-edit cart-copy cart-del" disabled={busy} onClick={() => { setPicked(''); onRemove(item.key); }}>Sil</button>
        </div>
        <SatirEkleri key={item.key} item={item} busy={busy} />
      </div>
      {upsell(item)}
    </li>
  );
}
