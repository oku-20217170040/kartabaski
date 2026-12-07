'use client';

import { useEffect, useState } from 'react';

/** Bu sayının altındaki haftalık ilgi gösterilmez: az sayı hevesi kırar. */
const MIN_WEEK = 10;

/** Ürün sayfasında gerçek ilgi bilgisi (`/api/izleyici`). Uydurma sayı gösterilmez. */
export default function Ilgi({ slug }: { slug: string }) {
  const [data, setData] = useState<{ now: number; week: number } | null>(null);

  useEffect(() => {
    let alive = true;
    // Sekme başına rastgele numara: aynı kişi yenileyince iki kişi sayılmasın.
    let id = '';
    try { id = window.sessionStorage.getItem('kartabaski-izleyici') ?? ''; } catch { /* depolama kapalı */ }
    if (!id) {
      id = Math.random().toString(36).slice(2).padEnd(10, '0');
      try { window.sessionStorage.setItem('kartabaski-izleyici', id); } catch { /* depolama kapalı */ }
    }
    const ask = () => {
      if (document.hidden) return;
      fetch('/api/izleyici', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, id }) })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (alive && d) setData(d); })
        .catch(() => {});
    };
    ask();
    const timer = setInterval(ask, 25000);
    return () => { alive = false; clearInterval(timer); };
  }, [slug]);

  if (!data || (data.now < 1 && data.week < MIN_WEEK)) return null;
  return (
    <ul className="ilgi">
      {data.now > 0 && <li>Şu anda {data.now} kişi daha bu kupayı inceliyor</li>}
      {data.week >= MIN_WEEK && <li>Son 7 günde {data.week.toLocaleString('tr-TR')} kez incelendi</li>}
    </ul>
  );
}
