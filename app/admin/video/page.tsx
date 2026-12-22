'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import VideoStudyosu from '@/components/video/VideoLazy';
import { waVideoLink } from '@/components/video/wa';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { errorMessage, useToast } from '@/components/admin/Toast';
import { IconCamera, IconCheck, IconLink, IconMegaphone, IconSparkles, IconTrash, IconUpload, IconVideo, IconWhatsApp } from '@/components/admin/icons';
import { VideoPageData, deleteVideoAction, getVideoPageAction, listVideosAction } from '@/lib/actions-video';
import { newId } from '@/lib/cart-files';
import { MAX_LINE_PHOTOS } from '@/lib/siparis-types';
import { cloudinaryThumb } from '@/lib/format';
import type { ReadyTemplate } from '@/lib/hazir-tasarim-turleri';
import { readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import { MUG_MODELS, printSize, swatchColor } from '@/lib/mug3d';
import { formatDuration, videoPosterUrl } from '@/lib/social-video-utils';
import { INKS } from '@/lib/tasarim/palet';
import { Side, addPhotos, applyReady, emptySide, insertPhotoLayer, isEmptySide } from '@/lib/tasarim/belge';
import { photoLayer, textLayer } from '@/lib/tasarim/model';
import { useSide } from '@/lib/tasarim/use-yuz';
import { savedVideoUrl, videoPageUrl } from '@/lib/video/kayitli';
import './video-sayfasi.css';

export default function VideoAdminPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [data, setData] = useState<VideoPageData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { getVideoPageAction().then(setData, (e) => setError(errorMessage(e))); }, []);
  const refresh = useCallback(() => { listVideosAction().then((videos) => setData((d) => d && { ...d, videos }), (e) => toast.error(errorMessage(e))); }, [toast]);

  const remove = async (token: string, title: string) => {
    if (!(await confirm({ title: 'Video silinsin mi?', message: `"${title}" ve müşteriye gönderilen bağlantısı kalıcı olarak silinir. Geri alınamaz.`, confirmLabel: 'Kalıcı olarak sil', danger: true }))) return;
    try {
      await deleteVideoAction(token);
      setData((d) => d && { ...d, videos: d.videos.filter((v) => v.token !== token) });
      toast.success('Video silindi.');
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const copy = (token: string) => navigator.clipboard.writeText(videoPageUrl(token)).then(() => toast.success('Bağlantı kopyalandı.'), () => toast.error('Kopyalanamadı.'));

  return (
    <>
      <div className="admin-header"><h1>Video Stüdyosu</h1></div>
      <p className="adm-card-sub">Kupayı ve tasarımı seçin, Oto video’ya basın. Siparişteki tasarımın videosu için siparişin içindeki “Video yap” düğmesini kullanın.</p>
      {error && <div className="adm-alert" role="alert">{error}</div>}
      {!data && !error && <p>Yükleniyor…</p>}
      {data && <YeniVideo data={data} onSaved={refresh} />}
      {data && (
        <section className="card adm-card-pad" aria-labelledby="kayitli-videolar">
          <h2 id="kayitli-videolar" className="adm-card-title">Kayıtlı videolar</h2>
          {!data.videos.length && <p className="adm-card-sub">Henüz yok. Stüdyoda “Bitir” dedikten sonra kaydettiğiniz videolar burada durur.</p>}
          <ul className="vs-list">
            {data.videos.map((v) => (
              <li key={v.token}>
                <a href={savedVideoUrl(v)} target="_blank" rel="noopener noreferrer" className="vs-poster" aria-label={`${v.title} videosunu izle`}>
                  <img src={videoPosterUrl(v.video.publicId, 0)} alt="" loading="lazy" />
                </a>
                <div>
                  <b>{v.title || 'Video'}</b>
                  <small>{formatDuration(v.video.duration)} · {new Date(v.createdAt).toLocaleDateString('tr-TR')}</small>
                  {v.order && <small>Müşterinin tasarımı: paylaşmadan önce izin alın.</small>}
                  <div className="vs-actions">
                    <a className="btn btn-secondary btn-sm" href={waVideoLink(v.token)} target="_blank" rel="noopener noreferrer"><IconWhatsApp size={18} /> Gönder</a>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copy(v.token)}><IconLink size={18} /> Bağlantı</button>
                    <Link className="btn btn-secondary btn-sm" href={`/admin/sosyal-medya/paylas?video=${v.token}`}><IconMegaphone size={18} /> Paylaş</Link>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void remove(v.token, v.title)} aria-label={`${v.title} videosunu sil`}><IconTrash size={18} /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog}
    </>
  );
}

function YeniVideo({ data, onSaved }: { data: VideoPageData; onSaved: () => void }) {
  const [slug, setSlug] = useState((data.mugs.find((m) => m.model === 'latte') ?? data.mugs[0])?.slug ?? '');
  const mug = data.mugs.find((m) => m.slug === slug) ?? data.mugs[0];
  const [color, setColor] = useState('');
  const [side, setSide] = useState<Side>(emptySide);
  const [picked, setPicked] = useState('');
  const [open, setOpen] = useState<'oto' | 'elle' | null>(null);
  const model = MUG_MODELS[mug?.model ?? 'luks'];
  const sheet = useMemo(() => printSize(model, 900), [model]);
  const { content, loading } = useSide(side, sheet, model);
  if (!mug) return <p>Satışta kupa bulunamadı.</p>;

  const shown = mug.colors.includes(color) ? color : mug.colors[0];
  const pick = async (d: ReadyTemplate) => {
    setPicked(d.id);
    const ready = { id: d.id, name: d.name, image: d.image };
    if (d.kind === 'sablon') setSide({ layers: readyAsTemplate(d).make({} as never) as Side['layers'], photos: [], ready: d.image ? ready : undefined });
    else setSide(applyReady(emptySide(), ready));
  };
  const upload = (files: FileList | null) => {
    const photos = Array.from(files ?? []).slice(0, MAX_LINE_PHOTOS).map((blob) => ({ uid: newId(), blob, url: URL.createObjectURL(blob) }));
    if (!photos.length) return;
    setPicked('foto');
    setSide(photos.length === 1 ? { photos, layers: insertPhotoLayer([], photoLayer(0)) } : addPhotos(emptySide(), photos, sheet));
  };
  const text = side.layers.find((l) => l.kind === 'text' && l.id === 'vs-yazi');
  const write = (value: string) => setSide((s) => {
    const rest = s.layers.filter((l) => l.id !== 'vs-yazi');
    const only = !rest.length;
    return { ...s, layers: value ? [...rest, textLayer({ id: 'vs-yazi', text: value, font: 'pacifico', color: INKS.find((i) => i.ad === 'Mavi')!.hex, s: only ? 0.34 : 0.2, y: only ? 0.5 : 0.86 })] : rest };
  });
  const empty = isEmptySide(side);

  return (
    <section className="card adm-card-pad vs-new" aria-labelledby="yeni-video">
      <h2 id="yeni-video" className="adm-card-title">Yeni video</h2>
      <h3>Kupa</h3>
      <div className="vs-mugs" role="group" aria-label="Kupa">
        {data.mugs.map((m) => (
          <button key={m.slug} type="button" aria-pressed={m.slug === mug.slug} onClick={() => setSlug(m.slug)}>
            {m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <IconCamera size={28} />}
            <span>{m.title}</span>
          </button>
        ))}
      </div>
      {mug.colors.length > 1 && (
        <div className="vs-colors" role="group" aria-label="Renk">
          {mug.colors.map((c) => <button key={c} type="button" aria-label={c} title={c} aria-pressed={c === shown} onClick={() => setColor(c)}><i style={{ background: swatchColor(model, c) }} /></button>)}
        </div>
      )}

      <h3>Tasarım</h3>
      <div className="vs-designs" role="group" aria-label="Tasarım">
        <label className={picked === 'foto' ? 'is-on' : undefined}>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
          {picked === 'foto' && side.photos[0] ? <img src={side.photos[0].url} alt="" /> : <IconUpload size={26} />}
          <span>Fotoğraf yükle</span>
        </label>
        {data.designs.map((d) => (
          <button key={d.id} type="button" aria-pressed={picked === d.id} onClick={() => void pick(d)}>
            {d.image ? <img src={cloudinaryThumb(d.image)} alt="" loading="lazy" /> : <IconSparkles size={26} />}
            <span>{d.name}</span>
          </button>
        ))}
      </div>
      <label className="form-group"><span className="form-label">Kupadaki yazı (isteğe bağlı)</span>
        <input className="form-input" maxLength={60} value={text?.kind === 'text' ? text.text : ''} placeholder="Ör. Zeynep" onChange={(e) => write(e.target.value)} />
      </label>
      <p className="adm-card-sub">Daha ayrıntılı tasarım için <Link href={`/tasarla/${mug.slug}`} target="_blank">tasarım ekranını açın</Link>; oradaki Video düğmesi size bu stüdyoyu açar.</p>

      <div className="vs-go">
        <button type="button" className="btn btn-primary" disabled={empty || loading} onClick={() => setOpen('oto')}><IconSparkles size={20} /> Oto video</button>
        <button type="button" className="btn btn-secondary" disabled={empty || loading} onClick={() => setOpen('elle')}><IconVideo size={20} /> Kendim yapacağım</button>
      </div>
      {empty && <p className="adm-card-sub"><IconCheck size={16} /> Önce bir tasarım seçin, fotoğraf yükleyin ya da yazı yazın.</p>}
      {open && (
        <VideoStudyosu
          mod="yonetici" auto={open === 'oto'} title={mug.title} onSaved={onSaved} onClose={() => setOpen(null)}
          source={{ model, color: shown, colors: mug.colors, front: content, back: null }}
        />
      )}
    </section>
  );
}
