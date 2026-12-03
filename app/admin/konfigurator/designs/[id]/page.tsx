'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/components/admin/Toast';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { updateDesignAction } from '@/lib/actions';
import { ConfiguratorDesign } from '@/types';
import ConfiguratorItemForm, { ConfiguratorItemFormData } from '@/components/ConfiguratorItemForm';

export default function EditDesignPage() {
  const router = useRouter();
  const toast = useToast();
  const params = useParams();
  const id = params.id as string;

  const [design,  setDesign]  = useState<ConfiguratorDesign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDoc(doc(db, 'configurator_designs', id)).then(snap => {
      if (snap.exists()) setDesign({ id: snap.id, ...snap.data() } as ConfiguratorDesign);
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (data: ConfiguratorItemFormData) => {
    await updateDesignAction(id, {
      kind:          data.kind,
      code:          data.code,
      name:          data.name,
      imagePublicId: data.imagePublicId,
      category:      data.category,
      active:        data.active,
      order:         data.order,
    });
    toast.success('Tasarım güncellendi.');
    router.push('/admin/konfigurator');
  };

  if (loading) return (
    <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}><div className="spinner" /></div>
  );

  if (!design) return (
    <div className="empty-state">
      <div className="empty-state-title">Tasarım bulunamadı</div>
      <Link href="/admin/konfigurator" className="btn btn-secondary" style={{ marginTop: 12 }}>← Geri</Link>
    </div>
  );

  return (
    <div>
      <div className="admin-header">
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link href="/admin/konfigurator" className="adm-back-link">← Hazır tasarımlar</Link>
          </div>
          <h1 className="adm-page-title">Tasarımı Düzenle — {design.name}</h1>
        </div>
      </div>
      <ConfiguratorItemForm
        initial={{ ...design, category: design.category }}
        onSubmit={handleSubmit}
        submitLabel="Değişiklikleri Kaydet"
        backHref="/admin/konfigurator"
      />
    </div>
  );
}
