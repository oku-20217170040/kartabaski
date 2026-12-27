'use client';

import { useEffect, useRef, useState } from 'react';
import Pencere from '@/components/tasarim/Pencere';
import { IDownload, IShare, IVideo } from '@/components/tasarim/ikonlar';
import type { Plan } from '@/lib/video/model';
import { useGeriKapat } from '@/lib/geri';
import { videoFileName } from '@/lib/video/kayitli';
import type { Cut, Engine } from './motor';
import { QUALITIES, Quality, RecordError, Recording, recordVideo } from './kayit';
import { Change, Filigran, Segment } from './paneller';

interface Props {
  engine: Engine; cut: Cut; plan: Plan; change: Change; title: string; admin: boolean;
  audio: () => Promise<AudioBuffer | null>;
  /** Müzik yüklenemediyse: video sessiz çıkacaktır. */
  warning?: string;
  onClose: () => void;
  /** Yöneticiye kaydetme, gönderme ve sosyal medya düğmeleri. */
  extra?: (r: Recording) => React.ReactNode;
}

const megabytes = (n: number) => `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

export default function Indir({ engine, cut, plan, change, title, admin, audio, warning, onClose, extra }: Props) {
  const [quality, setQuality] = useState<Quality>('yuksek');
  const [part, setPart] = useState<number | null>(null);
  const [done, setDone] = useState<{ r: Recording; url: string; file: File } | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => { abort.current?.abort(); }, []);
  useEffect(() => () => { if (done) URL.revokeObjectURL(done.url); }, [done]);

  const start = async (from: Quality) => {
    setError(''); setDone(null); setPart(0);
    const job = new AbortController();
    abort.current = job;
    try {
      const sound = await audio();
      const make = (q: Quality, live = false) => recordVideo({ engine, cut, audio: sound, quality: q, live, signal: job.signal, onProgress: setPart });
      let r: Recording;
      try { r = await make(from); } catch (e) {
        // Bazı telefonların kodlayıcısı yüksek kaliteyi kaldırmaz.
        if (job.signal.aborted || e instanceof RecordError) throw e;
        try { if (from === 'hizli') throw e; r = await make('hizli'); } catch (again) {
          if (job.signal.aborted || again instanceof RecordError) throw again;
          r = await make('hizli', true);
        }
      }
      if (job.signal.aborted) return;
      const name = `${videoFileName([title, plan.name].filter(Boolean).join(' '))}.${r.type === 'video/mp4' ? 'mp4' : 'webm'}`;
      setDone({ r, url: URL.createObjectURL(r.blob), file: new File([r.blob], name, { type: r.type }) });
    } catch (e) {
      if (!job.signal.aborted) { console.error('[video]', e); setError(e instanceof RecordError ? e.message : 'Video oluşturulamadı. Sayfayı yenileyip tekrar deneyin; olmazsa süreyi kısaltın.'); }
    } finally {
      if (abort.current === job) { abort.current = null; setPart(null); }
    }
  };

  // Müşteride seçilecek bir şey yok: doğrudan hazırlanır.
  useEffect(() => {
    if (admin) return;
    const t = setTimeout(() => void start('yuksek'), 0);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = part !== null;
  const canShare = done && typeof navigator.canShare === 'function' && navigator.canShare({ files: [done.file] });
  const leave = () => {
    if (busy && !window.confirm('Video hazırlanıyor. Vazgeçilsin mi?')) return;
    abort.current?.abort();
    onClose();
  };
  useGeriKapat(leave);

  return (
    <Pencere title={done ? 'Videonuz hazır' : busy ? 'Video hazırlanıyor' : 'Videoyu oluştur'} onClose={leave}>
      <div className="vid-export">
        {warning && <p className="std-error" role="alert">{warning} Video şu an müziksiz.</p>}
        {busy && (
          <div className="vid-progress" role="status">
            <b>%{Math.round((part ?? 0) * 100)}</b>
            <progress max={1} value={part ?? 0} aria-label="Hazırlanan bölüm" />
            <p className="std-note">Bu ekranı açık tutun.</p>
            <button type="button" className="btn btn-secondary" onClick={() => abort.current?.abort()}>Vazgeç</button>
          </div>
        )}
        {!busy && !done && (
          <>
            {admin && (
              <>
                <Segment label="Kalite" options={Object.fromEntries(Object.entries(QUALITIES).map(([k, v]) => [k, `${v.label} (${v.side}p)`])) as Record<Quality, string>} value={quality} onChange={setQuality} />
                <Filigran plan={plan} change={change} />
              </>
            )}
            {error && <p className="std-error" role="alert">{error}</p>}
            <button type="button" className="btn btn-primary btn-block" onClick={() => void start(quality)}><IVideo size={20} /> {error ? 'Yeniden dene' : 'Videoyu oluştur'}</button>
          </>
        )}
        {done && (
          <>
            <video src={done.url} controls playsInline autoPlay loop muted style={{ aspectRatio: `${done.r.width} / ${done.r.height}` }} />
            <p className="std-note">{done.r.seconds} saniye · {done.r.width} × {done.r.height} · {megabytes(done.r.blob.size)}</p>
            <div className="vid-done">
              <a className={`btn ${admin ? 'btn-secondary' : 'btn-primary'}`} href={done.url} download={done.file.name}><IDownload size={20} /> İndir</a>
              {canShare && <button type="button" className="btn btn-secondary" onClick={() => { navigator.share({ files: [done.file] }).catch(() => undefined); }}><IShare size={20} /> Paylaş</button>}
            </div>
            {extra?.(done.r)}
            {admin && <button type="button" className="std-chip" onClick={() => setDone(null)}>Farklı ayarla yeniden oluştur</button>}
          </>
        )}
      </div>
    </Pencere>
  );
}
