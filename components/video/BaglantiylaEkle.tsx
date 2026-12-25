'use client';

import { useState } from 'react';
import { ILink } from '@/components/tasarim/ikonlar';
import { soundLink } from '@/lib/video/ses-baglanti';

const SITES = [['Mixkit’te bul', 'https://mixkit.co/free-stock-music/'], ['Pixabay’de bul', 'https://pixabay.com/music/']] as const;

/** Yöneticinin müziği bağlantıyla eklemesi; yanında paylaşılabilir ücretsiz müzik siteleri. */
export default function BaglantiylaEkle({ busy, onFile }: { busy: boolean; onFile: (f: File) => void }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const add = async (value: string) => {
    if (loading || busy) return;
    const link = soundLink(value);
    if (!link.ok) { setError(link.error); return; }
    setError(''); setLoading(true);
    try {
      const res = await fetch(`/api/video-ses?url=${encodeURIComponent(value.trim())}`);
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error);
      onFile(new File([await res.blob()], `${link.name}.mp3`, { type: 'audio/mpeg' }));
      setText('');
    } catch (e) { setError((e instanceof Error && !(e instanceof TypeError) && e.message) || 'Müzik alınamadı, tekrar deneyin.'); } finally { setLoading(false); }
  };
  return (
    <div className="vid-field">
      <span className="std-sub">İnternetten müzik</span>
      <div className="vid-pair">
        {SITES.map(([name, href]) => <a key={name} className="std-more vid-file" href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}
      </div>
      <form className="vid-bag" onSubmit={(e) => { e.preventDefault(); void add(text); }}>
        <span className="vid-find">
          <ILink size={20} />
          <input
            className="std-input" type="text" inputMode="url" autoComplete="off" aria-label="Müzik bağlantısı" placeholder="Bağlantı yapıştırın" value={text}
            onChange={(e) => { setText(e.target.value); setError(''); }}
            onPaste={(e) => { const v = e.clipboardData.getData('text'); if (soundLink(v).ok) { e.preventDefault(); setText(v); void add(v); } }}
          />
        </span>
        <button type="submit" className="std-more" disabled={!text.trim() || loading || busy}>{loading ? 'Alınıyor…' : 'Ekle'}</button>
      </form>
      {error && <p className="std-error" role="alert">{error}</p>}
      <p className="std-note">Ses dosyasının bağlantısı, Google Drive ve Dropbox paylaşım bağlantıları olur. İndirdiğiniz parçayı “Ses ya da müzik ekle” ile telefonunuzdan seçin.</p>
    </div>
  );
}
