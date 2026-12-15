'use client';

import Link from 'next/link';
import { cloudinaryThumb } from '@/lib/format';
import { giftHref, type Gift } from '@/lib/hediyelik';

export type GiftRow = Gift & { cost?: number; adet?: number };

const tl = (v: number) => `${v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}₺`;

/** Her ürün tek kartta: kaça alındı, kaça satılıyor, kaç tane var, nereden alındı. */
export default function HediyelikListesi({ gifts, busy, onEdit, onDelete }: {
  gifts: GiftRow[]; busy: boolean; onEdit: (g: GiftRow) => void; onDelete: (g: GiftRow) => void;
}) {
  const sorted = [...gifts].sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <ul className="adm-gift-cards">
      {sorted.map((g) => (
        <li key={g.id} className={g.active ? 'adm-gift-card' : 'adm-gift-card is-off'}>
          <div className="adm-gift-head">
            {g.images[0]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={cloudinaryThumb(g.images[0])} alt="" />
              : <span className="adm-gift-noimg" aria-hidden="true" />}
            <div>
              <h3>{g.title}</h3>
              <p>{g.active ? 'Satışta' : 'Satışta değil'} · <Link href={giftHref(g.id)} target="_blank">Sayfasını gör</Link></p>
            </div>
          </div>
          <dl className="adm-gift-numbers">
            <div><dt>Alış</dt><dd>{g.cost ? tl(g.cost) : '—'}</dd></div>
            <div><dt>Satış</dt><dd>{tl(g.price)}</dd></div>
            <div><dt>Fark</dt><dd>{g.cost ? tl(g.price - g.cost) : '—'}</dd></div>
            <div><dt>Stok</dt><dd>{g.adet ?? '—'}</dd></div>
          </dl>
          {(g.supplier || g.supplierUrl) && (
            <p className="adm-gift-supplier">
              Alındığı yer: <b>{g.supplier || 'Tedarikçi'}</b>
              {g.supplierUrl && (
                <a className="btn btn-secondary btn-sm" href={g.supplierUrl} target="_blank" rel="noopener noreferrer">Satıcıda aç ↗</a>
              )}
            </p>
          )}
          {g.note && <p className="adm-gift-note">{g.note}</p>}
          <div className="adm-gift-actions">
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => onEdit(g)}>Düzenle</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => onDelete(g)}>Sil</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
