// Kurguyu dosyaya çevirir. Tarayıcı destekliyorsa kare kare MP4 (H.264 + AAC); desteklemiyorsa ekran kaydı gibi gerçek zamanlı.
import { photosOf } from '@/lib/video/model';
import { photoOf, readyPhoto } from './resim';
import { RATIOS } from '@/lib/video/model';
import type { Cut, Engine } from './motor';

export const FPS = 30;
export const QUALITIES = { hizli: { label: 'Hızlı', side: 720 }, yuksek: { label: 'Yüksek', side: 1080 } } as const;
export type Quality = keyof typeof QUALITIES;

/** Kare kare üretilen herhangi bir video: stüdyo ve kurgu masası aynı yolu kullanır. */
export interface Production {
  width: number; height: number; seconds: number; bitrate: number; audio: AudioBuffer | null; signal: AbortSignal; onProgress: (part: number) => void;
  /** `exact`: karenin görüntüleri tam o ana getirilir (beklenebilir). */
  draw: (canvas: HTMLCanvasElement, t: number, exact: boolean) => void | Promise<void>;
  live?: boolean;
}

export interface RecordOptions { engine: Engine; cut: Cut; audio: AudioBuffer | null; quality: Quality; signal: AbortSignal; onProgress: (part: number) => void; /** Kodlayıcı hata verdiyse ekran kaydı yolu denenir. */ live?: boolean }
export interface Recording { blob: Blob; type: 'video/mp4' | 'video/webm'; width: number; height: number; seconds: number }

/** İletisi kullanıcıya olduğu gibi gösterilir. */
export class RecordError extends Error {}

const stopped = () => new DOMException('Durduruldu', 'AbortError');

export function videoSize(cut: Cut, quality: Quality) {
  const { w, h } = RATIOS[cut.plan.ratio];
  const k = QUALITIES[quality].side / Math.min(w, h);
  const even = (n: number) => Math.round((n * k) / 2) * 2;
  return { width: even(w), height: even(h) };
}

export async function recordVideo(o: RecordOptions): Promise<Recording> {
  const grounds = photosOf(o.cut.plan);
  const masa = Boolean(o.cut.plan.hikaye);
  await Promise.all(grounds.map((g) => readyPhoto(g, masa)));
  if (grounds.some((g) => !photoOf(g, masa))) throw new RecordError('Zemin fotoğrafı inmedi. Bağlantınızı kontrol edip yeniden deneyin.');
  const { width, height } = videoSize(o.cut, o.quality);
  try {
    return await produce({
      width, height, seconds: o.cut.plan.seconds, bitrate: bitrateFor(width, height), audio: o.audio, signal: o.signal, onProgress: o.onProgress, live: o.live,
      draw: (canvas, t, exact) => { o.engine.exact(exact); o.engine.render(canvas, o.cut, t); },
    });
  } finally { o.engine.exact(false); }
}

export const bitrateFor = (width: number, height: number) => Math.round(width * height * 30 * 0.13);

/** Tarayıcı destekliyorsa kare kare MP4, desteklemiyorsa gerçek zamanlı kayıt. */
export async function produce(o: Production): Promise<Recording> {
  let lock: { release: () => Promise<void> } | null = null;
  // Telefon ekranı kapanırsa üretim durur.
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* izin verilmezse önemli değil */ }
  try {
    const mb = await import('mediabunny');
    if (!o.live && 'VideoEncoder' in window && await mb.canEncodeVideo('avc', { width: o.width, height: o.height })) return await encode(mb, o);
    return await realtime(o);
  } finally {
    void lock?.release().catch(() => undefined);
  }
}

async function encode(mb: typeof import('mediabunny'), o: Production): Promise<Recording> {
  const { width, height, bitrate } = o;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  canvas.getContext('2d', { alpha: false });
  const { seconds } = o;
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate });
  output.addVideoTrack(video, { frameRate: FPS });
  let audio: InstanceType<typeof mb.AudioBufferSource> | null = null;
  if (o.audio) {
    if (!await mb.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: o.audio.sampleRate })) (await import('@mediabunny/aac-encoder')).registerAacEncoder();
    audio = new mb.AudioBufferSource({ codec: 'aac', bitrate: 160_000 });
    output.addAudioTrack(audio);
  }
  try {
    await output.start();
    if (audio && o.audio) { await audio.add(o.audio); audio.close(); }
    const frames = Math.round(seconds * FPS);
    let pause = performance.now();
    for (let i = 0; i < frames; i += 1) {
      if (o.signal.aborted) throw stopped();
      await o.draw(canvas, i / FPS, true);
      await video.add(i / FPS, 1 / FPS);
      if (performance.now() - pause > 60) {
        o.onProgress((i + 1) / frames);
        // Arka sekmede zamanlayıcı kısılır; ileti kanalı kısılmaz.
        await new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
        pause = performance.now();
      }
    }
    video.close();
    await output.finalize();
  } catch (e) {
    await output.cancel().catch(() => undefined);
    throw e;
  }
  o.onProgress(1);
  return { blob: new Blob([target.buffer!], { type: 'video/mp4' }), type: 'video/mp4', width, height, seconds };
}

async function realtime(o: Production): Promise<Recording> {
  const { width, height, bitrate } = o;
  const type = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
  if (!type) throw new RecordError('Tarayıcınız video oluşturmayı desteklemiyor. Güncel Chrome, Edge ya da Safari ile deneyin.');
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  await o.draw(canvas, 0, true);
  const stream = canvas.captureStream(FPS);
  const ctx = new AudioContext();
  // Ses izni beklenirken söz hiç çözülmeyebilir.
  await Promise.race([ctx.resume().catch(() => undefined), new Promise((ok) => { setTimeout(ok, 1500); })]);
  if (ctx.state !== 'running' || o.signal.aborted) {
    void ctx.close();
    throw o.signal.aborted ? stopped() : new RecordError('Tarayıcı sese izin vermedi. "Yeniden dene" düğmesine dokunun.');
  }
  const src = ctx.createBufferSource();
  if (o.audio) {
    const out = ctx.createMediaStreamDestination();
    src.buffer = o.audio; src.connect(out);
    out.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const done = new Promise<void>((ok, no) => { recorder.onstop = () => ok(); recorder.onerror = () => no(new Error('Video kaydedilemedi.')); });
  const { seconds } = o;
  try {
    recorder.start(500);
    const t0 = ctx.currentTime;
    if (o.audio) src.start(t0);
    await new Promise<void>((ok, no) => {
      const tick = () => {
        const t = ctx.currentTime - t0;
        if (o.signal.aborted) { no(stopped()); return; }
        if (document.hidden) { no(new RecordError('Ekrandan ayrıldığınız için video yarım kaldı. Yeniden deneyin ve bu ekranı açık tutun.')); return; }
        if (t >= seconds) { ok(); return; }
        void o.draw(canvas, t, false);
        o.onProgress(t / seconds);
        requestAnimationFrame(tick);
      };
      // Gizli sekmede kare çizilmez; kayıt donmuş görüntüyle sürmesin.
      document.addEventListener('visibilitychange', () => { if (document.hidden) tick(); }, { once: true, signal: o.signal });
      tick();
    });
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    await done.catch(() => undefined);
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  }
  const kind = type.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
  return { blob: new Blob(parts, { type: kind }), type: kind, width, height, seconds };
}
