import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import '../../admin/admin.css';
import '../../admin/mobile.css';
import HediyelikYonetimi from '@/components/admin/HediyelikYonetimi';
import { ToastProvider } from '@/components/admin/Toast';
import { isTrial } from '@/lib/hediyelik-sunucu';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Deneme: hediyelik ürünler', robots: { index: false, follow: false } };

export default async function DenemePanelPage() {
  if (!(await isTrial())) notFound();
  return (
    <ToastProvider>
      <div className="admin-layout">
        <main style={{ width: '100%', padding: 16 }}>
          <p><Link href="/deneme">← Deneme alanı</Link></p>
          <HediyelikYonetimi />
        </main>
      </div>
    </ToastProvider>
  );
}
