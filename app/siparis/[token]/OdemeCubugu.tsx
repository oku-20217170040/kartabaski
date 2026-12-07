'use client';

import { useEffect, useState } from 'react';

/** Telefonda altta duran "Ödeme yapın" çubuğu; ödeme kartı ekrandayken gizlenir. */
export default function OdemeCubugu({ amount }: { amount: string }) {
  const [cardSeen, setCardSeen] = useState(false);

  useEffect(() => {
    const card = document.getElementById('odeme');
    if (!card) return;
    const io = new IntersectionObserver(([e]) => setCardSeen(e.isIntersecting), { rootMargin: '-80px 0px -80px 0px' });
    io.observe(card);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.body.classList.add('has-sticky-buy');
    return () => document.body.classList.remove('has-sticky-buy');
  }, []);

  if (cardSeen) return null;
  return (
    <div className="sticky-buy">
      <span className="price">{amount}</span>
      <a className="btn btn-pay" href="#odeme">Ödeme yapın</a>
    </div>
  );
}
