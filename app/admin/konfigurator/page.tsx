'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { deleteDesignAction } from '@/lib/actions';
import { ConfiguratorDesign } from '@/types';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { IconPalette } from '@/components/admin/icons';

export default function AdminHazirTasarimlarPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [designs, setDesigns] = useState<ConfiguratorDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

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
            {designs.length} tasarım · Aktif olanlar tasarım ekranında “Şablonlar → Hazır tasarımlar” altında görünür
          </p>
        </div>
        <Link href="/admin/konfigurator/designs/new" className="btn btn-primary">+ Tasarım Ekle</Link>
      </div>

      {loading ? (
        <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}><div className="spinner" /></div>
      ) : (
        <div>

          {/* ── TASARIMLAR ── */}
          <div>
            {designs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><IconPalette size={40} /></div>
                <div className="empty-state-title">Henüz tasarım yok</div>
                <Link href="/admin/konfigurator/designs/new" className="btn btn-primary adm-empty-cta">
                  + İlk Tasarımı Ekle
                </Link>
              </div>
            ) : (
              <div className="adm-list">
                {designs.map(design => (
                  <div key={design.id} className={`card adm-row ${design.active ? '' : 'is-inactive'}`}>
                    <div className="adm-cfg-thumb">
                      {design.imagePublicId ? (
                        <Image
                          src={`https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/w_88,h_88,c_fill,f_auto,q_auto/${design.imagePublicId}`}
                          alt={design.name}
                          fill
                          style={{ objectFit: 'cover' }}
                          sizes="44px"
                        />
                      ) : null}
                    </div>
                    <div className="adm-row-main">
                      <div className="adm-row-title">{design.name}</div>
                      <div className="adm-row-slug">
                        <span className="adm-code">{design.code}</span>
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
