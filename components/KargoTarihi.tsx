'use client';

import { useEffect, useState } from 'react';
import { TruckIcon } from '@/components/icons';
import { nearOccasion, shipEstimate } from '@/lib/kargo-tarihi';

/** Bugünün tarihine göre kargo günü. Sayfa önbellekte eskimesin diye yalnız tarayıcıda yazılır. */
export default function KargoTarihi({ days = 3, className }: { days?: number; className?: string }) {
  const [info, setInfo] = useState<{ when: string; date: string; occasion: ReturnType<typeof nearOccasion> } | null>(null);
  useEffect(() => {
    const now = new Date();
    setInfo({ ...shipEstimate(now, days), occasion: nearOccasion(now) });
  }, [days]);
  if (!info) return null;
  return (
    <p className={`kargo-tarihi${className ? ` ${className}` : ''}`}>
      <TruckIcon size={20} />
      <span>
        {info.when} onaylarsanız <b>{info.date}</b> kargoda
        {info.occasion && <> · {info.occasion.name}’ne <b>{info.occasion.days} gün</b> kaldı</>}
      </span>
    </p>
  );
}
