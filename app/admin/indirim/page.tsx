'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdetFiyatlari from '@/components/AdetFiyatlari';
import TierRows, { TersFiyatUyarisi } from '@/components/admin/TierRows';
import KargoEsigi from '@/components/admin/KargoEsigi';
import HediyePaketi from '@/components/admin/HediyePaketi';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { getDiscountPageAction, saveCostsAction, saveStandardTiersAction, type ProfitProduct } from '@/lib/actions-indirim';
import { priceRows, rangeLabel, readDrafts, tiersFor, toDrafts, type DiscountTier, type TierDraft } from '@/lib/indirim';

const fmt = (n: number) => new Intl.NumberFormat('tr-TR').format(n);
const num = (s: string) => Number(s.replace(',', '.')) || 0;

export default function IndirimPage() {
  const toast = useToast();
  const [products, setProducts] = useState<ProfitProduct[] | null>(null);
  const [saved, setSaved] = useState<DiscountTier[]>([]);
  const [drafts, setDrafts] = useState<TierDraft[]>([]);
  const [costs, setCosts] = useState<Record<string, string>>({});
  const [sample, setSample] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getDiscountPageAction()
      .then((d) => {
        setProducts(d.products);
        setSaved(d.standard);
        setDrafts(toDrafts(d.standard));
        setCosts(Object.fromEntries(Object.entries(d.costs).map(([id, v]) => [id, String(v)])));
        setSample(String(d.products[0]?.price ?? 300));
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="adm-alert" role="alert">{error}</div>;
  if (!products) return <p>Yükleniyor…</p>;

  const base = num(sample);
  const draft = readDrafts(drafts, base);
  // Kâr tablosu yazarken de güncellensin.
  const standard = draft.error ? saved : draft.tiers;

  const run = async (key: string, task: () => Promise<void>) => {
    setBusy(key);
    try {
      await task();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const saveTiers = () => run('tiers', async () => {
    const { error: problem } = await saveStandardTiersAction(draft.tiers);
    if (problem) throw new Error(problem);
    setSaved(draft.tiers);
    toast.success('Basamaklar kaydedildi; sitede geçerli.');
  });

  const saveCosts = () => run('costs', async () => {
    await saveCostsAction(Object.fromEntries(Object.entries(costs).map(([id, v]) => [id, num(v)])));
    toast.success('Maliyetler kaydedildi.');
  });

  return (
    <>
      <div className="admin-header"><h1>İndirim ve Kâr</h1></div>

      <div className="card adm-card-pad adm-indirim-card">
        <h2 className="adm-card-title">Standart basamaklar</h2>
        <p className="adm-card-sub">Kendine özel indirimi olmayan bütün ürünlerde geçerlidir.</p>
        <div className="adm-tiers">
          <TierRows drafts={drafts} onChange={setDrafts} />
          {draft.error && <div className="adm-field-error" role="alert">{draft.error}</div>}
        </div>
        <label className="adm-sample">
          <span>Örnek tek adet fiyatı (₺)</span>
          <input className="form-input" inputMode="decimal" value={sample} onChange={(e) => setSample(e.target.value.replace(/[^\d.,]/g, '').slice(0, 7))} />
        </label>
        {!draft.error && (
          <div className="adm-tier-preview">
            <AdetFiyatlari base={base} tiers={draft.tiers} />
            <TersFiyatUyarisi base={base} tiers={draft.tiers} />
          </div>
        )}
        <button type="button" className="btn btn-primary" onClick={saveTiers} disabled={Boolean(draft.error) || busy === 'tiers'}>
          {busy === 'tiers' ? 'Kaydediliyor…' : 'Basamakları kaydet'}
        </button>
      </div>

      <KargoEsigi />
      <HediyePaketi />

      <div className="card adm-card-pad adm-indirim-card">
        <h2 className="adm-card-title">Maliyet ve kâr</h2>
        <p className="adm-card-sub">
          Bir adedin size maliyetini yazın (kupa, baskı, paketleme). Yalnız siz görürsünüz. Kâr, kargo hariç adet başıdır.
        </p>
        <ul className="adm-profit">
          {products.map((p) => {
            const cost = num(costs[p.id] ?? '');
            const rows = priceRows(p.price, tiersFor({ discountTiers: p.tiers }, standard));
            const shown = rows.length ? rows : [{ from: 1, to: null, unit: p.price, percent: 0 }];
            return (
              <li key={p.id}>
                <div className="adm-profit-head">
                  <Link href={`/admin/products/${p.id}`}>{p.title}</Link>
                  {p.tiers && <small>özel indirim</small>}
                  <label>
                    <span>Maliyet ₺</span>
                    <input className="form-input" inputMode="decimal" value={costs[p.id] ?? ''} onChange={(e) => setCosts((c) => ({ ...c, [p.id]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 7) }))} />
                  </label>
                </div>
                <ul className="adm-profit-rows">
                  {shown.map((r) => (
                    <li key={r.from} className={cost > 0 && r.unit <= cost ? 'is-loss' : undefined}>
                      <span>{rows.length ? rangeLabel(r) : 'her adet'}</span>
                      <b>{fmt(r.unit)}₺</b>
                      {cost > 0 && <small>{r.unit > cost ? `kâr ${fmt(Math.round(r.unit - cost))}₺` : r.unit === cost ? 'kâr yok' : `zarar ${fmt(Math.round(cost - r.unit))}₺`}</small>}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn-primary" onClick={saveCosts} disabled={busy === 'costs'}>
          {busy === 'costs' ? 'Kaydediliyor…' : 'Maliyetleri kaydet'}
        </button>
      </div>
    </>
  );
}
