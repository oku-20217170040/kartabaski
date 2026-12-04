'use client';

import { useState, useRef, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { IconCamera, IconClose, IconPalette } from '@/components/admin/icons';
import { useToast, errorMessage } from '@/components/admin/Toast';
import type { DesignKind } from '@/types';

const CLOUDINARY_CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';

function cfImg(publicId: string, w = 600) {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/image/upload/f_auto,q_auto,w_${w},c_fill/${publicId}`;
}

export const DESIGN_CATEGORIES = [
  'Kahve & Çay',
  'Doğa & Botanik',
  'Kurumsal',
  'Sevgi & Aile',
  'Seyahat & Şehir',
  'Sanat & Soyut',
  'Ayet & Hadis',
  'Özlü Sözler',
  'Taraftar & Spor',
  'Manzara & Doku',
  'Diğer',
] as const;

export interface ConfiguratorItemFormData {
  kind: DesignKind;
  code: string;
  name: string;
  imagePublicId?: string;
  category?: string;
  active: boolean;
  order: number;
}

interface Props {
  initial?: Partial<ConfiguratorItemFormData>;
  onSubmit: (data: ConfiguratorItemFormData) => Promise<void>;
  submitLabel: string;
  backHref: string;
}

async function uploadToCloudinary(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Yükleme başarısız');
  }
  const data = await res.json();
  return data.public_id as string;
}

export default function ConfiguratorItemForm({ initial, onSubmit, submitLabel }: Props) {
  const toast = useToast();
  const [kind,          setKind]          = useState<DesignKind>(initial?.kind || 'gorsel');
  const [code,          setCode]          = useState(initial?.code          || '');
  const [name,          setName]          = useState(initial?.name          || '');
  const [imagePublicId, setImagePublicId] = useState(initial?.imagePublicId || '');
  const [category,      setCategory]      = useState(initial?.category      || '');
  const [usedCategories, setUsedCategories] = useState<string[]>([]);
  const [newCategory,   setNewCategory]   = useState(false);

  // Önceden eklenmiş özel kategoriler de listede çıksın.
  useEffect(() => {
    getDocs(collection(db, 'configurator_designs'))
      .then(snap => setUsedCategories(snap.docs.map(d => String(d.data().category ?? '').trim()).filter(Boolean)))
      .catch(() => {});
  }, []);
  const categoryOptions = Array.from(new Set<string>([...DESIGN_CATEGORIES, ...usedCategories, ...(category ? [category] : [])]));
  const [active,        setActive]        = useState(initial?.active        ?? true);
  const [order,         setOrder]         = useState(String(initial?.order  ?? 1));
  const [uploading,     setUploading]     = useState(false);
  const [saving,        setSaving]        = useState(false);
  const [error,         setError]         = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError('');
    try { setImagePublicId(await uploadToCloudinary(file)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Yükleme başarısız'); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const handleSubmit = async () => {
    if (!code.trim() || !name.trim()) { setError('Kod ve isim zorunludur.'); return; }
    if (kind !== 'sablon' && !imagePublicId) { setError(kind === 'foto' ? 'Bir fotoğraf yükleyin.' : 'Tasarım görselini yükleyin.'); return; }
    setSaving(true); setError('');
    try {
      await onSubmit({
        kind,
        code:          code.trim().toUpperCase(),
        name:          name.trim(),
        imagePublicId: imagePublicId || undefined,
        category:      category.trim().replace(/\s+/g, ' ') || undefined,
        active,
        order: Number(order) || 1,
      });
    } catch (e: unknown) {
      const msg = errorMessage(e);
      setError(msg);
      toast.error(msg);
      setSaving(false);
    }
  };

  return (
    <div className="adm-form-grid">

      {/* Sol kolon */}
      <div className="adm-form-col">

        {/* Temel bilgiler */}
        <div className="card adm-card-pad">
          <h2 className="adm-card-title">Tasarım Bilgileri</h2>

          <div className="form-group">
            <label className="form-label">Tür</label>
            {kind === 'sablon' ? (
              <p className="adm-page-sub">Şablon: tasarım ekranından kaydedildi. Yazı ve süsleri değiştirmek için tasarım ekranında yeniden kaydedin; burada ad, kategori, sıra ve görünürlük değişir.</p>
            ) : (
              <select className="form-select" value={kind} onChange={e => setKind(e.target.value as DesignKind)}>
                <option value="gorsel">Hazır tasarım görseli (kupanın yüzünü kaplar)</option>
                <option value="foto">Hazır fotoğraf (müşteri kendi fotoğrafı gibi kullanır)</option>
              </select>
            )}
          </div>

          <div className="adm-field-row adm-field-row-2">
            <div className="form-group">
              <label className="form-label">Kod *</label>
              <input className="form-input" value={code} onChange={e => setCode(e.target.value)}
                placeholder="T1" style={{ fontFamily: 'monospace', textTransform: 'uppercase' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Sıra</label>
              <input className="form-input" type="number" value={order} onChange={e => setOrder(e.target.value)} placeholder="1" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">İsim *</label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)}
              placeholder="Çiçekli Tasarım" />
          </div>

          <div className="form-group">
            <label className="form-label">Kategori</label>
            {newCategory ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="form-input" autoFocus value={category} maxLength={40}
                  onChange={e => setCategory(e.target.value)} placeholder="Örn. Öğretmenler Günü" />
                <button type="button" className="btn btn-secondary" onClick={() => { setNewCategory(false); setCategory(''); }}>Vazgeç</button>
              </div>
            ) : (
              <select className="form-select" value={category}
                onChange={e => { if (e.target.value === '__yeni__') { setNewCategory(true); setCategory(''); } else setCategory(e.target.value); }}>
                <option value="">— Kategori seç —</option>
                {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                <option value="__yeni__">+ Yeni kategori ekle…</option>
              </select>
            )}
          </div>

          {/* Ana fotoğraf */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{kind === 'foto' ? 'Fotoğraf' : kind === 'sablon' ? 'Zemin görseli (isteğe bağlı)' : 'Tasarım Görseli'}</label>
            <div className="adm-photo-box">
              {imagePublicId ? (
                <div style={{ position: 'relative', width: '100%', maxWidth: 220 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cfImg(imagePublicId, 400)} alt="Yüklenen fotoğraf" style={{ width: '100%', borderRadius: 8, display: 'block', objectFit: 'cover', aspectRatio: '1/1' }} />
                  <button type="button" onClick={() => setImagePublicId('')} className="adm-thumb-remove adm-thumb-remove-lg" aria-label="Görseli kaldır"><IconClose size={14} /></button>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                  <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'center' }}><IconCamera size={32} /></div>
                  <div>Fotoğraf yükle</div>
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading} style={{ minWidth: 140 }}>
                {uploading ? 'Yükleniyor...' : imagePublicId ? 'Fotoğrafı Değiştir' : 'Fotoğraf Seç'}
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Sağ kolon */}
      <div className="adm-form-col">
        <div className="card adm-card-pad">
          <h2 className="adm-card-title">Önizleme</h2>
          <div className="adm-preview">
            {imagePublicId
              ? <img src={cfImg(imagePublicId, 400)} alt="Önizleme" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> // eslint-disable-line @next/next/no-img-element
              : <span style={{ opacity: 0.3 }}><IconPalette size={48} /></span>
            }
          </div>
          <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 600 }}>{name || 'İsim girilmedi'}</div>
        </div>

        <div className="card adm-card-pad">
          <h2 className="adm-card-title">Durum</h2>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Görünürlük</label>
            <select className="form-select" value={String(active)} onChange={e => setActive(e.target.value === 'true')}>
              <option value="true">Aktif (tasarım ekranında görünür)</option>
              <option value="false">Pasif (Gizli)</option>
            </select>
          </div>
        </div>

        <div className="card adm-card-pad">
          {error && <div className="adm-alert" role="alert">{error}</div>}
          <button className="btn btn-primary btn-full btn-lg" onClick={handleSubmit} disabled={saving || uploading}>
            {saving ? 'Kaydediliyor...' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
