'use client';

import { useState } from 'react';
import type { StockColor, StockPage, StockProduct } from '@/lib/actions-stok';
import { cloudinaryUrl, colorSwatch } from '@/lib/format';
import { TEK, rowName } from '@/lib/stok';
import { colorState, fold, matchColors, totalOf, type StockFilter } from './liste';
import StokPencere from './StokPencere';
import { useHatirla } from '@/lib/geri';

export interface StockHandlers {
  change: (input: { productId: string; color: string; kind: 'ekle' | 'azalt' | 'say'; qty: number; amount?: number; name?: string }) => Promise<void>;
  threshold: (productId: string, color: string, esik: number | null) => Promise<void>;
  untrack: (productId: string, color: string) => Promise<void>;
}

const REASONS = { ekle: 'Eklendi', azalt: 'Azaltıldı', say: 'Sayım', baski: 'Baskıya alındı', geri: 'Geri eklendi' } as const;
export const when = (ts: number) => new Date(ts).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const reasonLabel = (reason: keyof typeof REASONS) => REASONS[reason];

export function Nokta({ color }: { color: string }) {
  const hex = color === TEK ? null : colorSwatch(color);
  return <span className={`adm-stok-nokta${hex ? '' : ' is-bos'}`} style={hex ? { background: hex } : undefined} aria-hidden="true" />;
}

export function Foto({ image }: { image?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- küçük yönetim görseli, Cloudinary boyutlandırıyor
  return image ? <img className="adm-stok-foto" src={cloudinaryUrl(image, 'f_auto,q_auto,w_120,h_120,c_fill')} alt="" loading="lazy" /> : <span className="adm-stok-foto" />;
}

function Kutu({ c, onOpen }: { c: StockColor; onOpen: () => void }) {
  const state = colorState(c);
  const label = c.color === TEK ? 'Adet' : c.color;
  const note = state === 'sayimsiz' ? 'Sayım gir' : c.bekleyen > 0 ? `${c.bekleyen} baskı bekliyor` : state === 'tukendi' ? 'Tükendi' : state === 'az' ? 'Az kaldı' : '';
  return (
    <li>
      <button type="button" className={`adm-stok-kutu is-${state}`} onClick={onOpen}>
        <span className="adm-stok-kutu-ad"><Nokta color={c.color} />{label}</span>
        <b>{c.adet ?? '–'}</b>
        <small>{note}</small>
      </button>
    </li>
  );
}

function Urun({ p, colors, showAll, onOpen }: { p: StockProduct; colors: StockColor[]; showAll: boolean; onOpen: (color: string) => void }) {
  const [open, setOpen] = useState(false);
  // Varsayılan görünümde biten renkler katlanır; ürünün tamamı bittiyse tek satır kalır.
  const hidden = showAll || open ? [] : colors.filter((c) => c.adet === 0 && c.bekleyen === 0);
  const visible = colors.filter((c) => !hidden.includes(c));
  const total = totalOf(p);
  const out = p.colors.filter((c) => colorState(c) === 'tukendi').length;

  return (
    <section className="card adm-stok-urun" aria-label={p.title}>
      <div className="adm-stok-bas">
        <Foto image={p.image} />
        <div>
          <h2>{p.title}</h2>
          <p>{total} adet{out > 0 && <span> · {p.colors.length > 1 ? `${out} renk tükendi` : 'Tükendi'}</span>}</p>
        </div>
      </div>
      {visible.length > 0 && <ul className="adm-stok-kutular">{visible.map((c) => <Kutu key={c.color} c={c} onOpen={() => onOpen(c.color)} />)}</ul>}
      {hidden.length > 0 && (
        <button type="button" className="adm-stok-daha" onClick={() => setOpen(true)}>
          {visible.length ? `Tükenen ${hidden.length} rengi göster` : p.colors.length > 1 ? `${hidden.length} rengi göster` : 'Adet ekle'}
        </button>
      )}
    </section>
  );
}

const FILTERS: { key: StockFilter; label: string }[] = [
  { key: 'hepsi', label: 'Hepsi' },
  { key: 'stokta', label: 'Stokta' },
  { key: 'az', label: 'Az kalan' },
  { key: 'tukendi', label: 'Tükenen' },
];

export default function StokView({ data, handlers }: { data: StockPage; handlers: StockHandlers }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useHatirla<StockFilter>('stok', 'hepsi');
  const [selected, setSelected] = useState<{ productId: string; color: string } | null>(null);

  const all = data.products.flatMap((p) => p.colors);
  const counts: Record<StockFilter, number> = {
    hepsi: all.length,
    stokta: all.filter((c) => matchColors({ title: '', colors: [c] }, '', 'stokta').length).length,
    az: all.filter((c) => colorState(c) === 'az').length,
    tukendi: all.filter((c) => colorState(c) === 'tukendi').length,
  };
  const searching = fold(query) !== '';
  const shown = data.products
    .map((p) => ({ p, colors: matchColors(p, query, filter) }))
    .filter((x) => x.colors.length)
    .sort((a, b) => totalOf(b.p) - totalOf(a.p));
  // Elde hiç olmayan ürünler sayfayı doldurmasın: ayrı, kapalı bir bölümde durur.
  const split = filter === 'hepsi' && !searching;
  const main = split ? shown.filter((x) => totalOf(x.p) > 0 || x.p.colors.some((c) => c.adet === undefined)) : shown;
  const empty = split ? shown.filter((x) => !main.includes(x)) : [];

  const product = data.products.find((p) => p.id === selected?.productId);
  const color = product?.colors.find((c) => c.color === selected?.color);
  const titles = new Map(data.products.map((p) => [p.id, p.title]));
  const card = ({ p, colors }: { p: StockProduct; colors: StockColor[] }, showAll: boolean) => (
    <Urun key={p.id} p={p} colors={colors} showAll={showAll} onOpen={(c) => setSelected({ productId: p.id, color: c })} />
  );

  return (
    <div className="adm-stok">
      <div className="admin-header">
        <h1>Stok</h1>
        <p className="adm-stok-toplam"><b>{data.products.reduce((n, p) => n + totalOf(p), 0)}</b> boş kupa</p>
      </div>
      {data.deneme && (
        <div className="adm-alert" role="status">Deneme modu: girdiğiniz sayılar ayrı tutulur, canlı siteyi ve Muhasebe’yi etkilemez.</div>
      )}

      <div className="adm-stok-ara">
        <input type="search" className="form-input" placeholder="Ürün ya da renk ara (ör. latte siyah)" aria-label="Stokta ara" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="adm-stok-filtre" role="group" aria-label="Süz">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" className={filter === f.key ? 'is-on' : ''} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}{f.key !== 'hepsi' && <span>{counts[f.key]}</span>}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 && (
        <p className="adm-empty">{searching ? `“${query.trim()}” için sonuç yok.` : filter === 'az' ? 'Az kalan kupa yok.' : 'Gösterilecek kupa yok.'}</p>
      )}
      {main.map((x) => card(x, searching || filter !== 'hepsi'))}
      {empty.length > 0 && (
        <details className="adm-stok-bitenler">
          <summary>Stoğu olmayan ürünler ({empty.length})</summary>
          {empty.map((x) => card(x, false))}
        </details>
      )}

      <details className="adm-stok-bitenler">
        <summary>Son hareketler</summary>
        {data.moves.length === 0 ? <p className="adm-empty">Henüz hareket yok.</p> : (
          <ul className="adm-stok-moves card">
            {data.moves.map((m) => (
              <li key={m.id}>
                <span>{rowName({ productId: m.productId, color: m.color, title: titles.get(m.productId) ?? 'Silinmiş ürün' })}</span>
                <b>{m.delta > 0 ? `+${m.delta}` : m.delta} → {m.adet}</b>
                <small>{REASONS[m.reason]} · {m.by} · {when(m.ts)}</small>
              </li>
            ))}
          </ul>
        )}
      </details>

      <p className="adm-card-sub">Bir rengin üstüne dokunup adet ekleyin ya da çıkarın. Makine’de iş baskıya geçince adet kendiliğinden düşer. Sayım girilmemiş renk sitede “Stokta” görünür.</p>

      {product && color && (
        <StokPencere key={`${product.id}/${color.color}`} product={product} c={color} handlers={handlers}
          moves={data.moves.filter((m) => m.productId === product.id && m.color === color.color).slice(0, 4)} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
