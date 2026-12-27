'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { waVideoLink } from '@/components/video/wa';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { errorMessage, useToast } from '@/components/admin/Toast';
import { IconLink, IconMegaphone, IconTrash, IconWhatsApp } from '@/components/admin/icons';
import { VideoPageData, deleteVideoAction, getVideoPageAction, listVideosAction } from '@/lib/actions-video';
import { formatDuration, videoPosterUrl } from '@/lib/social-video-utils';
import { savedVideoUrl, videoPageUrl } from '@/lib/video/kayitli';
import Merkez from '@/components/video/kurgu/Merkez';
import YeniVideo from './YeniVideo';
import '@/components/tasarim/studyo.css';
import '@/components/video/video.css';
import './video-sayfasi.css';

export default function VideoAdminPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [data, setData] = useState<VideoPageData | null>(null);
  const [error, setError] = useState('');
  /** Telefonda iki bölüm sekmeyle gezilir; masaüstünde ikisi alt alta durur. */
  const [part, setPart] = useState<'yeni' | 'kayitli'>('yeni');
  /** Aşağıdan kurgu masası kapanınca taslak listesi yenilenir. */
  const [stamp, setStamp] = useState(0);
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
    <div className={`vs-page is-${part}`}>
      <div className="admin-header"><h1>Video Stüdyosu</h1></div>
      <p className="adm-card-sub">Videoyu otomatik kurun, bir şablondan başlayın ya da aşağıdan müşteri tasarımı seçin.</p>
      <div className="adm-seg vs-parts" role="group" aria-label="Bölüm">
        <button type="button" aria-pressed={part === 'yeni'} onClick={() => setPart('yeni')}>Yeni video</button>
        <button type="button" aria-pressed={part === 'kayitli'} onClick={() => setPart('kayitli')}>Kayıtlı videolar{data?.videos.length ? ` (${data.videos.length})` : ''}</button>
      </div>
      {error && <div className="adm-alert" role="alert">{error}</div>}
      {!data && !error && <p>Yükleniyor…</p>}
      {data && data.mugs.length > 0 && <Merkez key={stamp} mugs={data.mugs} onSaved={refresh} ask={(name) => confirm({ title: 'Taslak silinsin mi?', message: `"${name}" bu cihazdan kalıcı olarak silinir. Geri alınamaz.`, confirmLabel: 'Kalıcı olarak sil', danger: true })} />}
      {data && <YeniVideo data={data} onSaved={refresh} onDraft={() => setStamp((n) => n + 1)} />}
      {data && (
        <section className="card adm-card-pad vs-saved" aria-labelledby="kayitli-videolar">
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
                    <Link className="btn btn-secondary btn-sm" href={`/admin/sosyal-medya/paylas?video=${v.token}`}><IconMegaphone size={18} /> Hızlı Paylaşım</Link>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void remove(v.token, v.title)} aria-label={`${v.title} videosunu sil`}><IconTrash size={18} /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog}
    </div>
  );
}
