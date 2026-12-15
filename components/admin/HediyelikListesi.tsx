'use client';

import Link from 'next/link';
import { cloudinaryThumb } from '@/lib/format';
import { giftHref, type Gift } from '@/lib/hediyelik';
import { LOW_STOCK, marginPercent, tl } from '@/lib/hediyelik-panel';

export type GiftRow = Gift & { cost?: number; adet?: number };

/** Masaüstünde tablo gibi satırlar, telefonda kartlar (aynı işaretleme, CSS ayırır). */
export default function HediyelikListesi({ gifts, busy, onEdit, onToggle }: {
  gifts: GiftRow[]; busy: boolean; onEdit: (g: GiftRow) => void; onToggle: (g: GiftRow) => void;
}) {
  return (
    <ul className="hd-list">
      {gifts.map((g) => {
        const margin = marginPercent(g.price, g.cost);
        const low = g.adet !== undefined && g.adet <= LOW_STOCK;
        return (
          <li key={g.id} className={g.active ? 'hd-row' : 'hd-row is-off'}>
            <button type="button" className="hd-main" onClick={() => onEdit(g)} aria-label={`${g.title}, düzenle`}>
              {g.images[0]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img className="hd-thumb" src={cloudinaryThumb(g.images[0])} alt="" />
                : <span className="hd-thumb hd-noimg" aria-hidden="true" />}
              <span className="hd-name">
                <b>{g.title}</b>
                <small>{g.supplier || 'Tedarikçi yazılmamış'}</small>
              </span>
            </button>
            <dl className="hd-nums">
              <div><dt>Alış</dt><dd>{g.cost ? tl(g.cost) : '—'}</dd></div>
              <div><dt>Satış</dt><dd>{tl(g.price)}</dd></div>
              <div><dt>Kâr</dt><dd className={margin !== null && margin < 30 ? 'is-warn' : undefined}>{margin !== null ? `%${margin}` : '—'}</dd></div>
              <div><dt>Stok</dt><dd className={low ? 'is-warn' : undefined}>{g.adet ?? '—'}</dd></div>
            </dl>
            <div className="hd-side">
              <button
                type="button"
                role="switch"
                aria-checked={g.active}
                className={g.active ? 'hd-switch is-on' : 'hd-switch'}
                disabled={busy}
                onClick={() => onToggle(g)}
                aria-label={`${g.title}: ${g.active ? 'satışta' : 'satışta değil'}`}
              >
                <span aria-hidden="true" />
                <em>{g.active ? 'Satışta' : 'Satışta değil'}</em>
              </button>
              <span className="hd-links">
                <Link href={giftHref(g.id)} target="_blank">Sayfası</Link>
                {g.supplierUrl && <a href={g.supplierUrl} target="_blank" rel="noopener noreferrer">Satıcıda aç ↗</a>}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
