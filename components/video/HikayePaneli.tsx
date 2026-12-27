'use client';

import { useMemo, useState } from 'react';
import { ICheck, ICopy, ILink, IMusic, ISearch } from '@/components/tasarim/ikonlar';
import { SITE_URL } from '@/lib/site';
import { DUYGULAR, Duygu, Hikaye, KIMLER, KIME_FOTO, Kime, SARKILAR, hikayeAra, hikayeCaption, hikayeOf, karisik, sarkiTrackOf, tiktokOf, wearHikaye, youtubeOf } from '@/lib/video/hikayeler';
import { ILAHILER } from '@/lib/video/ilahiler';
import { Plan, RATIOS } from '@/lib/video/model';
import { Engine, makeCut } from './motor';
import type { Change } from './paneller';
import { videoFont } from './use-studyo';
import Kare from './Kare';

const PAGE = 12;

function Kopyala({ text, children }: { text: string; children: React.ReactNode }) {
  const [done, setDone] = useState('');
  const ok = done === text;
  return <button type="button" className="std-chip" onClick={() => { navigator.clipboard.writeText(text).then(() => setDone(text), () => setDone('')); }}>{ok ? <ICheck size={20} /> : <ICopy size={20} />} {ok ? 'Kopyalandı' : children}</button>;
}

/** Hikâyeye uyan bilinen şarkı (yalnız yönetici). */
export function HikayeSarkisi({ h, hasTrack }: { h: Hikaye; hasTrack?: boolean }) {
  const s = SARKILAR[h.sarki];
  return (
    <div className="vid-hik-sarki">
      <p><IMusic size={20} /><span><b>{s.ad}</b><small>{s.kim}</small></span></p>
      <div className="vid-actions">
        <a className="std-chip" href={youtubeOf(s)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> YouTube</a>
        <a className="std-chip" href={tiktokOf(s)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> TikTok</a>
        <Kopyala text={`${s.ad} ${s.kim}`}>Şarkı adını kopyala</Kopyala>
      </div>
      <small>{hasTrack ? 'Şarkı yönetici stüdyosunda yüklüdür; videoya otomatik eklenir.' : 'Paylaşırken uygulamanın müzik listesinden ekleyin. Videoda şimdilik telifsiz fon müziği çalar.'}</small>
    </div>
  );
}

interface Props { plan: Plan; change: Change; engine: Engine; version: number; admin: boolean; onPlay: () => void }

/** Hikâyeler: önce "kime", sonra duygu; her kare müşterinin kendi kupasıyla hazır bir videodur. */
export default function HikayePaneli({ plan, change, engine, version, admin, onPlay }: Props) {
  const now = hikayeOf(plan);
  const [kime, setKime] = useState<Kime | null>(null);
  const [duygu, setDuygu] = useState<Duygu | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => { const found = hikayeAra(query, kime, duygu); return duygu ? found : karisik(found); }, [query, kime, duygu]);
  const { w, h } = RATIOS[plan.ratio];
  const width = 264; const height = Math.round((width * h) / w);
  const { ratio, name } = plan;
  const cards = useMemo(() => list.slice(0, shown).map((s) => {
    const p = { ...wearHikaye(plan, s), watermark: { on: false, place: 'alt' as const } };
    const cut = makeCut(p, null, videoFont(p.font));
    return { s, cut, at: cut.slots[0].from + (cut.slots[0].to - cut.slots[0].from) * 0.7 };
    // Kareler yalnız süzgece, ada ve boyuta bağlıdır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [list, shown, ratio, name]);
  const track = admin && now ? sarkiTrackOf(now.sarki) : undefined;
  const pickHikaye = (s: Hikaye) => {
    const t = admin ? sarkiTrackOf(s.sarki) : undefined;
    const ilahi = admin ? ILAHILER.find((x) => x.id === s.sarki) : undefined;
    change((p) => {
      const next = wearHikaye(p, s);
      return t ? { ...next, music: { ...next.music, id: t.id, start: ilahi?.nakarat ?? null } } : next;
    });
    onPlay();
  };

  return (
    <>
      {now && (
        <div className="vid-soz">
          <b>{now.ad}</b>
          <p>Kupaya yazılabilecek söz: “{now.kupada}”</p>
          {admin && <HikayeSarkisi h={now} hasTrack={Boolean(track)} />}
          <div className="vid-actions">
            {track && plan.music.id !== track.id && <button type="button" className="std-chip" onClick={() => { const ilahi = ILAHILER.find((x) => x.id === now.sarki); change((p) => ({ ...p, music: { ...p.music, id: track.id, start: ilahi?.nakarat ?? null } })); onPlay(); }}><IMusic size={20} /> Şarkıyı videoya koy</button>}
            {admin && <Kopyala text={hikayeCaption(now, SITE_URL)}>Paylaşım metni</Kopyala>}
          </div>
        </div>
      )}
      <b className="std-sub">Kime?</b>
      <div className="vid-basliklar is-kime" role="group" aria-label="Kime?">
        {(Object.entries(KIMLER) as [Kime, string][]).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={kime === id} style={{ backgroundImage: `url(/video-zemin/${KIME_FOTO[id].slice(2)}.webp)` }} onClick={() => { setKime((k) => (k === id ? null : id)); setShown(PAGE); }}><b>{label}</b></button>
        ))}
      </div>
      <div className="std-chips vid-duygu" role="group" aria-label="Duygu">
        {(Object.entries(DUYGULAR) as [Duygu, string][]).map(([id, label]) => (
          <button key={id} type="button" className="std-chip" aria-pressed={duygu === id} onClick={() => { setDuygu((d) => (d === id ? null : id)); setShown(PAGE); }}>{label}</button>
        ))}
      </div>
      <label className="vid-find"><ISearch size={20} />
        <input className="std-input" type="search" value={query} aria-label="Hikâye arayın" placeholder="Arayın: öğretmen, bayram, çay" onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} />
      </label>
      <p className="std-note" aria-live="polite">{list.length ? `${list.length} hikâye. Dokunun, kupanızla oynasın.` : 'Bu seçimle hikâye bulunamadı.'}</p>
      <div className="vid-akis is-hikaye">
        {cards.map(({ s, cut, at }) => (
          <button key={s.id} type="button" aria-pressed={now?.id === s.id} onClick={() => pickHikaye(s)}>
            <Kare engine={engine} cut={cut} at={at} width={width} height={height} version={version} />
            <b>{s.ad}</b><small>{DUYGULAR[s.duygu]}</small>
          </button>
        ))}
      </div>
      {list.length > shown && <button type="button" className="std-more" onClick={() => setShown((n) => n + PAGE)}>Daha fazla göster ({list.length - shown})</button>}
    </>
  );
}
