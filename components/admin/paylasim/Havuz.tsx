'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { havuzKaydetAction, havuzPlanAction, havuzSilAction, siraAction } from '@/lib/actions-paylasim';
import { videoPosterUrl, videoUrl } from '@/lib/social-video-utils';
import { IconPlus } from '@/components/admin/icons';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import type { HavuzVideo } from '@/lib/paylasim/havuz';
import { gunAdi, saat, type PanelProps } from './ortak';

function Kutu({ data, busy, run, v }: PanelProps & { v: HavuzVideo }) {
  const [oynat, setOynat] = useState(false);
  const { confirm, dialog } = useConfirm();
  const item = data.items.find((i) => i.key === `v|${v.id}` && i.status !== 'iptal');
  const urun = data.urunler.find((u) => u.id === v.productId);
  return (
    <article className="pl-video">
      {dialog}
      {oynat ? (
        <video src={videoUrl(v.video.publicId)} poster={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 400)} controls autoPlay playsInline />
      ) : (
        <button type="button" className="pl-video-kapak" aria-label="Videoyu oynat" onClick={() => setOynat(true)}>
          <img src={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 400)} alt="" loading="lazy" />
        </button>
      )}
      <strong>{v.hook || urun?.title}</strong>
      <span>{urun?.title ?? 'Ürün'}{urun && !urun.inStock ? ' · stokta yok' : ''}</span>
      {item && item.status !== 'bekliyor' ? (
        <span><b>Gönderilemedi.</b> Geçmiş sekmesinden bakın.</span>
      ) : item ? (
        <span><b>Sırada:</b> {gunAdi(item.at)} {saat(item.at)}</span>
      ) : (
        <button type="button" className="btn btn-primary" disabled={busy || !urun?.inStock} onClick={() => void run(() => siraAction(v.id), 'Sıraya eklendi')}>Sıraya ekle</button>
      )}
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={async () => {
        if (await confirm({ title: 'Video silinsin mi?', message: 'Havuzdan ve sıradan kalkar.' })) void run(() => havuzSilAction(v.id), 'Silindi');
      }}>Sil</button>
    </article>
  );
}

export default function Havuz(props: PanelProps) {
  const { data, busy, run } = props;
  const [durum, setDurum] = useState('');
  const [hata, setHata] = useState('');
  const dur = useRef<AbortController | null>(null);
  useEffect(() => () => dur.current?.abort(), []);
  const videolar = data.havuz.filter((v) => !v.yayinAt);

  const doldur = async () => {
    const kontrol = new AbortController();
    dur.current = kontrol;
    setHata(''); setDurum('Ürünler seçiliyor');
    const sorunlar: string[] = [];
    try {
      const isler = await havuzPlanAction();
      if (!isler.length) sorunlar.push('Videoya uygun stokta ürün yok.');
      const { videoUret } = await import('./video-uret');
      for (let i = 0; i < isler.length && !kontrol.signal.aborted; i += 1) {
        const bas = `${i + 1}/${isler.length} · ${isler[i].title}`;
        try {
          const { video, hook } = await videoUret(isler[i], kontrol.signal, (ne, y) => setDurum(`${bas}: ${ne} %${y}`));
          const { productId, sablonId, color } = isler[i];
          await run(() => havuzKaydetAction({ productId, sablonId, color, hook, video }), 'Video havuza eklendi');
        } catch (e) {
          if (kontrol.signal.aborted) break;
          sorunlar.push(`${isler[i].title}: ${e instanceof Error ? e.message : 'üretilemedi'}`);
        }
      }
    } catch (e) {
      sorunlar.push(e instanceof Error ? e.message : 'Havuz doldurulamadı.');
    }
    setHata(sorunlar.join(' · ')); setDurum('');
  };

  return (
    <div className="pl-havuz">
      <div className="pl-dugmeler">
        {durum ? (
          <button type="button" className="btn btn-secondary" onClick={() => dur.current?.abort()}>Durdur</button>
        ) : (
          <button type="button" className="btn btn-primary adm-btn-icon-label" disabled={busy} onClick={() => void doldur()}><IconPlus size={16} /> Havuzu doldur</button>
        )}
      </div>
      <p className="pl-not" role="status">{durum ? `${durum}. Bitene kadar bu sekmeyi açık tutun.` : 'Videolar bu cihazda üretilir. Beğendiğinizi sıraya ekleyin; video saatinde bütün kanallardan paylaşılır.'}</p>
      {hata && <p className="pl-hata" role="alert">{hata}</p>}
      {videolar.length ? (
        <div className="pl-videolar">{videolar.map((v) => <Kutu key={v.id} {...props} v={v} />)}</div>
      ) : <p className="pl-bos">Havuz boş.</p>}
    </div>
  );
}
