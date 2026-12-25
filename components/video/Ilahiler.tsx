'use client';

import { useMemo, useState } from 'react';
import { ICheck, ICopy, ILink, IMusic, IUpload } from '@/components/tasarim/ikonlar';
import { ilahiAlt } from '@/lib/video/akis';
import { HAVALAR, Hava, ILAHILER, Ilahi, ilahiOf, ilahiPlan, ilahiPlanId, ilahiSearch, nakaratAt } from '@/lib/video/ilahiler';
import { Plan, RATIOS } from '@/lib/video/model';
import type { VideoTemplate } from '@/lib/video/sablonlar';
import { Engine, makeCut } from './motor';
import { videoFont } from './use-studyo';
import Kare from './Kare';

function Kopyala({ text, children }: { text: string; children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="std-chip" onClick={() => { navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false)); }}>{done ? <ICheck size={20} /> : <ICopy size={20} />} {done ? 'Kopyalandı' : children}</button>;
}

const nameOf = (s: Ilahi) => `${s.ad} ${s.kim.split(',')[0]}`;

interface Props { plan: Plan; engine: Engine; version: number; adding: boolean; onPick: (t: VideoTemplate) => void; onFile: (f: File) => void }

/** Müzik panelinin yönetici bölümü: çok dinlenen ilahiler ve her birinin sakin / ritimli taslağı. */
export default function Ilahiler({ plan, engine, version, adding, onPick, onFile }: Props) {
  const now = ilahiOf(plan);
  const [open, setOpen] = useState(now?.s.id ?? '');
  const { w, h } = RATIOS[plan.ratio];
  const song = ILAHILER.find((s) => s.id === open);
  const cards = useMemo(() => (song ? (Object.keys(HAVALAR) as Hava[]).sort((a) => (a === song.hava ? -1 : 1)).map((hava) => {
    const made = ilahiPlan(song, hava);
    const cut = makeCut({ ...made, ratio: plan.ratio, watermark: { on: false, place: 'alt' } }, null, videoFont(made.font));
    const slot = cut.slots[1];
    return { hava, cut, at: slot.from + (slot.to - slot.from) * 0.7, t: { id: ilahiPlanId(song.id, hava), label: song.ad, plan: made } };
  }) : []), [song, plan.ratio]);
  return (
    <div className="vid-field">
      <p className="std-note">Taslaklar şarkının hızına göre kuruldu. Sesi paylaşırken uygulamadan ekleyin ve yazan nakarat dakikasından başlatın.</p>
      <ul className="vid-tracks vid-ilahi">
        {ILAHILER.map((s) => (
          <li key={s.id}>
            <button type="button" aria-expanded={open === s.id} aria-pressed={now?.s.id === s.id} onClick={() => setOpen((o) => (o === s.id ? '' : s.id))}>
              <i style={{ background: s.bg[1], color: s.accent }}>{now?.s.id === s.id ? <ICheck size={20} /> : <IMusic size={20} />}</i>
              <span><b>{s.ad}</b><small>{ilahiAlt(s)}</small></span>
              <small>{HAVALAR[s.hava]}</small>
            </button>
            {open === s.id && (
              <div className="vid-ilahi-ac">
                <div className="vid-ilahi-iki">
                  {cards.map(({ hava, cut, at, t }) => (
                    <button key={hava} type="button" aria-pressed={plan.template === t.id} onClick={() => onPick(t)}>
                      <Kare engine={engine} cut={cut} at={at} width={220} height={Math.round((220 * h) / w)} version={version} />
                      <b>{HAVALAR[hava]}</b>
                      {hava === s.hava && <small>Şarkının kendi havası</small>}
                    </button>
                  ))}
                </div>
                <p className="std-note">Nakarat {s.tahmini ? 'tahminen ' : ''}{nakaratAt(s)} civarında, dakikada {s.bpm} vuruş.</p>
                <div className="vid-actions">
                  <a className="std-chip" href={ilahiSearch(s)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> TikTok’ta aç</a>
                  <label className={`std-chip vid-file${adding ? ' is-busy' : ''}`}><IUpload size={20} /> {adding ? 'Hazırlanıyor…' : 'Elimdeki kaydı ekle'}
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

/** Sessiz ilahi videosu indirilince: sesin uygulamada nasıl ekleneceği. */
export function SarkiNotu({ song }: { song: Ilahi }) {
  return (
    <div className="vid-soz">
      <b>Şimdi şarkıyı ekleyin: {song.ad}</b>
      <p>Bu video sessizdir. İndirin, Instagram ya da TikTok’ta açın ve müzik listesinden şarkıyı seçin.</p>
      <p><b>Nakarat {song.tahmini ? 'tahminen ' : ''}{nakaratAt(song)} civarında başlar.</b> Şarkıyı oraya kaydırın; uygulamadaki kayıt farklıysa birkaç saniye oynayabilir.</p>
      <div className="vid-actions">
        <Kopyala text={nameOf(song)}>Şarkı adını kopyala</Kopyala>
        <a className="std-chip" href={ilahiSearch(song)} target="_blank" rel="noopener noreferrer"><ILink size={20} /> TikTok’ta aç</a>
      </div>
      <small>Hızlı Paylaşım’dan giden videoya sonradan şarkı eklenemez. İşletme hesabında bazı şarkılar listede çıkmayabilir.</small>
    </div>
  );
}
