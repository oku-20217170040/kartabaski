'use client';

import { useEffect, useState } from 'react';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { getHeroAction, saveHeroAction } from '@/lib/actions-hero';
import { HERO_VARIANTS, HeroId } from '@/lib/hero';

/** Seçeneğin küçük çizimi: ekran düzeni bir bakışta anlaşılsın. */
function Taslak({ id }: { id: HeroId }) {
  const cup = (x: number, y: number, s: number, key?: number) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0H20V16Q20 22 13 22H7Q0 22 0 16Z" />
      <path d="M0 4H-5Q-8 4 -8 8V12Q-8 16 -4 16H0" fill="none" stroke="currentColor" strokeWidth="3" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 96" fill="currentColor" aria-hidden="true">
      {id === 'raf' && <>{cup(12, 28, 1)}{cup(60, 12, 2.2)}{cup(136, 28, 1)}{[0, 1, 2, 3, 4, 5, 6].map((i) => cup(30 + i * 16, 74, 0.4 + i * 0.03, i))}</>}
      {id === 'boy' && <>{[0, 1, 2, 3, 4].map((i) => cup(12 + i * 28, 70 - 22 * (0.6 + i * 0.22), 0.6 + i * 0.22, i))}<path d="M6 71H154V74H6Z" /></>}
      {id === 'hepsi' && Array.from({ length: 12 }, (_, i) => cup(22 + (i % 4) * 36, 10 + Math.floor(i / 4) * 28, 0.8, i))}
      {id === 'latte' && <>{cup(72, 18, 2.8)}<path d="M10 28H48V34H10ZM10 42H40V46H10ZM10 56H34V66H10Z" /></>}
    </svg>
  );
}

export default function VitrinAdminPage() {
  const toast = useToast();
  const [live, setLive] = useState<HeroId | null>(null);
  const [shown, setShown] = useState<HeroId>('raf');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getHeroAction().then((id) => { setLive(id); setShown(id); }).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="adm-alert" role="alert">{error}</div>;
  if (!live) return <p>Yükleniyor…</p>;

  const publish = async () => {
    setBusy(true);
    try {
      await saveHeroAction(shown);
      setLive(shown);
      toast.success('Ana sayfa güncellendi.');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const name = HERO_VARIANTS.find((v) => v.id === shown)!.name;

  return (
    <>
      <div className="admin-header"><h1>Ana Sayfa Hero</h1></div>
      <p className="adm-card-sub">Ziyaretçinin siteyi açınca gördüğü ilk ekran. Birine dokunup önizleyin, beğenirseniz yayına alın.</p>

      <div className="adm-hero-secim" role="radiogroup" aria-label="Açılış ekranı">
        {HERO_VARIANTS.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={v.id === shown} onClick={() => setShown(v.id)}>
            <Taslak id={v.id} />
            <b>{v.name}</b>
            <small>{v.desc}</small>
            {v.id === live && <em>Yayında</em>}
          </button>
        ))}
      </div>

      <div className="card adm-card-pad adm-hero-onizleme">
        <div className="adm-hero-bar">
          <h2 className="adm-card-title">{name}</h2>
          <a className="btn btn-secondary" href={`/hero-onizleme/${shown}`} target="_blank" rel="noreferrer">Tam ekran aç</a>
          <button type="button" className="btn btn-primary" onClick={publish} disabled={busy || shown === live}>
            {shown === live ? 'Şu an yayında' : busy ? 'Kaydediliyor…' : 'Yayına al'}
          </button>
        </div>
        {/* Telefon genişliğinde canlı önizleme. */}
        <iframe key={shown} src={`/hero-onizleme/${shown}`} title={`${name} önizlemesi`} />
      </div>
    </>
  );
}
