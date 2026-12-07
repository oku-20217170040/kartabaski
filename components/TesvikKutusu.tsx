import type { Nudge } from '@/lib/indirim';

const fmt = (n: number) => `${new Intl.NumberFormat('tr-TR').format(n)}₺`;

/** "Az farkla fazlası": gerçek bedel, basamağa kalan yol ve tek dokunuşla tamamlama. */
export default function TesvikKutusu({ nudge, qty, onAdd }: { nudge: Nudge; qty: number; onAdd: (need: number) => void }) {
  const { need, from, unit, percent, extra, shipExtra } = nudge;
  const total = extra + (shipExtra ?? 0);
  const head = total > 0 ? `${need} adet daha yalnız ${fmt(total)}`
    : total < 0 ? `${need} adet daha alın, ${fmt(-total)} az ödeyin`
    : `Aynı paraya ${need} adet daha`;
  return (
    <div className="tesvik">
      <p className="tesvik-head">{head}</p>
      <p className="kademe-not">
        {from} adette tanesi {fmt(unit)} olur.
        {shipExtra === null ? ' Kargo WhatsApp’ta belirlenir.' : shipExtra !== 0 ? ' Kargo farkı hesaba katıldı.' : ''}
      </p>
      <div className="tesvik-yol" role="progressbar" aria-label={`%${percent} indirime kalan yol`} aria-valuemin={0} aria-valuemax={from} aria-valuenow={qty}>
        <span style={{ width: `${Math.min(100, (qty / from) * 100)}%` }} />
      </div>
      <div className="tesvik-alt">
        <span>%{percent} indirime {need} adet kaldı</span>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onAdd(need)}>{from} adet yap</button>
      </div>
    </div>
  );
}
