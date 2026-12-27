'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import {
  geriAction, gorsellerAction, hemenAction, iptalAction, kapakAction, metinAction, saatAction, siradanCikarAction, tekrarAction,
} from '@/lib/actions-paylasim';
import { cloudinaryThumb } from '@/lib/format';
import { trDayKey, trTime } from '@/lib/tr-time';
import { PLATFORMLAR, type Hedef, type Paylasim } from '@/lib/paylasim/types';
import { groupKey } from '@/lib/paylasim/sira';
import type { SocialPlatform } from '@/lib/social-types';
import { IconClose, IconSend } from '@/components/admin/icons';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { DURUM, KANAL, TUR, saat, type PanelProps } from './ortak';
import { baslik, kucuk } from './Takvim';
import { useGeriKapat } from '@/lib/geri';

export default function Duzenle({ data, item, busy, run, onKapat }: PanelProps & { item: Paylasim; onKapat: () => void }) {
  const [gun, setGun] = useState(trDayKey(item.at));
  const [zaman, setZaman] = useState(saat(item.at));
  const { confirm, dialog } = useConfirm();
  useGeriKapat(onKapat);
  const kapatRef = useRef<HTMLButtonElement>(null);
  const urun = data.urunler.find((u) => u.id === item.productId);
  const bekliyor = item.status === 'bekliyor';
  const gonderilmedi = bekliyor && !Object.keys(item.targets).length;
  const grup = groupKey(item.productId, item.color);
  const sabitKapak = data.ayar.covers[grup];
  // Tek renk paylaşımında yalnız o rengin fotoğrafları sunulur.
  const havuz = urun ? (item.color ? urun.groups.find((g) => g.name === item.color)?.images ?? urun.images : urun.images) : [];
  const saatDegisti = gun !== trDayKey(item.at) || zaman !== saat(item.at);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onKapat(); };
    kapatRef.current?.focus();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onKapat]);

  const gorseller = (ids: string[]) => void run(() => gorsellerAction(item.key, ids), 'Görseller kaydedildi');
  const sec = (id: string) => {
    if (item.kind === 'hikaye') return gorseller([id]);
    const var_ = item.imageIds.includes(id);
    if (var_ && item.imageIds.length === 1) return;
    gorseller(var_ ? item.imageIds.filter((x) => x !== id) : [...item.imageIds, id].slice(0, 10));
  };
  const saatKaydet = () => {
    const [h, m] = zaman.split(':').map(Number);
    void run(() => saatAction(item.key, trTime(gun, h, m)), 'Saat kaydedildi');
  };

  return (
    <div className="pl-perde" onClick={(e) => { if (e.target === e.currentTarget) onKapat(); }}>
      {dialog}
      <div className="pl-cekmece" role="dialog" aria-modal="true" aria-label={baslik(data, item)}>
        <header>
          <div>
            <strong>{baslik(data, item)}</strong>
            <span>{TUR[item.kind]}{item.color ? ` · ${item.color}` : ''} · {DURUM[item.status]}</span>
          </div>
          <button ref={kapatRef} type="button" className="pl-ikon" onClick={onKapat} aria-label="Kapat"><IconClose size={20} /></button>
        </header>

        <div className="pl-govde">
          {bekliyor && (
            <p className="pl-gider">
              <span>Gideceği yerler:</span>
              {PLATFORMLAR[item.kind].filter((p) => data.ayar.platforms[p]).map((p) => {
                const Icon = KANAL[p].Icon;
                return <b key={p}><Icon size={15} /> {KANAL[p].ad}</b>;
              })}
            </p>
          )}

          {item.kind === 'karusel' && bekliyor ? (
            <>
              <div className="pl-serit">
                {item.imageIds.map((id, i) => (
                  <button key={id} type="button" disabled={busy || i === 0} aria-label={i === 0 ? 'Kapak' : `${i + 1}. fotoğrafı kapak yap`}
                    onClick={() => gorseller([id, ...item.imageIds.filter((x) => x !== id)])}>
                    <img src={cloudinaryThumb(id)} alt="" />
                    <span>{i === 0 ? 'Kapak' : i + 1}</span>
                  </button>
                ))}
              </div>
              <p className="pl-not">Bir fotoğrafa dokunursanız kapak olur.</p>
              <label className="pl-onay">
                <input type="checkbox" disabled={busy} checked={sabitKapak === item.imageIds[0]}
                  onChange={(e) => void run(() => kapakAction(grup, e.target.checked ? item.imageIds[0] : ''), 'Kaydedildi')} />
                Hep bu fotoğraf kapak olsun (işaretlemezseniz her seferinde değişir)
              </label>
            </>
          ) : (
            <img className={`pl-buyuk${item.kind === 'hikaye' || item.kind === 'video' ? ' is-dikey' : ''}`} src={kucuk(data, item)} alt="" />
          )}

          {bekliyor && item.kind !== 'sablon' && item.kind !== 'video' && havuz.length > 1 && (
            <details>
              <summary>{item.kind === 'hikaye' ? 'Fotoğrafı değiştir' : `Fotoğrafları seç (${item.imageIds.length}, en fazla 10)`}</summary>
              <div className="pl-izgara">
                {havuz.map((id) => (
                  <button key={id} type="button" aria-pressed={item.imageIds.includes(id)} aria-label="Fotoğrafı seç" disabled={busy} onClick={() => sec(id)}>
                    <img src={cloudinaryThumb(id)} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </details>
          )}

          {gonderilmedi && (
            <fieldset className="pl-zaman">
              <legend>Yayın günü ve saati</legend>
              <input type="date" aria-label="Gün" value={gun} min={trDayKey(data.now)} onChange={(e) => setGun(e.target.value)} />
              <input type="time" aria-label="Saat" value={zaman} min="07:00" max="23:30" onChange={(e) => setZaman(e.target.value)} />
              <button type="button" className="btn btn-primary" disabled={busy || !saatDegisti || !gun || !zaman} onClick={saatKaydet}>Saati kaydet</button>
              <p className="pl-not">Seçtiğiniz saatten en geç 30 dakika sonra yayınlanır.</p>
            </fieldset>
          )}

          {bekliyor && item.kind !== 'hikaye' && (
            <label className="pl-metin">
              Açıklama
              <textarea key={data.captions[item.key]} defaultValue={data.captions[item.key]} rows={9}
                onBlur={(e) => { if (e.target.value !== data.captions[item.key]) void run(() => metinAction(item.key, e.target.value), 'Metin kaydedildi'); }} />
              {item.caption && (
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void run(() => metinAction(item.key, ''), 'Otomatik metne dönüldü')}>Otomatik metne dön</button>
              )}
            </label>
          )}

          {Object.keys(item.targets).length > 0 && (
            <ul className="pl-sonuc">
              {(Object.entries(item.targets) as [SocialPlatform, Hedef][]).map(([p, t]) => {
                const Icon = KANAL[p].Icon;
                return (
                  <li key={p} data-status={t.status}>
                    <Icon size={18} />
                    <span>{KANAL[p].ad}: {DURUM[t.status]}{t.error ? ` (${t.error})` : ''}</span>
                    {(t.status === 'hata' || t.status === 'belirsiz') && (
                      <button type="button" className="btn btn-secondary" disabled={busy} onClick={async () => {
                        if (await confirm({ title: 'Yeniden gönderilsin mi?', message: 'Platformda yayınlanmadığından emin olun.' })) void run(() => tekrarAction(item.key, p), 'Yeniden denendi');
                      }}>Yeniden dene</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {(bekliyor || (item.status === 'iptal' && item.at > data.now)) && (
          <footer>
            {bekliyor ? (
              <>
                {item.kind === 'video' && !Object.keys(item.targets).length ? (
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void run(() => siradanCikarAction(item.key), 'Havuza döndü')}>Sıradan çıkar</button>
                ) : (
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void run(() => iptalAction(item.key), 'Atlandı; yerine yenisi konmaz')}>Bu paylaşımı atla</button>
                )}
                <button type="button" className="btn btn-secondary adm-btn-icon-label" disabled={busy} onClick={async () => {
                  const message = data.ayar.mode === 'canli'
                    ? 'Açık tüm kanallarda yayınlanır.'
                    : 'Önizlemede olsanız da GERÇEKTEN yayınlanır; eski otomasyon aynı ürünü ayrıca paylaşabilir.';
                  if (await confirm({ title: 'Hemen paylaşılsın mı?', message })) void run(() => hemenAction(item.key), 'Gönderildi');
                }}><IconSend size={16} /> Hemen paylaş</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(() => geriAction(item.key), 'Sıraya geri alındı')}>Sıraya geri al</button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
