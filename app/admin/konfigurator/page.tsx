'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { deleteDesignAction } from '@/lib/actions';
import { ConfiguratorDesign, DesignKind } from '@/types';
import { VITRIN_PRODUCT_SLUG } from '@/lib/vitrin';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { IconPalette } from '@/components/admin/icons';
import { useHatirla } from '@/lib/geri';

export default function AdminHazirTasarimlarPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [designs, setDesigns] = useState<ConfiguratorDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useHatirla<DesignKind | ''>('konfig', '');
  const kindOf = (d: ConfiguratorDesign): DesignKind => d.kind ?? 'gorsel';
  const shown = filter ? designs.filter((d) => kindOf(d) === filter) : designs;

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'configurator_designs'), orderBy('order')));
      setDesigns(snap.docs.map(d => ({ id: d.id, ...d.data() } as ConfiguratorDesign)));
    } catch {
      toast.error('Hazır tasarımlar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: 'Tasarım silinsin mi?',
      message: <><strong>{name}</strong> ve görseli kalıcı olarak silinecek. Bu işlem geri alınamaz.</>,
      confirmLabel: 'Sil',
      danger: true,
    });
    if (!ok) return;
    setDeleting(id);
    try {
      await deleteDesignAction(id);
      toast.success(`"${name}" silindi.`);
      await load();
    } catch (e) {
      toast.error(errorMessage(e, 'Silme işlemi başarısız.'));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1 className="adm-page-title">Hazır Tasarımlar</h1>
          <p className="adm-page-sub">
            {designs.length} kayıt · Aktif olanlar tasarım ekranında “Şablonlar → Hazır tasarımlar” altında görünür
          </p>
        </div>
        <div className="adm-cfg-actions">
          <Link href="/admin/konfigurator/designs/new" className="btn btn-primary">+ Görsel</Link>
          <Link href="/admin/konfigurator/designs/new?tur=foto" className="btn btn-secondary">+ Fotoğraf</Link>
          <a href={`/tasarla/${VITRIN_PRODUCT_SLUG}`} target="_blank" rel="noopener" className="btn btn-secondary">+ Şablon tasarla</a>
        </div>
      </div>
      <p className="adm-page-sub adm-cfg-help">
        Şablon eklemek için “Şablon tasarla”ya basın: tasarım ekranında yazı, süs ve fotoğraf yerlerini yerleştirin, üst çubuktaki
        şablon simgesiyle kaydedin. Müşterinin fotoğrafları kaydettiğiniz fotoğraf yerlerine oturur.
      </p>
      <div className="adm-cfg-filter" role="group" aria-label="Türe göre süz">
        {([['', 'Hepsi'], ['sablon', 'Şablonlar'], ['gorsel', 'Görseller'], ['foto', 'Fotoğraflar']] as [DesignKind | '', string][]).map(([k, label]) => (
          <button key={k || 'hepsi'} type="button" className="btn btn-secondary btn-sm" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {label} ({k ? designs.filter((d) => kindOf(d) === k).length : designs.length})
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}><div className="spinner" /></div>
      ) : (
        <div>

          {/* ── TASARIMLAR ── */}
          <div>
            {shown.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><IconPalette size={40} /></div>
                <div className="empty-state-title">Henüz tasarım yok</div>
                <Link href="/admin/konfigurator/designs/new" className="btn btn-primary adm-empty-cta">
                  + İlk Tasarımı Ekle
                </Link>
              </div>
            ) : (
              <div className="adm-list">
                {shown.map(design => (
                  <div key={design.id} className={`card adm-row adm-cfg-row ${design.active ? '' : 'is-inactive'}`}>
                    <div className="adm-cfg-thumb">
                      {design.imagePublicId ? (
                        <Image
                          src={`https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/w_88,h_88,c_fill,f_auto,q_auto/${design.imagePublicId}`}
                          alt={design.name}
                          fill
                          style={{ objectFit: 'cover' }}
                          sizes="44px"
                        />
                      ) : <span className="adm-cfg-kind-ico"><IconPalette size={22} /></span>}
                    </div>
                    <div className="adm-row-main">
                      <div className="adm-row-title">{design.name}</div>
                      <div className="adm-row-slug">
                        <span className="adm-code">{design.code}</span>
                        <span className="badge badge-muted">{{ sablon: 'Şablon', gorsel: 'Görsel', foto: 'Fotoğraf' }[kindOf(design)]}</span>
                        <span>Sıra: {design.order}</span>
                      </div>
                    </div>
                    <div className="adm-row-buttons">
                      <span className={`badge ${design.active ? 'badge-green' : 'badge-muted'}`}>
                        {design.active ? 'Aktif' : 'Pasif'}
                      </span>
                      <Link href={`/admin/konfigurator/designs/${design.id}`} className="btn btn-secondary btn-sm">Düzenle</Link>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={deleting === design.id}
                        onClick={() => handleDelete(design.id, design.name)}
                      >{deleting === design.id ? '...' : 'Sil'}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
      {dialog}
    </div>
  );
}
