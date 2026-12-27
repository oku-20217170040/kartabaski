'use client';

import { useState } from 'react';
import { saveAyarAction, yenileAction } from '@/lib/actions-paylasim';
import { PLATFORMLAR, type PaylasimTur } from '@/lib/paylasim/types';
import type { SocialPlatform } from '@/lib/social-types';
import { IconClose, IconPlus, IconRefresh } from '@/components/admin/icons';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { CANLI_UYARISI, KANAL, type PanelProps } from './ortak';

const TURLER: { kind: PaylasimTur; alan: 'carouselTimes' | 'storyTimes' | 'templateTimes' | 'videoTimes'; ad: string; not: string }[] = [
  { kind: 'karusel', alan: 'carouselTimes', ad: 'Ürün karuseli', not: 'Stoktaki ürünler; bir gün tek renk, bir gün farklı renkler.' },
  { kind: 'hikaye', alan: 'storyTimes', ad: 'Hikâye', not: 'Düz beyaz olmayan fotoğraflar. TikTok’a taslak gider.' },
  { kind: 'video', alan: 'videoTimes', ad: 'Video', not: 'Videolar sekmesinden sıraya eklediğiniz videolar.' },
  { kind: 'sablon', alan: 'templateTimes', ad: 'Hazır şablon görseli', not: 'Tasarım şablonlarından kare görsel.' },
];

function Saatler({ data, busy, run, kind, alan, ad, not }: PanelProps & (typeof TURLER)[number]) {
  const [list, setList] = useState(data.ayar[alan]);
  const degisti = list.join() !== data.ayar[alan].join();
  const acik = data.ayar.kinds[kind];
  return (
    <section className="pl-kutu">
      <label className="pl-anahtar">
        <span>
          <strong>{ad}</strong>
          <small>{acik ? `Günde ${data.ayar[alan].length}` : 'Kapalı'} · {not}</small>
        </span>
        <input type="checkbox" role="switch" checked={acik} disabled={busy}
          onChange={(e) => void run(() => saveAyarAction({ kinds: { ...data.ayar.kinds, [kind]: e.target.checked } }), 'Kaydedildi')} />
      </label>
      {acik && (
        <p className="pl-gider">
          Gittiği yerler: {PLATFORMLAR[kind].filter((p) => data.ayar.platforms[p]).map((p) => KANAL[p].ad).join(', ') || 'açık kanal yok'}
        </p>
      )}
      {acik && (
        <div className="pl-saatler">
          {list.map((t, i) => (
            <span key={i}>
              <input type="time" min="07:00" max="23:30" aria-label={`${ad} saati ${i + 1}`} value={t}
                onChange={(e) => setList(list.map((x, j) => (j === i ? e.target.value : x)))} />
              {list.length > 1 && (
                <button type="button" className="pl-ikon" aria-label="Saati kaldır"
                  onClick={() => setList(list.filter((_, j) => j !== i))}><IconClose size={16} /></button>
              )}
            </span>
          ))}
          {list.length < 6 && (
            <button type="button" className="btn btn-secondary adm-btn-icon-label" onClick={() => setList([...list, '12:00'])}><IconPlus size={16} /> Saat ekle</button>
          )}
          {degisti && (
            <button type="button" className="btn btn-primary" disabled={busy || list.some((t) => !t || t < '07:00' || t > '23:30')}
              onClick={() => void run(() => saveAyarAction({ [alan]: list }), 'Saatler kaydedildi')}>Saatleri kaydet</button>
          )}
        </div>
      )}
    </section>
  );
}

export default function Ayarlar(props: PanelProps) {
  const { data, busy, run } = props;
  const { confirm, dialog } = useConfirm();
  const live = data.ayar.mode === 'canli';
  return (
    <div className="pl-ayarlar">
      {dialog}
      {TURLER.map((t) => <Saatler key={`${t.kind}-${data.ayar[t.alan].join()}`} {...props} {...t} />)}

      <section className="pl-kutu">
        <strong>Kanallar</strong>
        <div className="pl-kanal-sec">
          {(Object.keys(PLATFORMLAR.karusel.reduce((o, p) => ({ ...o, [p]: 1 }), {})) as SocialPlatform[]).map((p) => {
            const { ad, Icon } = KANAL[p];
            const on = data.ayar.platforms[p];
            return (
              <button key={p} type="button" aria-pressed={on} disabled={busy}
                onClick={() => void run(() => saveAyarAction({ platforms: { ...data.ayar.platforms, [p]: !on } }), 'Kaydedildi')}>
                <Icon size={22} />
                <span>{ad}</span>
                <small>{on ? 'Açık' : 'Kapalı'}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="pl-kutu">
        <strong>Yayın</strong>
        <p className="pl-not">{live ? 'Canlı: zamanı gelen paylaşımlar yayınlanır.' : 'Önizleme: sıra oluşur, kendiliğinden yayın olmaz.'}</p>
        <div className="pl-dugmeler">
          <button type="button" className={`btn ${live ? 'btn-secondary' : 'btn-primary'}`} disabled={busy} onClick={async () => {
            if (await confirm({
              title: live ? 'Önizlemeye dönülsün mü?' : 'Canlıya alınsın mı?',
              message: live ? 'Eski ürün otomasyonu yeniden çalışır.' : CANLI_UYARISI,
            })) void run(() => saveAyarAction({ mode: live ? 'onizleme' : 'canli' }), 'Kaydedildi');
          }}>{live ? 'Önizlemeye dön' : 'Canlıya al'}</button>
          {!live && !data.ayar.paused && (
            <button type="button" className="btn btn-secondary adm-btn-icon-label" disabled={busy} onClick={async () => {
              if (await confirm({ title: 'Sıra yeniden kurulsun mu?', message: 'Sıradaki metin, fotoğraf ve saat değişiklikleriniz silinir.' })) void run(() => yenileAction(), 'Sıra yeniden kuruldu');
            }}><IconRefresh size={16} /> Sırayı yeniden kur</button>
          )}
        </div>
      </section>
    </div>
  );
}
