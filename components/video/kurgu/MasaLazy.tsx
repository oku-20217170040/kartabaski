'use client';

import dynamic from 'next/dynamic';

/* Kurgu masası yalnız açılınca iner. */
export default dynamic(() => import('./Masa'), { ssr: false, loading: () => <div className="kur-wait" role="status">Kurgu masası açılıyor…</div> });
