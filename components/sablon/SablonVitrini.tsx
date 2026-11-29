'use client';

import { useEffect, useState } from 'react';
import type { ShowcaseCup } from '@/lib/vitrin-kupalar';
import { DEFAULT_CUP, ShowcaseItem } from '@/lib/vitrin-sablon';
import SablonKarti from './SablonKarti';

const KEY = 'kartabaski-vitrin-kupa';

export interface VitrinSection { id: string; title?: string; text?: string; items: ShowcaseItem[] }

/** Kupa seçici ve şablon ızgaraları. Seçilen kupa sayfalar arasında hatırlanır. */
export default function SablonVitrini({ cups, sections }: { cups: ShowcaseCup[]; sections: VitrinSection[] }) {
  const fallback = cups.some((c) => c.slug === DEFAULT_CUP) || !cups.length ? DEFAULT_CUP : cups[0].slug;
  const [cup, setCup] = useState(fallback);

  useEffect(() => {
    let saved = new URLSearchParams(window.location.search).get('kupa');
    try { saved = saved || window.localStorage.getItem(KEY); } catch { /* depolama kapalı */ }
    if (saved && cups.some((c) => c.slug === saved)) setCup(saved);
  }, [cups]);

  const choose = (slug: string) => {
    setCup(slug);
    try { window.localStorage.setItem(KEY, slug); } catch { /* depolama kapalı */ }
  };

  const chosen = cups.find((c) => c.slug === cup);

  return (
    <>
      {cups.length > 1 && (
        <div className="kupa-secici">
          <p id="vitrin-kupa">Kupanız: <b>{chosen?.title}</b></p>
          <div role="radiogroup" aria-labelledby="vitrin-kupa">
            {cups.map((c) => (
              <button key={c.slug} type="button" role="radio" aria-checked={c.slug === cup} aria-label={c.title} title={c.title} onClick={() => choose(c.slug)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt="" width={64} height={64} loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}
      {sections.map((s, n) => (
        <section key={s.id} className="sablon-bolum" aria-label={s.title}>
          {s.title && <h2 className="h3">{s.title}</h2>}
          {s.text && <p className="muted">{s.text}</p>}
          <div className="sablon-izgara">
            {s.items.map((item, j) => <SablonKarti key={item.id} item={item} cup={cup} priority={n === 0 && j < 4} />)}
          </div>
        </section>
      ))}
    </>
  );
}
