'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { uploadFiles } from '@/components/admin/upload';
import { deleteGiftAction, getGiftPageAction, saveGiftAction, setGiftsOpenAction, type GiftPage } from '@/lib/actions-hediyelik';
import HediyelikListesi, { type GiftRow } from '@/components/admin/HediyelikListesi';
import { cloudinaryThumb } from '@/lib/format';

const EMPTY = { id: undefined as string | undefined, title: '', description: '', price: '', cost: '', images: [] as string[], active: true, note: '', supplier: '', supplierUrl: '' };
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 6);

export default function HediyelikYonetimi() {
  const toast = useToast();
  const [data, setData] = useState<GiftPage | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => getGiftPageAction().then(setData).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { void load(); }, [load]);

  if (error) return <div className="adm-alert" role="alert">{error} <a href="/admin/login">Yönetici girişi yapın</a>, sonra bu sayfaya dönün.</div>;
  if (!data) return <p>Yükleniyor…</p>;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const save = () => run(async () => {
    const { error: problem } = await saveGiftAction(
      { title: form.title, description: form.description, price: Number(form.price), images: form.images, active: form.active, note: form.note, supplier: form.supplier, supplierUrl: form.supplierUrl },
      Number(form.cost),
      form.id,
    );
    if (problem) throw new Error(problem);
    setForm(EMPTY);
    setEditing(false);
    toast.success('Ürün kaydedildi.');
  });

  const addImages = (files: File[]) => run(async () => {
    const { ids, failures } = await uploadFiles(files);
    setForm((f) => ({ ...f, images: [...f.images, ...ids].slice(0, 8) }));
    if (failures.length) throw new Error(failures.map((x) => `${x.name}: ${x.message}`).join(', '));
  });

  const edit = (g: GiftRow) => {
    setForm({ id: g.id, title: g.title, description: g.description, price: String(g.price), cost: g.cost ? String(g.cost) : '', images: g.images, active: g.active, note: g.note, supplier: g.supplier, supplierUrl: g.supplierUrl });
    setEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = (g: GiftRow) => {
    if (window.confirm(`“${g.title}” silinsin mi? Geri alınamaz.`)) void run(() => deleteGiftAction(g.id));
  };

  const toggle = () => {
    if (window.confirm(data.open ? 'Hediyelik bölümü kapatılsın mı?' : 'Hediyelik bölümü müşterilere açılsın mı?')) {
      void run(() => setGiftsOpenAction(!data.open));
    }
  };

  return (
    <>
      <div className="admin-header"><h1>Hediyelik</h1></div>

      <div className="card adm-card-pad adm-indirim-card">
        <h2 className="adm-card-title">{data.open ? 'Bölüm müşterilere açık' : 'Bölüm kapalı'}</h2>
        <p className="adm-card-sub">
          {data.open
            ? 'Menüde “Hediyelik” görünür ve ürünler satın alınabilir.'
            : 'Müşteri göremez. Yalnız gizli bağlantıyı açan tarayıcı görür.'}
          {' '}<Link href="/hediyelik" target="_blank">Sayfaya bak</Link>
        </p>
        <button type="button" className={data.open ? 'btn btn-secondary' : 'btn btn-primary'} disabled={busy} onClick={toggle}>
          {data.open ? 'Bölümü kapat' : 'Müşterilere aç'}
        </button>
      </div>

      {!editing && (
        <button type="button" className="btn btn-primary adm-gift-new" onClick={() => { setForm(EMPTY); setEditing(true); }}>Yeni ürün ekle</button>
      )}

      {editing && (
      <div className="card adm-card-pad adm-indirim-card">
        <h2 className="adm-card-title">{form.id ? 'Ürünü düzenle' : 'Yeni ürün'}</h2>
        <label className="adm-gift-field">
          <span>Ürün adı</span>
          <input className="form-input" maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="adm-gift-field">
          <span>Açıklama (pil, ölçü gibi bilgileri yazın)</span>
          <textarea className="form-input" rows={4} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <label className="adm-gift-field">
          <span>Satış fiyatı (₺)</span>
          <input className="form-input" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: digits(e.target.value) })} />
        </label>
        <label className="adm-gift-field">
          <span>Alış maliyeti (₺, yalnız siz görürsünüz)</span>
          <input className="form-input" inputMode="numeric" value={form.cost} onChange={(e) => setForm({ ...form, cost: digits(e.target.value) })} />
        </label>
        <label className="adm-gift-field">
          <span>Alındığı yer (yalnız siz görürsünüz)</span>
          <input className="form-input" maxLength={100} value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
        </label>
        <label className="adm-gift-field">
          <span>Satıcıdaki ürün bağlantısı</span>
          <input className="form-input" type="url" inputMode="url" maxLength={300} placeholder="https://" value={form.supplierUrl} onChange={(e) => setForm({ ...form, supplierUrl: e.target.value })} />
        </label>
        <label className="adm-gift-field">
          <span>Tedarik notu (yalnız siz görürsünüz)</span>
          <textarea className="form-input" rows={4} maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
        <label className="adm-gift-field">
          <span>Fotoğraflar (en fazla 8)</span>
          <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void addImages(files); }} />
        </label>
        {form.images.length > 0 && (
          <ul className="adm-gift-images">
            {form.images.map((id) => (
              <li key={id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cloudinaryThumb(id)} alt="" />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...form, images: form.images.filter((x) => x !== id) })}>Kaldır</button>
              </li>
            ))}
          </ul>
        )}
        <label className="adm-gift-check">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          <span>Satışta</span>
        </label>
        <div className="adm-gift-actions">
          <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Bekleyin…' : 'Kaydet'}</button>
          <button type="button" className="btn btn-secondary" onClick={() => { setForm(EMPTY); setEditing(false); }} disabled={busy}>Vazgeç</button>
        </div>
      </div>
      )}

      <h2 className="adm-card-title">Ürünler ({data.gifts.length})</h2>
      <p className="adm-card-sub">Stok adetlerini <Link href="/admin/stok">Stok</Link> sayfasından (bu tarayıcıda deneme açıkken) değiştirebilirsiniz.</p>
      {data.gifts.some((g) => g.cost && g.adet) && <p>Planlanan alım tutarı: <b>{Math.round(data.gifts.reduce((n, g) => n + (g.cost ?? 0) * (g.adet ?? 0), 0)).toLocaleString('tr-TR')}₺</b> (deneme; muhasebeye yazılmaz)</p>}
      {data.gifts.length === 0 ? <p>Henüz ürün yok.</p> : <HediyelikListesi gifts={data.gifts} busy={busy} onEdit={edit} onDelete={remove} />}
    </>
  );
}
