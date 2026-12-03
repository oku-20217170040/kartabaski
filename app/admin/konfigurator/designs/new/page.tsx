'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/components/admin/Toast';
import ConfiguratorItemForm, { ConfiguratorItemFormData } from '@/components/ConfiguratorItemForm';
import { createDesignAction } from '@/lib/actions';

export default function NewDesignPage() {
  const router = useRouter();
  const toast = useToast();
  const photo = useSearchParams().get('tur') === 'foto';

  const handleSubmit = async (data: ConfiguratorItemFormData) => {
    await createDesignAction({
      kind:          data.kind,
      code:          data.code,
      name:          data.name,
      imagePublicId: data.imagePublicId,
      category:      data.category,
      active:        data.active,
      order:         data.order,
    });
    toast.success('Tasarım eklendi.');
    router.push('/admin/konfigurator');
  };

  return (
    <div>
      <div className="admin-header">
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link href="/admin/konfigurator" className="adm-back-link">← Hazır tasarımlar</Link>
          </div>
          <h1 className="adm-page-title">{photo ? 'Hazır Fotoğraf Ekle' : 'Yeni Tasarım Ekle'}</h1>
        </div>
      </div>
      <ConfiguratorItemForm
        initial={{ kind: photo ? 'foto' : 'gorsel', category: photo ? 'Manzara & Doku' : undefined }}
        onSubmit={handleSubmit}
        submitLabel="Tasarımı Kaydet"
        backHref="/admin/konfigurator"
      />
    </div>
  );
}
