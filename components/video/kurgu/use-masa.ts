'use client';

// Kurgu masasının durumu: geri alınabilir proje, çizim, ses karışımı ve oynatıcı.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Project, lengthOf, startsOf } from '@/lib/video/kurgu/proje';
import { pulseOf } from '@/lib/video/kurgu/sesler';
import { Song } from '@/lib/video/kurgu/muzik';
import { RATE } from '../ses';
import { Stage, StageMug, createStage } from './cizim';
import { Sounds, createSounds, mixProject } from './karisim';
import { createFrames } from './kaynak';
import type { Kit } from './uret';

const HISTORY = 80; const SAME_STEP_MS = 700;
export type Change = (next: (p: Project) => Project, tag?: string) => void;

/** Aynı `tag` ile peş peşe gelen değişiklikler (sürükleme, sürgü) tek adımda geri alınır. */
export function useProject(first: Project) {
  const [state, setState] = useState(() => ({ past: [] as Project[], now: first, future: [] as Project[] }));
  const last = useRef({ tag: '', at: 0 });
  const change = useCallback<Change>((next, tag = '') => {
    const at = Date.now(); const merge = Boolean(tag) && last.current.tag === tag && at - last.current.at < SAME_STEP_MS;
    last.current = { tag, at };
    setState((s) => {
      const now = next(s.now);
      if (now === s.now) return s;
      return { past: merge && s.past.length ? s.past : [...s.past, s.now].slice(-HISTORY), now: { ...now, updatedAt: at }, future: [] };
    });
  }, []);
  const undo = useCallback(() => { last.current.tag = ''; setState((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], future: [s.now, ...s.future] } : s)); }, []);
  const redo = useCallback(() => { last.current.tag = ''; setState((s) => (s.future.length ? { past: [...s.past, s.now], now: s.future[0], future: s.future.slice(1) } : s)); }, []);
  return { project: state.now, change, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

/** Çizim ve ses araçları; ekran kapanınca bırakılır. */
export function useKit(mugs: StageMug[], songs: Song[]) {
  const list = useRef(songs); list.current = songs;
  const [kit, setKit] = useState<Kit | null>(null);
  /** Bir görüntü ya da kupa hazır oldukça artar. */
  const [version, setVersion] = useState(0);
  const [first] = useState(mugs);
  useEffect(() => {
    let alive = true; let frame = 0;
    const ready = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (alive) setVersion((v) => v + 1); }); };
    const frames = createFrames(ready); const stage: Stage = createStage(first, ready);
    const sounds: Sounds = createSounds((id) => list.current.find((s) => s.id === id)?.url);
    setKit({ stage, frames, sounds });
    return () => { alive = false; cancelAnimationFrame(frame); stage.dispose(); frames.dispose(); };
  }, [first]);
  return { kit, version };
}

/** Sesi değiştiren her şeyin özeti: değişince karışım yenilenir. */
const soundKey = (p: Project) => { const starts = startsOf(p.clips); return JSON.stringify([lengthOf(p), p.sounds, p.clips.flatMap((c, i) => (c.kind === 'video' || c.kind === 'imza' ? [[starts[i], c.kind, c.media, c.in, c.len, c.speed, c.volume]] : [])), p.layers.flatMap((l) => (l.kind === 'video' ? [[l.at, l.media, l.in, l.len, l.speed, l.volume]] : []))]); };
const MIX_WAIT = 300;

export type Player = ReturnType<typeof usePlayer>;
export function usePlayer(p: Project, kit: Kit | null, version: number, canvas: React.RefObject<HTMLCanvasElement>, edit: string | null, cover: boolean) {
  const [playing, setPlaying] = useState(false);
  const [mixing, setMixing] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const [beatTick, setBeatTick] = useState(0);
  const total = lengthOf(p); const key = useMemo(() => soundKey(p), [p]);
  const tracks = p.sounds.filter((s) => !s.track.startsWith('efekt:')).map((s) => s.track).join('|');
  // Ritim yalnız sesler ya da süre değişince yenilenir: çizim önbelleği buna bağlı.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pulse = useMemo(() => pulseOf(p, (t) => kit?.sounds.rhythmOf(t) ?? null), [p.sounds, total, kit, beatTick]);

  const live = useRef({ p, pulse, edit, cover, total }); live.current = { p, pulse, edit, cover, total };
  const ctx = useRef<AudioContext | null>(null); const node = useRef<AudioBufferSourceNode | null>(null); const buffer = useRef<AudioBuffer | null>(null);
  const clock = useRef({ on: false, base: 0, from: 0, audio: false });
  const listeners = useRef(new Set<(t: number) => void>());
  const mixed = useRef<Promise<void>>(Promise.resolve());

  const time = useCallback(() => {
    const c = clock.current;
    if (!c.on) return Math.min(c.from, live.current.total);
    const now = c.audio && ctx.current ? ctx.current.currentTime - (ctx.current.outputLatency || 0) : performance.now() / 1000;
    return Math.min(live.current.total, Math.max(0, now - c.base + c.from));
  }, []);
  const paint = useCallback((t: number) => {
    const l = live.current;
    if (!kit || !canvas.current) return;
    kit.frames.sync(l.p, l.cover && l.p.cover ? l.p.cover.t : t, clock.current.on); kit.stage.warm(l.p, l.cover && l.p.cover ? l.p.cover.t : t);
    if (l.cover && l.p.cover) kit.stage.cover(canvas.current, l.p, kit.frames, l.pulse); else kit.stage.render(canvas.current, l.p, t, kit.frames, l.pulse, clock.current.on ? null : l.edit);
    listeners.current.forEach((f) => f(t));
  }, [kit, canvas]);

  const silence = () => { try { node.current?.stop(); } catch { /* başlamamış olabilir */ } node.current?.disconnect(); node.current = null; };
  const startAt = useCallback((from: number) => {
    silence();
    const a = ctx.current; const audio = Boolean(a && a.state === 'running');
    if (a && audio && buffer.current && from < buffer.current.duration - 0.02) {
      const n = a.createBufferSource(); n.buffer = buffer.current; n.connect(a.destination); n.start(0, from); node.current = n;
    }
    clock.current = { on: true, from, audio, base: audio ? a!.currentTime : performance.now() / 1000 };
  }, []);
  const pause = useCallback(() => { const t = time(); clock.current = { ...clock.current, from: t, on: false }; silence(); kit?.frames.pause(); setPlaying(false); setWaiting(false); }, [time, kit]);
  const turn = useRef(0);
  const play = useCallback(async (from?: number) => {
    if (!kit) return;
    const mine = (turn.current += 1);
    if (!ctx.current && typeof AudioContext !== 'undefined') ctx.current = new AudioContext({ sampleRate: RATE });
    const at = from ?? (time() >= live.current.total - 0.05 ? 0 : time());
    clock.current = { ...clock.current, on: false, from: at }; paint(at);
    setPlaying(true); setWaiting(true);
    // Görüntü ve ses birlikte başlar; biri gecikirse en çok altı saniye beklenir.
    const limit = (job: Promise<unknown>, ms: number) => Promise.race([job.catch(() => undefined), new Promise((ok) => { setTimeout(ok, ms); })]);
    await Promise.all([limit(ctx.current?.resume() ?? Promise.resolve(), 300), limit(mixed.current, 6000), limit(kit.stage.settle(live.current.p, at), 6000)]);
    if (turn.current !== mine) return;
    setWaiting(false); startAt(at);
  }, [kit, paint, startAt, time]);
  const stop = useCallback(() => { turn.current += 1; pause(); }, [pause]);
  const seek = useCallback((t: number) => {
    const at = Math.max(0, Math.min(live.current.total, t));
    if (clock.current.on) startAt(at); else { clock.current.from = at; paint(at); }
  }, [paint, startAt]);
  const listen = useCallback((f: (t: number) => void) => { listeners.current.add(f); return () => { listeners.current.delete(f); }; }, []);

  // Ses karışımı arkada yenilenir; çalarken hazır olan yeni karışım kaldığı yerden sürer.
  useEffect(() => {
    if (!kit) return;
    let alive = true; setMixing(true);
    const job = new Promise<void>((ok) => {
      const run = async () => {
        if (!alive) { ok(); return; }
        try {
          const { audio, failed: bad } = await mixProject(live.current.p, kit.sounds);
          if (!alive) return;
          buffer.current = audio; setFailed(bad); setMixing(false); setBeatTick((n) => n + 1);
          if (clock.current.on) startAt(time());
        } catch (e) { console.error('[kurgu] ses', e); if (alive) setMixing(false); } finally { ok(); }
      };
      window.setTimeout(() => void run(), MIX_WAIT);
    });
    mixed.current = job;
    kit.sounds.keep(tracks.split('|'));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kit, key, startAt, time]);

  // Dururken her değişiklikte, oynarken her karede çizilir.
  useEffect(() => { if (!clock.current.on) paint(time()); }, [paint, time, p, pulse, edit, cover, version]);
  useEffect(() => {
    if (!playing || waiting) return;
    let frame = 0;
    const tick = () => {
      const t = time();
      if (t >= live.current.total - 0.001) { pause(); clock.current.from = live.current.total; paint(live.current.total); return; }
      paint(t); frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, waiting, paint, pause, time]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); silence(); void ctx.current?.close().catch(() => undefined); ctx.current = null; };
  }, [stop]);

  return { playing, waiting, mixing, failed, total, pulse, time, play, stop, seek, listen, paint };
}
