'use client';

// Müzik kitaplığı: hazır müzikler, yüklenenler ve şarkı klasörü. Arama ve ruh hâliyle süzülür; dinlenir, tek dokunuşla değişir.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ICheck, IPause, IPlay, IPlus, ISearch, IUpload } from '@/components/tasarim/ikonlar';
import { MUSIC_TAGS, MusicTag, Song, findSongs } from '@/lib/video/kurgu/muzik';
import BaglantiylaEkle from '../BaglantiylaEkle';
import SesKaydi from '../SesKaydi';

const PAGE = 24;
const length = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
interface Props {
  songs: Song[]; loading: boolean; now: { id: string; name: string } | null; busy: boolean;
  onPick: (s: Song) => void; onLayer: (s: Song) => void; onFit: () => void; onRemove: () => void; onFile: (f: File, recorded?: boolean) => void; onListen: () => void;
}
export default function Muzik({ songs, loading, now, busy, onPick, onLayer, onFit, onRemove, onFile, onListen }: Props) {
  const [query, setQuery] = useState(''); const [tag, setTag] = useState<MusicTag | null>(null); const [count, setCount] = useState(PAGE);
  const [adding, setAdding] = useState(false); const [live, setLive] = useState<string | null>(null); const [recording, setRecording] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const tags = useMemo(() => (Object.keys(MUSIC_TAGS) as MusicTag[]).filter((t) => songs.some((s) => s.tags.includes(t))), [songs]);
  const list = useMemo(() => findSongs(songs, query, tag), [songs, query, tag]);
  useEffect(() => { setCount(PAGE); }, [query, tag]);
  const hush = () => { audio.current?.pause(); audio.current = null; setLive(null); };
  useEffect(() => () => { audio.current?.pause(); }, []);
  const listen = (s: Song) => {
    if (live === s.id) { hush(); return; }
    hush(); onListen();
    const a = new Audio(s.url); a.currentTime = s.start ?? 0; a.volume = 0.9; a.onended = hush; a.onerror = hush; audio.current = a; setLive(s.id);
    void a.play().catch(hush);
  };
  return (
    <>
      {now && (
        <div className="kur-now">
          <span><small>Videodaki müzik</small><b>{now.name}</b></span>
          <button type="button" className="std-more is-main" onClick={onFit}>Müziğe uydur</button>
          <button type="button" className="std-more" onClick={onRemove}>Kaldır</button>
        </div>
      )}
      <div className="std-sticky">
        <span className="vid-find"><ISearch size={20} /><input className="std-input" type="search" value={query} placeholder="Şarkı, sanatçı ya da ruh hâli" aria-label="Müzik ara" onChange={(e) => setQuery(e.target.value)} /></span>
        <div className="std-chips kur-line" role="group" aria-label="Ruh hâli">
          <button type="button" className="std-chip" aria-pressed={!tag} onClick={() => setTag(null)}>Hepsi</button>
          {tags.map((t) => <button key={t} type="button" className="std-chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>{MUSIC_TAGS[t]}</button>)}
        </div>
      </div>
      <ul className="kur-songs">
        {list.slice(0, count).map((s) => (
          <li key={s.id} className={now?.id === s.id ? 'is-on' : undefined}>
            <button type="button" className="std-icon-btn" onClick={() => listen(s)} aria-label={live === s.id ? `${s.ad}: durdur` : `${s.ad}: dinle`}>{live === s.id ? <IPause size={20} /> : <IPlay size={20} />}</button>
            <button type="button" className="kur-song" disabled={busy} onClick={() => { hush(); onPick(s); }}><b>{s.ad}</b><small>{[s.kim, s.tags.filter((t) => t !== 'sarki' && t !== 'benim').map((t) => MUSIC_TAGS[t]).slice(0, 2).join(', '), length(s.sure)].filter(Boolean).join(' · ')}</small></button>
            {now?.id === s.id ? <span className="kur-tick"><ICheck size={20} /></span> : now && <button type="button" className="std-icon-btn" disabled={busy} title="İkinci müzik olarak ekle" aria-label={`${s.ad}: ikinci müzik olarak ekle`} onClick={() => { hush(); onLayer(s); }}><IPlus size={20} /></button>}
          </li>
        ))}
      </ul>
      {!list.length && <p className="std-empty">{loading ? 'Müzikler yükleniyor…' : 'Bu aramayla müzik bulunamadı.'}</p>}
      {list.length > count && <button type="button" className="std-more" onClick={() => setCount((n) => n + PAGE)}>Daha fazla göster ({list.length - count})</button>}
      <button type="button" className="std-more" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>Kendi müziğinizi ekleyin</button>
      {adding && (
        <div className="vid-pair">
          <label className={`std-more vid-file${busy || recording ? ' is-busy' : ''}`}><IUpload size={20} /> Telefondan seçin<input type="file" accept="audio/*,video/*,.mp3,.m4a,.wav" className="sr-only" disabled={busy || recording} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} /></label>
          <SesKaydi busy={busy} max={180} finish="Bitir" onState={(on) => { setRecording(on); if (on) { hush(); onListen(); } }} onDone={(f) => onFile(f, true)} />
        </div>
      )}
      {adding && <BaglantiylaEkle busy={busy} onFile={(f) => onFile(f)} />}
    </>
  );
}
