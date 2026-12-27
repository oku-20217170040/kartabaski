'use client';

// Bitirme penceresi: tek video ya da renklerin hepsi sırayla. Her biri indirilir, paylaşılır, panele kaydedilir.
import { useEffect, useRef, useState } from 'react';
import Pencere from '@/components/tasarim/Pencere';
import { IDownload, IPencil, IShare, IVideo } from '@/components/tasarim/ikonlar';
import { videoFileName } from '@/lib/video/kayitli';
import { Project, lengthOf } from '@/lib/video/kurgu/proje';
import { saveProject } from './depo';
import type { HavuzBilgi } from '../HavuzaEkle';
import { useGeriKapat } from '@/lib/geri';
import { telifliMi } from '@/lib/paylasim/muzik';
import { isDini } from '@/lib/video/dini';
import { QUALITIES, Quality, RecordError, Recording } from '../kayit';
import YoneticiPaylas from '../YoneticiPaylas';
import { Secenekler } from './paneller';
import { Kit, makeCover, makeVideo } from './uret';

interface Done { r: Recording; url: string; file: File; failed: string[] }
type State = { part: number } | { done: Done } | { error: string } | null;
interface Props { list: Project[]; kit: Kit; famous: boolean; onClose: () => void; onSaved?: () => void; /** Toplu yapımda birini kurguda açar. */ onOpen?: (p: Project) => void; phone?: string; order?: string; havuz?: HavuzBilgi }
const mb = (n: number) => `${(n / 1048576).toFixed(1).replace('.', ',')} MB`;

/** Kurgu masasının videosu havuza: taslak cihazda saklanır. `guncel` havuzdan açılan videonun bilgisidir. */
function havuzBilgi(p: Project, guncel?: HavuzBilgi): HavuzBilgi {
  const sesler = p.sounds.filter((s) => !s.track.startsWith('efekt:'));
  // Uyarı için telifli olan ses öne alınır.
  const ses = sesler.find((s) => telifliMi(s.track)) ?? sesler[0];
  const kupa = p.clips.find((x) => x.mug)?.mug;
  return {
    urun: kupa?.slug, color: kupa?.color,
    dini: p.dini || p.clips.some((x) => x.mug && isDini(x.mug.plan)),
    muzik: ses ? { id: ses.track, ad: ses.name } : null,
    tarif: async () => { await saveProject(p); return { tur: 'kurgu', projeId: p.id }; },
    ...guncel,
  };
}

export default function Cikti({ list, kit, famous, onClose, onSaved, onOpen, phone, order, havuz }: Props) {
  const [quality, setQuality] = useState<Quality>('yuksek'); const [states, setStates] = useState<State[]>(() => list.map(() => null)); const [open, setOpen] = useState(0);
  const abort = useRef<AbortController | null>(null); const urls = useRef<string[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => { const u = urls.current; return () => { abort.current?.abort(); u.forEach((x) => URL.revokeObjectURL(x)); }; }, []);
  const put = (i: number, s: State) => setStates((all) => all.map((x, k) => (k === i ? s : x)));
  const start = async () => {
    const job = new AbortController(); abort.current = job; setBusy(true);
    for (let i = 0; i < list.length && !job.signal.aborted; i += 1) {
      if (states[i] && 'done' in states[i]!) continue;
      put(i, { part: 0 });
      try {
        const r = await makeVideo(list[i], kit, { quality, signal: job.signal, onProgress: (part) => put(i, { part }) });
        if (job.signal.aborted) break;
        const url = URL.createObjectURL(r.blob); urls.current.push(url);
        put(i, { done: { r, url, failed: r.failed, file: new File([r.blob], `${videoFileName(list[i].name)}.${r.type === 'video/mp4' ? 'mp4' : 'webm'}`, { type: r.type }) } });
      } catch (e) {
        if (job.signal.aborted) { put(i, null); break; }
        console.error('[kurgu]', e); put(i, { error: e instanceof RecordError || (e instanceof Error && /fotoğraf|Kupa/.test(e.message)) ? e.message : 'Video oluşturulamadı. Hızlı kaliteyle yeniden deneyin; olmazsa süreyi kısaltın.' });
      }
    }
    if (abort.current === job) { abort.current = null; setBusy(false); }
  };
  const cover = async (p: Project) => {
    const url = URL.createObjectURL(await makeCover(p, kit)); urls.current.push(url);
    const a = document.createElement('a'); a.href = url; a.download = `${videoFileName(p.name)}-kapak.jpg`; a.click();
  };
  const stop = () => { abort.current?.abort(); abort.current = null; setBusy(false); setStates((all) => all.map((s) => (s && 'part' in s ? null : s))); };
  const leave = () => { if (busy && !window.confirm('Video hazırlanıyor. Vazgeçilsin mi?')) return; stop(); onClose(); };
  useGeriKapat(leave);
  const many = list.length > 1; const finished = states.filter((s) => s && 'done' in s).length; const left = list.length - finished;
  return (
    <Pencere title={!left ? (many ? 'Videolarınız hazır' : 'Videonuz hazır') : busy ? 'Video hazırlanıyor' : many ? `${list.length} video` : 'Videoyu oluştur'} onClose={leave}>
      <div className="vid-export">
        {!busy && left > 0 && <Secenekler label="Kalite" options={(Object.entries(QUALITIES) as [Quality, { label: string; side: number }][]).map(([k, v]) => [k, `${v.label} (${v.side}p)`] as const)} value={quality} onPick={setQuality} />}
        {famous && <p className="std-note">Videoda tanınmış bir şarkı var. Instagram ve TikTok bu sesi kısabilir; paylaşırken aynı şarkıyı uygulamanın kendi müzik listesinden seçmek daha güvenlidir.</p>}
        {!busy && left > 0 && <button type="button" className="btn btn-primary btn-block" onClick={() => void start()}><IVideo size={20} /> {states.some((s) => s && 'error' in s) ? 'Yeniden dene' : many ? 'Hepsini oluştur' : 'Videoyu oluştur'}</button>}
        {busy && <p className="std-note">Bu ekranı açık tutun.</p>}
        {list.map((p, i) => {
          const s = states[i];
          return (
            <section key={p.id} className="kur-out">
              {many && <div className="kur-out-head"><b>{p.name}</b>{onOpen && !busy && <button type="button" className="std-chip" onClick={() => onOpen(p)}><IPencil size={18} /> Kurguda aç</button>}</div>}
              {s && 'part' in s && <div className="vid-progress" role="status"><b>%{Math.round(s.part * 100)}</b><progress max={1} value={s.part} aria-label="Hazırlanan bölüm" /></div>}
              {s && 'error' in s && <p className="std-error" role="alert">{s.error}</p>}
              {s && 'done' in s && (
                <>
                  {(!many || open === i) && <video src={s.done.url} controls playsInline loop autoPlay={!many} muted={!many} style={{ aspectRatio: `${s.done.r.width} / ${s.done.r.height}` }} />}
                  {s.done.failed.length > 0 && <p className="std-error" role="alert">Şu ses yüklenemedi, videoda yok: {s.done.failed.join(', ')}</p>}
                  <p className="std-note">{String(Math.round(lengthOf(p) * 10) / 10).replace('.', ',')} saniye · {s.done.r.width} × {s.done.r.height} · {mb(s.done.r.blob.size)}</p>
                  <div className="vid-done">
                    <a className="btn btn-secondary" href={s.done.url} download={s.done.file.name}><IDownload size={20} /> İndir</a>
                    {typeof navigator.canShare === 'function' && navigator.canShare({ files: [s.done.file] }) && <button type="button" className="btn btn-secondary" onClick={() => { navigator.share({ files: [s.done.file] }).catch(() => undefined); }}><IShare size={20} /> Paylaş</button>}
                    {p.cover && <button type="button" className="btn btn-secondary" onClick={() => void cover(p)}><IDownload size={20} /> Kapağı indir</button>}
                    {many && open !== i && <button type="button" className="btn btn-secondary" onClick={() => setOpen(i)}>İzle</button>}
                  </div>
                  {(!many || open === i) && <YoneticiPaylas recording={s.done.r} title={p.name || 'Video'} phone={phone} order={order ?? p.order} onSaved={onSaved} havuz={havuzBilgi(p, list.length === 1 ? havuz : undefined)} />}
                </>
              )}
            </section>
          );
        })}
        {busy && <button type="button" className="btn btn-secondary" onClick={stop}>Vazgeç</button>}
        {!busy && !left && !many && <button type="button" className="std-chip" onClick={() => setStates([null])}>Farklı kaliteyle yeniden oluştur</button>}
      </div>
    </Pencere>
  );
}
