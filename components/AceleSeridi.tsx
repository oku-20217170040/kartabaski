'use client';

import { useEffect, useState } from 'react';
import { cutoffLeft, nearOccasion, shipEstimate } from '@/lib/kargo-tarihi';

/** Sayfa başındaki şerit: gerçek kargo günü, onay saatine kalan süre ve yaklaşan hediye günü. */
export default function AceleSeridi() {
  const [now, setNow] = useState<Date | null>(null);

  // Saat sunucuda değil ziyaretçide okunur; sayfa önbellekten gelse de doğru kalır.
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return <p className="acele" aria-hidden="true" />;
  const { when, date } = shipEstimate(now, 3);
  const left = cutoffLeft(now);
  const occasion = nearOccasion(now);
  return (
    <p className="acele">
      {left && left <= 8 * 60 ? (
        <span><span className="acele-uzun">Bugünkü sıraya girmek için </span><b>{left >= 60 ? `${Math.floor(left / 60)} sa ` : ''}{left % 60} dk</b> kaldı: {date} kargoda</span>
      ) : (
        <span>{when} onaylarsanız <b>{date}</b> kargoda</span>
      )}
      {occasion && <span><b>{occasion.name}</b> için {occasion.days} gün kaldı</span>}
    </p>
  );
}
