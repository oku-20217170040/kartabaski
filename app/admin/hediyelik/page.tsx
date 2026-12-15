import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../hediyelik.css';
import HediyelikYonetimi from '@/components/admin/HediyelikYonetimi';
import { isTrial } from '@/lib/hediyelik-sunucu';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Hediyelik (deneme)', robots: { index: false, follow: false } };

/** Yalnız gizli bağlantıyı açan tarayıcıda vardır; yönetici girişi ayrıca (layout ve işlemler) istenir. */
export default async function AdminHediyelikPage() {
  if (!(await isTrial())) notFound();
  return <HediyelikYonetimi />;
}
