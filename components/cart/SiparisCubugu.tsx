'use client';

import { useEffect, useState } from 'react';

/** Telefonda toplam ve "Siparişi tamamla" hep elinizin altında; form görünürken saklanır. */
export default function SiparisCubugu({ total, saved }: { total: string; saved: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const form = document.getElementById('siparis-formu');
    if (!form || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver(([e]) => setHidden(e.isIntersecting), { rootMargin: '0px 0px -120px 0px' });
    watch.observe(form);
    return () => watch.disconnect();
  }, []);
  if (hidden) return null;
  const go = () => {
    document.getElementById('siparis-formu')?.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('c-name')?.focus({ preventScroll: true });
  };
  return (
    <div className="cart-bar">
      <div>
        <b>{total}</b>
        {saved && <small>{saved}</small>}
      </div>
      <button type="button" className="btn btn-primary" onClick={go}>Siparişi tamamla</button>
    </div>
  );
}
