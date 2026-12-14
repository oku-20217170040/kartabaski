import type { Metadata } from 'next';
import SepetClient from './SepetClient';
import { getFreeOver } from '@/lib/kargo-ayar';

export const metadata: Metadata = {
  title: 'Sepetim',
  description: 'Seçtiğiniz kupaları sepete ekleyin, talebinizi oluşturun; siparişi WhatsApp üzerinden netleştirelim.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/sepet' },
};

// Eşik panelden değişir; derlemede okunamayan değer sayfaya gömülmesin.
export const dynamic = 'force-dynamic';

export default async function SepetPage() {
  return <SepetClient freeOver={await getFreeOver()} />;
}
