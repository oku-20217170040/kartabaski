'use client';

import { useMemo, useState } from 'react';
import { ICheck, ICopy, ILink, IMusic, IUpload } from '@/components/tasarim/ikonlar';
import { SITE_URL } from '@/lib/site';
import { Plan, RATIOS } from '@/lib/video/model';
import type { VideoTemplate } from '@/lib/video/sablonlar';
import {
  TREND_KATEGORILER, TREND_STILLER, TrendKategori, TrendSarki, TrendStil,
  filterTrend, trendAlt, trendCaption, trendNakaratAt, trendOf, trendPlan, trendPlanId, trendSearchName, trendTikTokSearch,
} from '@/lib/video/trend-muzikler';
import { Engine, makeCut } from './motor';
import { videoFont } from './use-studyo';
import Kare from './Kare';

function Kopyala({ text, children }: { text: string; children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="std-chip"
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false));
      }}
    >
      {done ? <ICheck size={20} /> : <ICopy size={20} />} {done ? 'Kopyalandı' : children}
    </button>
  );
}

interface Props {
  plan: Plan;
  engine: Engine;
  version: number;
  adding: boolean;
  onPick: (t: VideoTemplate) => void;
  onFile: (f: File) => void;
}

/** Müzik panelinin yönetici bölümü: sosyal medyada en çok kullanılan trend şarkılar ve her birinin 2 yaratıcı kurgusu. */
export default function TrendMuzikler({ plan, engine, version, adding, onPick, onFile }: Props) {
  const now = trendOf(plan);
  const [kategori, setKategori] = useState<TrendKategori>('hepsi');
  const [open, setOpen] = useState(now?.s.id ?? '');
  const { w, h } = RATIOS[plan.ratio];
  const songs = useMemo(() => filterTrend(kategori), [kategori]);
  const song = songs.find((s) => s.id === open);

  const cards = useMemo(() => (song ? (Object.keys(TREND_STILLER) as TrendStil[]).sort((a) => (a === song.stil ? -1 : 1)).map((stil) => {
    const made = trendPlan(song, stil);
    const cut = makeCut({ ...made, ratio: plan.ratio, name: plan.name, watermark: { on: false, place: 'alt' } }, null, videoFont(made.font));
    const slot = cut.slots[1] ?? cut.slots[0];
    return { stil, cut, at: slot.from + (slot.to - slot.from) * 0.7, t: { id: trendPlanId(song.id, stil), label: song.ad, plan: made } };
  }) : []), [song, plan.ratio, plan.name]);

  return (
    <div className="vid-field">
      <p className="std-note">Taslaklar şarkının BPM hızına ve akımına göre kuruldu. İndirip Instagram Reels ya da TikTok’ta ilgili sesi seçin veya kendi kaydınızı ekleyin.</p>
      <div className="std-chips" role="group" aria-label="Trend müzik kategorisi">
        {(Object.entries(TREND_KATEGORILER) as [TrendKategori, string][]).map(([id, name]) => (
          <button key={id} type="button" className="std-chip" aria-pressed={kategori === id} onClick={() => setKategori(id)}>{name}</button>
        ))}
      </div>
      <ul className="vid-tracks vid-ilahi">
        {songs.map((s) => (
          <li key={s.id}>
            <button type="button" aria-expanded={open === s.id} aria-pressed={now?.s.id === s.id} onClick={() => setOpen((o) => (o === s.id ? '' : s.id))}>
              <i style={{ background: s.bg[1], color: s.accent }}>{now?.s.id === s.id ? <ICheck size={20} /> : <IMusic size={20} />}</i>
              <span><b>{s.ad}</b><small>{trendAlt(s)}</small></span>
              <small>{TREND_STILLER[s.stil]}</small>
            </button>
            {open === s.id && (
              <div className="vid-ilahi-ac">
                <div className="vid-ilahi-iki">
                  {cards.map(({ stil, cut, at, t }) => (
                    <button key={stil} type="button" aria-pressed={plan.template === t.id} onClick={() => onPick(t)}>
                      <Kare engine={engine} cut={cut} at={at} width={220} height={Math.round((220 * h) / w)} version={version} />
                      <b>{TREND_STILLER[stil]}</b>
                      {stil === s.stil && <small>Önerilen kurgu</small>}
                    </button>
                  ))}
                </div>
                <p className="std-note"><b>Kurgu ipucu:</b> {s.ipucu}</p>
                <p className="std-note">Önerilen giriş {trendNakaratAt(s)} civarında, dakikada {s.bpm} vuruş.</p>
                <div className="vid-actions">
                  <Kopyala text={trendSearchName(s)}>Şarkı adını kopyala</Kopyala>
                  <Kopyala text={trendCaption(s, SITE_URL)}>Paylaşım metnini kopyala</Kopyala>
                  <a className="std-chip" href={trendTikTokSearch(s)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> TikTok’ta aç</a>
                  <label className={`std-chip vid-file${adding ? ' is-busy' : ''}`}>
                    <IUpload size={20} /> {adding ? 'Hazırlanıyor…' : 'Elimdeki kaydı ekle'}
                    <input type="file" className="sr-only" accept="audio/*,video/*" disabled={adding} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
                  </label>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Sessiz trend müzik videosu indirilince: sesin Instagram / TikTok’ta nasıl ekleneceği. */
export function TrendSarkiNotu({ song }: { song: TrendSarki }) {
  return (
    <div className="vid-soz">
      <b>Şimdi trend müziği ekleyin: {song.ad} ({song.kim})</b>
      <p>Bu video telif kuralları gereği sessizdir. İndirin, Instagram Reels ya da TikTok’ta açın ve ses listesinden şarkıyı seçin.</p>
      <p><b>Önerilen giriş {trendNakaratAt(song)} civarında ({song.bpm} BPM).</b> {song.ipucu}</p>
      <div className="vid-actions">
        <Kopyala text={trendSearchName(song)}>Şarkı adını kopyala</Kopyala>
        <Kopyala text={trendCaption(song, SITE_URL)}>Paylaşım metnini kopyala</Kopyala>
        <a className="std-chip" href={trendTikTokSearch(song)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> TikTok’ta aç</a>
      </div>
      <small>Hızlı Paylaşım’dan giden videoya sonradan şarkı eklenemez. İşletme hesabında bazı popüler şarkılar listede görünmeyebilir.</small>
    </div>
  );
}
