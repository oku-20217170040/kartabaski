'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { uploadFiles } from '@/components/admin/upload';
import { deleteGiftAction, getGiftPageAction, saveGiftAction, setGiftActiveAction, setGiftsOpenAction, type GiftPage } from '@/lib/actions-hediyelik';
import HediyelikListesi, { type GiftRow } from '@/components/admin/HediyelikListesi';
import HediyelikCekmece, { EMPTY_FORM, type GiftForm } from '@/components/admin/HediyelikCekmece';
import { filterGifts, sortGifts, summarize, tl, type GiftFilter } from '@/lib/hediyelik-panel';
import { useHatirla } from '@/lib/geri';

const FILTERS: { id: GiftFilter; label: string }[] = [
  { id: 'hepsi', label: 'Hepsi' }, { id: 'satista', label: 'Satışta' }, { id: 'degil', label: 'Satışta değil' }, { id: 'az', label: 'Az kalan' },
];

export default function HediyelikYonetimi() {
  const toast = useToast();
  const [data, setData] = useState<GiftPage | null>(null);
  const [form, setForm] = useState<GiftForm | null>(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useHatirla<GiftFilter>('hediye', 'hepsi');

  const load = useCallback(() => getGiftPageAction().then(setData).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { void load(); }, [load]);

  const gifts = useMemo(() => data?.gifts ?? [], [data]);
  const summary = useMemo(() => summarize(gifts), [gifts]);
  const shown = useMemo(() => sortGifts(filterGifts(gifts, query, filter)), [gifts, query, filter]);
  const count = (f: GiftFilter) => filterGifts(gifts, '', f).length;

  if (error) return <div className="adm-alert" role="alert">{error} <a href="/admin/login">Yönetici girişi yapın</a>, sonra bu sayfaya dönün.</div>;
  if (!data) return <p>Yükleniyor…</p>;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
      // Yenileme hatası kaydı geri almaz: sayfa kalır, uyarı çıkar.
      await getGiftPageAction().then(setData).catch(() => toast.error('Kaydedildi ama liste yenilenemedi. Sayfayı yenileyin.'));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const open = (f: GiftForm) => { setForm(f); setSaved(JSON.stringify(f)); };
  const dirty = form !== null && JSON.stringify(form) !== saved;

  const save = () => form && run(async () => {
    const { error: problem } = await saveGiftAction(
      { title: form.title, description: form.description, price: Number(form.price), images: form.images, active: form.active, note: form.note, supplier: form.supplier, supplierUrl: form.supplierUrl },
      Number(form.cost),
      form.id,
    );
    if (problem) throw new Error(problem);
    setForm(null);
    toast.success('Ürün kaydedildi.');
  });

  const addImages = (files: File[]) => run(async () => {
    const { ids, failures } = await uploadFiles(files);
    setForm((f) => (f ? { ...f, images: [...f.images, ...ids].slice(0, 8) } : f));
    if (failures.length) throw new Error(failures.map((x) => `${x.name}: ${x.message}`).join(', '));
  });

  const edit = (g: GiftRow) => open({ id: g.id, title: g.title, description: g.description, price: String(g.price), cost: g.cost ? String(g.cost) : '', images: g.images, active: g.active, note: g.note, supplier: g.supplier, supplierUrl: g.supplierUrl });

  const remove = () => {
    if (form?.id && window.confirm(`“${form.title}” silinsin mi? Geri alınamaz.`)) void run(async () => { await deleteGiftAction(form.id!); setForm(null); });
  };

  const toggleSale = (g: GiftRow) => run(async () => { await setGiftActiveAction(g.id, !g.active); });

  const toggleOpen = () => {
    if (window.confirm(data.open ? 'Hediyelik bölümü kapatılsın mı?' : 'Hediyelik bölümü müşterilere açılsın mı? Bütün müşteriler görür.')) {
      void run(() => setGiftsOpenAction(!data.open));
    }
  };

  return (
    <div className="hd-page">
      <div className="hd-top">
        <div>
          <h1>Hediyelik <span className="hd-chip">Deneme</span></h1>
          <p className="hd-sub">Kupaların yanında satılan hazır ürünler. Bu sayfayı yalnız gizli bağlantıyı açan tarayıcı görür.</p>
        </div>
        <button type="button" className="btn btn-primary hd-add" onClick={() => open(EMPTY_FORM)}>Ürün ekle</button>
      </div>

      <div className={data.open ? 'hd-state is-open' : 'hd-state'}>
        <div>
          <b>{data.open ? 'Müşterilere açık' : 'Müşterilere kapalı'}</b>
          <span>{data.open ? 'Menüde görünür, ürünler satın alınabilir.' : 'Müşteri göremez; yalnız gizli bağlantıyı açan tarayıcı görür.'} <Link href="/hediyelik" target="_blank">Sayfaya bak</Link></span>
        </div>
        <button type="button" role="switch" aria-checked={data.open} className={data.open ? 'hd-switch is-on' : 'hd-switch'} disabled={busy} onClick={toggleOpen} aria-label="Bölümü müşterilere aç ya da kapat">
          <span aria-hidden="true" /><em>{data.open ? 'Açık' : 'Kapalı'}</em>
        </button>
      </div>

      <dl className="hd-stats">
        <div><dt>Ürün</dt><dd>{summary.total}</dd></div>
        <div><dt>Satışta</dt><dd>{summary.onSale}</dd></div>
        <div><dt>Planlanan alım</dt><dd>{tl(summary.plannedBuy)}</dd></div>
        <div><dt>Ort. kâr payı</dt><dd>{summary.avgMargin !== null ? `%${summary.avgMargin}` : '—'}</dd></div>
      </dl>
      <p className="hd-note">Planlanan alım denemedir; muhasebeye yazılmaz. Stok adedini <Link href="/admin/stok">Stok</Link> sayfasından değiştirirsiniz.</p>

      <div className="hd-tools">
        <input className="form-input hd-search" type="search" placeholder="Ürün ya da satıcı ara" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Ürün ara" />
        <div className="hd-seg" role="tablist" aria-label="Süzgeç">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'is-on' : undefined} onClick={() => setFilter(f.id)}>
              {f.label} <small>{count(f.id)}</small>
            </button>
          ))}
        </div>
      </div>

      {gifts.length === 0 ? (
        <div className="hd-empty"><b>Henüz ürün yok</b><p>İlk hediyelik ürününüzü ekleyin.</p><button type="button" className="btn btn-primary" onClick={() => open(EMPTY_FORM)}>Ürün ekle</button></div>
      ) : shown.length === 0 ? (
        <div className="hd-empty"><b>Eşleşen ürün yok</b><p>Aramayı ya da süzgeci değiştirin.</p></div>
      ) : (
        <HediyelikListesi gifts={shown} busy={busy} onEdit={edit} onToggle={toggleSale} />
      )}

      {form && (
        <HediyelikCekmece
          form={form}
          setForm={setForm as (f: GiftForm) => void}
          busy={busy}
          dirty={dirty}
          onSave={save}
          onClose={() => setForm(null)}
          onDelete={form.id ? remove : undefined}
          onImages={addImages}
        />
      )}
    </div>
  );
}
