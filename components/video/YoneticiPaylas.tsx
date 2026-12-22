'use client';

import { useState } from 'react';
import Link from 'next/link';
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { saveVideoAction } from '@/lib/actions-video';
import { SavedVideo, videoFileName, videoPageUrl } from '@/lib/video/kayitli';
import { WhatsAppIcon } from '@/components/icons';
import { ICheck, ILink, IMegaphone, ISave } from '@/components/tasarim/ikonlar';
import type { Recording } from './kayit';
import { waVideoLink } from './wa';

/** Bitmiş videoyu kaydeder; kaydedilince müşteriye gönderme ve sosyal medya düğmeleri açılır. */
export default function YoneticiPaylas({ recording, title, phone, order, onSaved }: { recording: Recording; title: string; phone?: string; order?: string; onSaved?: () => void }) {
  const [saved, setSaved] = useState<SavedVideo | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const save = async () => {
    setError(''); setPart(0);
    try {
      const webm = recording.type === 'video/webm';
      const file = new File([recording.blob], `${videoFileName(title)}.${webm ? 'webm' : 'mp4'}`, { type: recording.type });
      const video = await uploadVideoFile(await createVideoUploadAction(), file, setPart);
      setSaved(await saveVideoAction({ title, video, webm, order }));
      onSaved?.();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Video kaydedilemedi.');
    } finally { setPart(null); }
  };

  if (!saved) {
    return (
      <div className="vid-field">
        <button type="button" className="btn btn-secondary btn-block" disabled={part !== null} onClick={() => void save()}>
          <ISave size={20} /> {part === null ? 'Kaydet, sonra gönder ya da paylaş' : `Kaydediliyor… %${part}`}
        </button>
        {error && <p className="std-error" role="alert">{error}</p>}
      </div>
    );
  }
  return (
    <div className="vid-field">
      <p className="std-sub" role="status">Kaydedildi. Panelde Videolar sayfasında durur.</p>
      <div className="vid-done">
        <a className="btn btn-secondary" href={waVideoLink(saved.token, phone)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={20} /> {phone ? 'Müşteriye gönder' : 'WhatsApp’ta gönder'}</a>
        <button type="button" className="btn btn-secondary" onClick={() => { navigator.clipboard.writeText(videoPageUrl(saved.token)).then(() => setCopied(true), () => setError('Bağlantı kopyalanamadı.')); }}>
          {copied ? <ICheck size={20} /> : <ILink size={20} />} {copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
        </button>
        <Link className="btn btn-secondary" href={`/admin/sosyal-medya/paylas?video=${saved.token}`} target="_blank"><IMegaphone size={20} /> Sosyal medyada paylaş</Link>
      </div>
      {order && <p className="std-note">Bu bir müşterinin tasarımıdır; video, siparişin fotoğraflarıyla birlikte silinir. Sosyal medyada paylaşmadan önce kendisinden izin alın.</p>}
      {error && <p className="std-error" role="alert">{error}</p>}
    </div>
  );
}
