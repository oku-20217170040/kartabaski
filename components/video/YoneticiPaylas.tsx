'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { saveVideoAction } from '@/lib/actions-video';
import { SavedVideo, videoFileName, videoPageUrl } from '@/lib/video/kayitli';
import { WhatsAppIcon } from '@/components/icons';
import { ICheck, ILink, IMegaphone, ISave } from '@/components/tasarim/ikonlar';
import type { Recording } from './kayit';
import { waVideoLink } from './wa';
import HavuzaEkle, { type HavuzBilgi } from './HavuzaEkle';

const PERMISSION = 'Bu bir müşterinin tasarımı. Sosyal medyada paylaşmak için kendisinden izin aldınız mı?';

/** Bitmiş video tek düğmeyle Hızlı Paylaşım'a hazır gider (yayın onayı oradadır) ya da kaydedilip müşteriye gönderilir. */
export default function YoneticiPaylas({ recording, title, caption, phone, order, onSaved, havuz }: { recording: Recording; title: string; /** Dini içerikte gönderinin altına yazılacak hazır metin. */ caption?: string; phone?: string; order?: string; onSaved?: () => void; havuz?: HavuzBilgi }) {
  const router = useRouter();
  const [saved, setSaved] = useState<SavedVideo | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const share = (token: string) => router.push(`/admin/sosyal-medya/paylas?video=${token}`);
  const save = async (then?: 'paylas') => {
    if (then && order && !window.confirm(PERMISSION)) return;
    if (then && saved) { share(saved.token); return; }
    setError(''); setPart(0);
    try {
      const webm = recording.type === 'video/webm';
      const file = new File([recording.blob], `${videoFileName(title)}.${webm ? 'webm' : 'mp4'}`, { type: recording.type });
      const video = await uploadVideoFile(await createVideoUploadAction(), file, setPart);
      const next = await saveVideoAction({ title, video, webm, order, caption });
      setSaved(next);
      onSaved?.();
      if (then) share(next.token);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Video kaydedilemedi.');
    } finally { setPart(null); }
  };

  const kutu = <HavuzaEkle recording={recording} bilgi={havuz ?? { urun: title }} caption={caption} order={order} />;
  // Havuzdan açılan videoda tek iş onu güncellemektir.
  if (havuz?.degistir) return kutu;
  // Kutu iki durumda da aynı yerde durur: "eklendi" bilgisi kaybolup video iki kez eklenmesin.
  if (!saved) {
    return (
      <>{kutu}
      <div className="vid-field">
        {part !== null ? <p className="std-sub" role="status">Video kaydediliyor… %{part}</p> : (
          <div className="vid-done">
            <button type="button" className="btn btn-primary" onClick={() => void save('paylas')}><IMegaphone size={20} /> Hızlı Paylaşım’a gönder</button>
            <button type="button" className="btn btn-secondary" onClick={() => void save()}><ISave size={20} /> {phone ? 'Kaydet, müşteriye gönder' : 'Kaydet'}</button>
          </div>
        )}
        <p className="std-note">Hızlı Paylaşım’da hesapları ve metni seçip yayını siz onaylarsınız.</p>
        {error && <p className="std-error" role="alert">{error}</p>}
      </div>
      </>
    );
  }
  return (
    <>{kutu}
    <div className="vid-field">
      <p className="std-sub" role="status">Kaydedildi. Panelde Videolar sayfasında durur.</p>
      <div className="vid-done">
        <a className="btn btn-secondary" href={waVideoLink(saved.token, phone)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={20} /> {phone ? 'Müşteriye gönder' : 'WhatsApp’ta gönder'}</a>
        <button type="button" className="btn btn-secondary" onClick={() => { navigator.clipboard.writeText(videoPageUrl(saved.token)).then(() => setCopied(true), () => setError('Bağlantı kopyalanamadı.')); }}>
          {copied ? <ICheck size={20} /> : <ILink size={20} />} {copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => void save('paylas')}><IMegaphone size={20} /> Hızlı Paylaşım’a gönder</button>
      </div>
      {order && <p className="std-note">Bu bir müşterinin tasarımıdır; video, siparişin fotoğraflarıyla birlikte silinir. Sosyal medyada paylaşmadan önce kendisinden izin alın.</p>}
      {error && <p className="std-error" role="alert">{error}</p>}
    </div>
    </>
  );
}
