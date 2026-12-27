'use client';

// Stüdyonun durumu: kurgu ve geçmişi, müzik, oynatıcı ve üretim.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fontInfo, fontSpec, loadFont } from '@/lib/tasarim/yazi-tipleri';
import { ARABIC_FONTS } from '@/lib/tasarim/yazi-dosya';
import { type PhotoId, type Plan, isArabic, photosOf } from '@/lib/video/model';
import { bestStart } from '@/lib/video/ritim';
import type { Track } from '@/lib/video/muzikler';
import { isLocalTrack } from '@/lib/video/kayitli';
import { Cut, Engine, MugSource, createEngine, makeCut } from './motor';
import { RATE, Sound, checkLength, decodeFile, decodeSound, mixSound, rhythmFor } from './ses';
import { readyPhoto } from './resim';
import type { VideoFont } from './yazi';

const HISTORY = 60;
const SAME_STEP_MS = 700;

/** Geri alınabilir kurgu; aynı `tag` ile peş peşe gelen değişiklikler (sürgü) tek adımdır, `join` önceki adıma katar. */
export function usePlan(first: () => Plan) {
  const [state, setState] = useState(() => ({ past: [] as Plan[], now: first(), future: [] as Plan[] }));
  const last = useRef({ tag: '', at: 0 });
  const change = useCallback((next: (p: Plan) => Plan, tag = '', join = false) => {
    const at = Date.now();
    const merge = join || Boolean(tag) && last.current.tag === tag && at - last.current.at < SAME_STEP_MS;
    last.current = { tag, at };
    setState((s) => {
      const now = next(s.now);
      if (now === s.now) return s;
      return { past: merge && s.past.length ? s.past : [...s.past, s.now].slice(-HISTORY), now, future: [] };
    });
  }, []);
  const undo = useCallback(() => { last.current.tag = ''; setState((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], future: [s.now, ...s.future] } : s)); }, []);
  const redo = useCallback(() => { last.current.tag = ''; setState((s) => (s.future.length ? { past: [...s.past, s.now], now: s.future[0], future: s.future.slice(1) } : s)); }, []);
  /** Akışta gezerken bakılan taslak geçmişe yazılmaz; `settle` seçimi tek adım yapar, `back` ilk kurguya ve geçmişine döner. */
  const held = useRef<typeof state | null>(null);
  const hold = useCallback(() => { held.current = state; }, [state]);
  const peek = useCallback((now: Plan) => setState((s) => ({ ...s, now })), []);
  const settle = useCallback(() => {
    const h = held.current; held.current = null; last.current.tag = '';
    setState((s) => ({ past: h ? [...h.past, h.now].slice(-HISTORY) : [], now: s.now, future: [] }));
  }, []);
  const back = useCallback(() => { const h = held.current; held.current = null; if (h) setState(h); }, []);
  return { plan: state.now, change, undo, redo, hold, peek, settle, back, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

/** Arapça harfi olmayan tiplerde ayet ve dualar bununla yazılır. */
const ARABIC_FALLBACK = 'amiri';
export const videoFont = (id: string): VideoFont => ({ ...fontSpec(id), script: fontInfo(id).k === 'h', ...(ARABIC_FONTS.has(id) ? {} : { arabic: fontSpec(ARABIC_FALLBACK) }) });

/** Yazı tipi inmezse yedek tiple sürer. */
const ready = (id: string) => loadFont(id).catch(() => undefined);
const fontsOf = (plan: Pick<Plan, 'font' | 'scenes'>) => [plan.font, ...(!ARABIC_FONTS.has(plan.font) && plan.scenes.some((s) => isArabic(s.text)) ? [ARABIC_FALLBACK] : [])];
/** Yazı tipleri ve varsa zemin fotoğrafları. */
export const readyFont = (plan: Pick<Plan, 'font' | 'scenes' | 'background' | 'hikaye'>) => Promise.all([...fontsOf(plan).map(ready), ...photosOf(plan).map((g) => readyPhoto(g, Boolean(plan.hikaye)))]);

export function useEngine(source: MugSource, plan: Plan) {
  const [engine, setEngine] = useState<Engine | null>(null);
  /** Kupa ya da rengi hazırlandıkça artar; çizimler buna bakar. */
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let made: Engine | null = null;
    try { made = createEngine(); setEngine(made); setVersion(0); } catch { setError('Cihazınız üç boyutlu görüntüyü desteklemiyor. Başka bir tarayıcı ya da cihazla deneyin.'); }
    return () => { made?.dispose(); };
  }, []);
  useEffect(() => {
    if (!engine) return;
    let alive = true;
    engine.load(source).then(() => { if (alive) setVersion((v) => v + 1); }, () => { if (alive) setError('Kupa hazırlanamadı. Pencereyi kapatıp yeniden açın.'); });
    return () => { alive = false; };
  }, [engine, source]);
  const moves = plan.scenes.map((s) => s.move).join();
  useEffect(() => {
    if (!engine || !version) return;
    let alive = true;
    engine.prepare(plan).then((added) => { if (alive && added) setVersion((v) => v + 1); });
    return () => { alive = false; };
    // Renkler yalnız hareketlere göre gerekir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, version, moves]);
  return { engine, ready: version > 0, version, error };
}

/** Çözülmüş parça onlarca MB tutar: hazır müziklerin ve cihazdan eklenenlerin son üçü kalır. */
function keep(cache: Map<string, Promise<Sound>>, id: string, job: Promise<Sound>) {
  cache.delete(id);
  cache.set(id, job);
  [true, false].forEach((local) => {
    const old = Array.from(cache.keys()).filter((k) => isLocalTrack(k) === local);
    old.slice(0, Math.max(0, old.length - 3)).forEach((k) => cache.delete(k));
  });
}

export function useMusic(plan: Plan, tracks: Track[]) {
  const cache = useRef(new Map<string, Promise<Sound>>());
  const [sound, setSound] = useState<{ id: string; sound: Sound } | null>(null);
  const [error, setError] = useState('');
  const { id } = plan.music;
  const url = tracks.find((t) => t.id === id)?.url;

  useEffect(() => {
    setError('');
    if (!id) { setSound(null); return; }
    let alive = true;
    let job = cache.current.get(id);
    if (!job) {
      if (!url) { setSound(null); setError('Bu müzik artık yok. Listeden başka bir müzik seçin.'); return; }
      job = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(decodeSound);
      job.catch(() => cache.current.delete(id));
    }
    keep(cache.current, id, job);
    job.then((s) => { if (alive) setSound({ id, sound: s }); }, () => {
      if (!alive) return;
      setSound(null); setError('Müzik yüklenemedi. Bağlantınızı kontrol edip yeniden seçin.');
    });
    return () => { alive = false; };
  }, [id, url]);

  /** Cihazdan seçilen ses; dosya hiçbir yere gönderilmez. */
  const addFile = useCallback(async (key: string, file: File, recorded = false) => {
    if (!recorded) await checkLength(file);
    const made = decodeFile(file, recorded);
    const s = await made;
    cache.current.set(key, made);
    return s.buffer.duration;
  }, []);
  const current = sound && sound.id === id ? sound.sound : null;
  return { sound: current, loading: Boolean(id) && !current && !error, error, addFile };
}

/** Kurguyu müzikle birleştirip çizilebilir hale getirir. */
export function useCut(plan: Plan, sound: Sound | null) {
  const [fontTick, setFontTick] = useState(0);
  const fonts = fontsOf(plan).join(' ');
  const masa = Boolean(plan.hikaye);
  const grounds = photosOf(plan).join(' ');
  useEffect(() => { let alive = true; void Promise.all([...fonts.split(' ').map(ready), ...(grounds ? grounds.split(' ') : []).map((g) => readyPhoto(g as PhotoId, masa))]).then(() => { if (alive) setFontTick((n) => n + 1); }); return () => { alive = false; }; }, [fonts, grounds, masa]);
  const start = useMemo(() => {
    if (!sound) return 0;
    const last = Math.max(0, sound.buffer.duration - plan.seconds);
    return Math.min(last, plan.music.start ?? bestStart(sound.rhythm, plan.seconds));
  }, [sound, plan.seconds, plan.music.start]);
  const rhythm = useMemo(() => (sound ? rhythmFor(sound, start, plan.seconds) : null), [sound, start, plan.seconds]);
  const cut = useMemo(() => makeCut(plan, rhythm, videoFont(plan.font)), [plan, rhythm]);
  return { cut, start, fontTick };
}

export function mixFor(cut: Cut, sound: Sound | null, start: number) {
  const { music, seconds } = cut.plan;
  const cuts = music.sfx ? cut.slots.filter((s) => s.index > 0 && s.scene.transition !== 'kesme').map((s) => s.from) : [];
  return mixSound(sound, { start, seconds, volume: music.volume, cuts, sign: cut.plan.sign ? cut.slots[cut.slots.length - 1].from : undefined });
}

interface PlayerOptions { cut: Cut; sound: Sound | null; start: number; draw: (t: number) => void; ready: boolean }

/** Önizleme oynatıcısı: saat sesten gelir, ses kapalıysa sistem saatinden. Sona gelince başa döner. */
export function usePlayer({ cut, sound, start, draw, ready }: PlayerOptions) {
  const [playing, setPlaying] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const node = useRef<AudioBufferSourceNode | null>(null);
  const buffer = useRef<AudioBuffer | null>(null);
  const clock = useRef({ on: false, base: 0, from: 0, audio: false });
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const { seconds } = cut.plan;
  const length = useRef(seconds);
  length.current = seconds;
  // Durduğu yer kısalan videonun dışında kalmasın.
  if (!clock.current.on && clock.current.from >= seconds) clock.current.from = seconds - 0.01;

  const time = useCallback(() => {
    const c = clock.current;
    if (!c.on) return c.from;
    const now = c.audio && ctx.current ? ctx.current.currentTime - (ctx.current.outputLatency || 0) : performance.now() / 1000;
    return Math.max(0, now - c.base + c.from) % length.current;
  }, []);
  const silence = () => { try { node.current?.stop(); } catch { /* başlamamış olabilir */ } node.current?.disconnect(); node.current = null; };

  const startAt = useCallback((from: number) => {
    silence();
    const a = ctx.current;
    const audio = Boolean(a && a.state === 'running');
    if (a && audio && buffer.current) {
      const n = a.createBufferSource();
      n.buffer = buffer.current; n.loop = true;
      n.connect(a.destination); n.start(0, Math.min(from, buffer.current.duration - 0.01));
      node.current = n;
    }
    clock.current = { on: true, from, audio, base: audio ? a!.currentTime : performance.now() / 1000 };
  }, []);

  const play = useCallback(async (from?: number) => {
    const at = from ?? clock.current.from;
    if (!ctx.current && typeof AudioContext !== 'undefined') ctx.current = new AudioContext({ sampleRate: RATE });
    // İzin verilmemişse söz hiç çözülmeyebilir; görüntü beklemeden başlar.
    await Promise.race([ctx.current?.resume().catch(() => undefined), new Promise((ok) => { setTimeout(ok, 250); })]);
    startAt(at);
    setPlaying(true);
  }, [startAt]);
  const pause = useCallback(() => { clock.current = { ...clock.current, from: time(), on: false }; silence(); setPlaying(false); }, [time]);
  const seek = useCallback((t: number) => {
    const at = Math.max(0, Math.min(length.current - 0.01, t));
    if (clock.current.on) startAt(at); else { clock.current.from = at; drawRef.current(at); }
  }, [startAt]);

  // Dokunmadan başlayan video sessizdir; ses izni ilk dokunuşta gelir ve kaldığı yerden duyulur.
  useEffect(() => {
    const a = ctx.current;
    if (!playing || !a) return;
    const wake = () => { if (a.state === 'suspended') void a.resume().catch(() => undefined); };
    const joined = () => { if (a.state === 'running' && clock.current.on && !clock.current.audio) startAt(time()); };
    a.addEventListener('statechange', joined);
    window.addEventListener('pointerup', wake);
    joined();
    return () => { a.removeEventListener('statechange', joined); window.removeEventListener('pointerup', wake); };
  }, [playing, startAt, time]);

  // Müzik ya da kurgu değişince ses yeniden karıştırılır; çalıyorsa kaldığı yerden sürer.
  const { music } = cut.plan;
  const cuts = cut.slots.map((s) => `${s.from.toFixed(2)}${s.scene.transition === 'kesme' ? '' : '*'}`).join();
  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      mixFor(cut, sound, start).then((b) => {
        if (!alive) return;
        buffer.current = b;
        if (clock.current.on) startAt(time());
      }, () => undefined);
    }, 120);
    return () => { alive = false; window.clearTimeout(timer); };
    // `cut` her değişimde yenidir; sesi etkileyen alanlar ayrı ayrı izlenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, start, seconds, music.volume, music.sfx, music.sfx ? cuts : '', cut.plan.sign, startAt, time]);

  useEffect(() => {
    if (!ready) return;
    if (!playing) { drawRef.current(clock.current.from); return; }
    let frame = 0;
    const tick = () => { drawRef.current(time()); frame = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing, ready, time]);
  // Dururken yapılan değişiklik de hemen görünür.
  useEffect(() => { if (ready && !clock.current.on) drawRef.current(clock.current.from); });
  // Sekme gizlenince ses arkada çalmasın.
  useEffect(() => {
    const hide = () => { if (document.hidden && clock.current.on) pause(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); silence(); clock.current.on = false; void ctx.current?.close().catch(() => undefined); ctx.current = null; };
  }, [pause]);

  return { playing, play, pause, seek, time };
}
