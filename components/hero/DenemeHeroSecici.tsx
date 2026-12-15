'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, type ReactNode } from 'react';
import { TRIAL_MARK } from '@/lib/hediyelik-deneme';
import type { HeroKupa } from '@/lib/hero';

/* Parça inene kadar normal hero kalır; böylece alan boşalıp sayfa zıplamaz. */
const DenemeHero = dynamic(() => import('./DenemeHero'), { ssr: false, loading: () => null });

/**
 * Yalnız gizli bağlantıyı açan tarayıcıda açılış ekranını değiştirir; herkes için sayfa aynı ve önbellekli kalır.
 * Çerez yalnız görünüm içindir (yetki vermez): hediyelik verisini yine sunucu bu tarayıcıya verip vermeyeceğine kendi bakar.
 */
export default function DenemeHeroSecici({ kupalar, children }: { kupalar: HeroKupa[]; children: ReactNode }) {
  const [trial, setTrial] = useState(false);
  useEffect(() => { setTrial(document.cookie.includes(`${TRIAL_MARK}=1`)); }, []);
  if (trial && kupalar.length > 0) return <DenemeHero kupalar={kupalar} />;
  return <>{children}</>;
}
