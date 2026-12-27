'use client';

import { useEffect, useRef, useState } from 'react';
import { IMic } from '@/components/tasarim/ikonlar';

/** Mikrofondan ses kaydı: söz, kahkaha, alkış, kaşık sesi. Kayıt cihazdan çıkmaz. */
export default function SesKaydi({ busy, max = 28, finish = 'Bitir ve türet', onState, onDone }: { busy: boolean; /** En uzun kayıt (saniye). */ max?: number; finish?: string; onState: (on: boolean) => void; onDone: (f: File) => void }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  // Kayıt bitince o anki ayarlar geçerlidir, başladığı andakiler değil.
  const done = useRef(onDone); done.current = onDone;
  const state = useRef(onState); state.current = onState;
  const job = useRef<{ recorder: MediaRecorder; stream: MediaStream; timer: number } | null>(null);
  const alive = useRef(true);
  const free = () => { const j = job.current; if (!j) return; window.clearInterval(j.timer); j.stream.getTracks().forEach((t) => t.stop()); job.current = null; };
  useEffect(() => { alive.current = true; return () => { alive.current = false; free(); state.current(false); }; }, []);
  const [able, setAble] = useState(true);
  useEffect(() => { setAble(typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)); }, []);
  if (!able) return null;

  const stop = () => { const r = job.current?.recorder; if (r && r.state !== 'inactive') r.stop(); };
  const start = async () => {
    if (asking || job.current) return;
    setError(''); setAsking(true); state.current(true);
    let stream: MediaStream | null = null;
    try {
      // Konuşma süzgeçleri kapalı: kahkaha, alkış ve müzik de olduğu gibi duyulsun.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const live = stream;
      if (!alive.current) { live.getTracks().forEach((t) => t.stop()); return; }
      const recorder = new MediaRecorder(live);
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      recorder.onstop = () => {
        free();
        if (!alive.current) return;
        setSeconds(null); state.current(false);
        if (parts.length) done.current(new File(parts, 'ses-kaydi', { type: recorder.mimeType || 'audio/webm' }));
      };
      const from = performance.now();
      const timer = window.setInterval(() => { const s = (performance.now() - from) / 1000; setSeconds(Math.floor(s)); if (s >= max) stop(); }, 200);
      job.current = { recorder, stream: live, timer };
      recorder.start(); setSeconds(0);
    } catch (e) {
      free(); stream?.getTracks().forEach((t) => t.stop()); setSeconds(null); state.current(false);
      const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      setError(denied ? 'Mikrofona izin verilmedi. Tarayıcı ayarlarından izin verip yeniden deneyin.' : 'Mikrofon açılamadı. Bir ses dosyası da ekleyebilirsiniz.');
    } finally { if (alive.current) setAsking(false); }
  };
  const on = seconds !== null;
  return (
    <>
      <button type="button" className={`std-more vid-mic${on ? ' is-on' : ''}`} disabled={busy || asking} onClick={on ? stop : () => void start()}>
        <IMic size={20} /> {on ? `${finish} · ${seconds} sn` : asking ? 'Mikrofon izni bekleniyor…' : 'Ses kaydedin'}
      </button>
      {error && <p className="std-error vid-mic-error" role="alert">{error}</p>}
    </>
  );
}
