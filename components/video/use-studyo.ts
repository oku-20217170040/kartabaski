'use client';

// Stüdyonun durumu: kurgu ve geçmişi, müzik, oynatıcı ve üretim.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fontInfo, fontSpec, loadFont } from '@/lib/tasarim/yazi-tipleri';
import { ARABIC_FONTS } from '@/lib/tasarim/yazi-dosya';
import { type PhotoId, type Plan, isArabic, photosOf } from '@/lib/video/model';
import { bestStart } from '@/lib/video/ritim';
import type { Track } from '@/lib/video/muzikler';
import { isLocalTrack } from '@/lib/video/kayitli';
import { ilahiPart } from '@/lib/video/ilahiler';
import { Cut, Engine, MugSource, createEngine, makeCut } from './motor';
import { RATE, Sound, checkLength, covers, decodeFile, decodeSound, fullLength, mixSound, rhythmFor } from './ses';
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

/** Çözülmüş parça onlarca MB tutar: hazır müziklerin son dördü (akışta ekrandaki ve sıradakiler), cihazdan eklenenlerin son üçü kalır. */
function keep(cache: Map<string, Promise<Sound>>, id: string, job: Promise<Sound>) {
  cache.delete(id);
  cache.set(id, job);
  [true, false].forEach((local) => {
    const old = Array.from(cache.keys()).filter((k) => isLocalTrack(k) === local);
    old.slice(0, Math.max(0, old.length - (local ? 3 : 4))).forEach((k) => cache.delete(k));
  });
}

interface Need { key: string; url?: string; total?: number }

/**
 * Kurgunun sesi. `quick`: akışta uzun ilahilerin yalnız videoda çalan bölümü iner; düzenlemede bütünü gerekir ve o inene dek bölüm çalar.
 * `ahead`: sıradaki kurgular; ekrandakinin sesi hazır olunca onlarınki de hazırlanır.
 */
export function useMusic(plan: Plan, tracks: Track[], quick = false, ahead: Plan[] = []) {
  const cache = useRef(new Map<string, Promise<Sound>>());
  const [sound, setSound] = useState<{ id: string; key: string; sound: Sound } | null>(null);
  const [error, setError] = useState('');
  const { id } = plan.music;

  const needOf = (p: Plan): Need | null => {
    const track = tracks.find((t) => t.id === p.music.id);
    if (!p.music.id) return null;
    const part = quick && track ? ilahiPart(track, p) : null;
    return part ? { key: part, url: part, total: track!.sure } : { key: p.music.id, url: track?.url };
  };
  const need = needOf(plan);
  const next = ahead.map(needOf).filter((n): n is Need => Boolean(n?.url) && n!.key !== need?.key);
  const { key = '', url, total } = need ?? {};

  const get = useCallback((n: Need): Promise<Sound> | null => {
    let job = cache.current.get(n.key);
    if (!job) {
      if (!n.url) return null;
      job = fetch(n.url).then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const from = n.total ? r.headers.get('X-Ses-Bas') : null;
        const made = await decodeSound(await r.arrayBuffer());
        return from === null ? made : { ...made, part: { from: Number(from), total: n.total! } };
      });
      job.catch(() => cache.current.delete(n.key));
    }
    keep(cache.current, n.key, job);
    return job;
  }, []);

  useEffect(() => {
    setError('');
    if (!id) { setSound(null); return; }
    let alive = true;
    const job = get({ key, url, total });
    if (!job) { setSound(null); setError('Bu müzik artık yok. Listeden başka bir müzik seçin.'); return; }
    job.then((s) => { if (alive) setSound({ id, key, sound: s }); }, () => {
      if (!alive) return;
      setSound(null); setError('Müzik yüklenemedi. Bağlantınızı kontrol edip yeniden seçin.');
    });
    return () => { alive = false; };
  }, [id, key, url, total, get]);

  /** Cihazdan seçilen ses; dosya hiçbir yere gönderilmez. */
  const addFile = useCallback(async (key: string, file: File, recorded = false) => {
    if (!recorded) await checkLength(file);
    const made = decodeFile(file, recorded);
    const s = await made;
    cache.current.set(key, made);
    return s.buffer.duration;
  }, []);
  // Bütünü inene dek elde olan bölüm yetiyorsa o çalar.
  const current = sound && sound.id === id && (sound.key === key || covers(sound.sound, plan.music.start ?? 0, plan.seconds)) ? sound.sound : null;
  const loading = Boolean(id) && !current && !error;

  // Önce ekrandakinin sesi, sonra sıradakiler; ekrandaki en son dokunulan kalır ki bellekten düşmesin.
  const nextKeys = next.map((n) => n.key).join(' ');
  useEffect(() => {
    if (loading || !nextKeys) return;
    let alive = true;
    void (async () => {
      for (const n of next) {
        if (!alive) return;
        const job = get(n);
        if (need && cache.current.has(need.key)) keep(cache.current, need.key, cache.current.get(need.key)!);
        await job?.catch(() => undefined);
      }
    })();
    return () => { alive = false; };
    // `next` her çizimde yenidir; anahtarları izlenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, nextKeys, key, get]);
  return { sound: current, loading, error, addFile };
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
    const last = Math.max(0, fullLength(sound) - plan.seconds);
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

interface PlayerOptions { cut: Cut; sound: Sound | null; start: number; draw: (t: number) => void; ready: boolean; loading: boolean }

/** Ses bu sürede gelmezse görüntü sessiz başlar; ses gelince video baştan, birlikte oynar (ms). */
const PATIENCE = 6000;

/** Önizleme oynatıcısı: saat sesten gelir, ses kapalıysa sistem saatinden. Sona gelince başa döner. */
export function usePlayer({ cut, sound, start, draw, ready, loading }: PlayerOptions) {
  const [playing, setPlaying] = useState(false);
  /** Görüntü ilk karede sesi bekliyor. */
  const [waiting, setWaiting] = useState(false);
  /** Tarayıcı sese ancak dokununca izin veriyor. */
  const [muted, setMuted] = useState(false);
  /** `bekle`: ses hazır olunca ikisi birlikte başlar. `gec`: beklenmedi, ses gelince baştan alınır. */
  const pending = useRef<'' | 'bekle' | 'gec'>('');
  const [round, setRound] = useState(0);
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

  /** İzin verilmemişse söz hiç çözülmeyebilir; en çok çeyrek saniye beklenir. */
  const wake = useCallback(() => {
    if (!ctx.current && typeof AudioContext !== 'undefined') ctx.current = new AudioContext({ sampleRate: RATE });
    return Promise.race([ctx.current?.resume().catch(() => undefined), new Promise((ok) => { setTimeout(ok, 250); })]);
  }, []);
  const free = useCallback(() => { pending.current = ''; setWaiting(false); }, []);
  const play = useCallback(async (from?: number) => {
    const at = from ?? clock.current.from;
    free();
    await wake();
    startAt(at);
    setPlaying(true);
  }, [startAt, wake, free]);
  /** Yeni kurgu: ilk karede durur, sesi hazır olunca görüntü ve ses aynı anda başlar. */
  const restart = useCallback(() => {
    silence();
    buffer.current = null;
    clock.current = { on: false, base: 0, from: 0, audio: false };
    pending.current = 'bekle';
    void wake();
    setWaiting(true); setPlaying(true); setRound((n) => n + 1);
  }, [wake]);
  useEffect(() => {
    if (!waiting) return;
    const t = window.setTimeout(() => { if (pending.current !== 'bekle') return; pending.current = 'gec'; setWaiting(false); startAt(clock.current.from); }, PATIENCE);
    return () => window.clearTimeout(t);
  }, [waiting, round, startAt]);
  const pause = useCallback(() => { free(); clock.current = { ...clock.current, from: time(), on: false }; silence(); setPlaying(false); }, [time, free]);
  const seek = useCallback((t: number) => {
    const at = Math.max(0, Math.min(length.current - 0.01, t));
    if (clock.current.on) startAt(at); else { clock.current.from = at; drawRef.current(at); }
  }, [startAt]);

  // Dokunmadan başlayan video sessizdir; ses izni ilk dokunuşta gelir ve kaldığı yerden duyulur.
  useEffect(() => {
    const a = ctx.current;
    if (!playing || !a) return;
    const touch = () => { if (a.state !== 'running' && a.state !== 'closed') void a.resume().catch(() => undefined); };
    const joined = () => {
      setMuted(a.state !== 'running');
      if (a.state === 'running' && clock.current.on && !clock.current.audio) startAt(time());
    };
    // Kaydırırken `pointerup` yerine `pointercancel` gelir; parmağın kalkması `touchend` ile yakalanır.
    const events = ['pointerup', 'touchend', 'keydown'] as const;
    a.addEventListener('statechange', joined);
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const late = window.setTimeout(joined, 400);
    return () => { a.removeEventListener('statechange', joined); events.forEach((e) => window.removeEventListener(e, touch)); window.clearTimeout(late); setMuted(false); };
  }, [playing, startAt, time]);

  // Müzik ya da kurgu değişince ses yeniden karıştırılır; çalıyorsa kaldığı yerden sürer.
  const { music } = cut.plan;
  const cuts = cut.slots.map((s) => `${s.from.toFixed(2)}${s.scene.transition === 'kesme' ? '' : '*'}`).join();
  useEffect(() => {
    if (pending.current && (loading || !ready)) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      mixFor(cut, sound, start).catch(() => null).then((b) => {
        if (!alive) return;
        buffer.current = b;
        const was = pending.current;
        if (was) { free(); startAt(was === 'gec' ? 0 : clock.current.from); } else if (clock.current.on) startAt(time());
      });
    }, pending.current ? 0 : 120);
    return () => { alive = false; window.clearTimeout(timer); };
    // `cut` her değişimde yenidir; sesi etkileyen alanlar ayrı ayrı izlenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, start, seconds, music.volume, music.sfx, music.sfx ? cuts : '', cut.plan.sign, round, loading, ready, startAt, time, free]);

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
    const hide = () => { if (document.hidden && (clock.current.on || pending.current)) pause(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); silence(); clock.current.on = false; void ctx.current?.close().catch(() => undefined); ctx.current = null; };
  }, [pause]);

  return { playing, waiting, muted, unmute: useCallback(() => setMuted(false), []), play, restart, pause, seek, time };
}
