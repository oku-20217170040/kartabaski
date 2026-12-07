import { priceRows, rangeLabel, rowAt, type DiscountTier } from '@/lib/indirim';

const fmt = (n: number) => new Intl.NumberFormat('tr-TR').format(n);

interface Props {
  base: number;
  tiers: DiscountTier[];
  /** Seçili adet: karşılık gelen kutu işaretlenir. */
  qty?: number;
  /** Verilirse kutular düğme olur (aralığın ilk adedi). */
  onPick?: (from: number) => void;
}

/** Adede göre adet fiyatı kutuları. İndirim yoksa hiçbir şey çizmez. */
export default function AdetFiyatlari({ base, tiers, qty, onPick }: Props) {
  const rows = priceRows(base, tiers);
  if (!rows.length) return null;
  const active = qty ? rowAt(rows, qty) : undefined;
  return (
    <ul className="kademe" aria-label="Adede göre adet fiyatı">
      {rows.map((r) => {
        const on = active?.from === r.from;
        const inner = (
          <>
            <span>{rangeLabel(r)}</span>
            <b>{fmt(r.unit)}₺</b>
            <small>{r.percent ? `%${r.percent} indirim` : 'adet fiyatı'}</small>
          </>
        );
        return (
          <li key={r.from} className={on ? 'is-on' : undefined}>
            {onPick
              ? <button type="button" aria-pressed={on} onClick={() => onPick(r.from)}>{inner}</button>
              : <div>{inner}</div>}
          </li>
        );
      })}
    </ul>
  );
}
