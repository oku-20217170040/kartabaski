// Videonun sesi: parçayı çözme, ritmini bulma, seçilen bölümü geçiş sesleriyle karıştırma.
import { CLINK, NOTES, SECOND } from '@/lib/video/imza';
import { Rhythm, analyze, downmix, loopRhythm, sliceRhythm } from '@/lib/video/ritim';

export const RATE = 48000;
/** Kullanıcının yükleyebileceği en uzun parça (saniye). */
export const MAX_TRACK_SECONDS = 720;
export const MAX_TRACK_BYTES = 25 * 1024 * 1024;
/** Videodan yalnız ses okunur; dosyanın tamamı belleğe alınmaz. */
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
export const isVideoFile = (f: Pick<File, 'type' | 'name'>) => f.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(f.name);

/** Geçiş ve patlama seslerinin hışırtısı; her seferinde aynıdır. */
export function noiseBuffer(ctx: BaseAudioContext, seconds = 0.7): AudioBuffer {
  const noise = ctx.createBuffer(1, Math.ceil(RATE * seconds), RATE);
  const d = noise.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < d.length; i += 1) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
  return noise;
}

const TOO_LONG = 'Ses en fazla 12 dakika olabilir.';

/** `part`: parçanın yalnız bir bölümü indirildiyse o bölümün parçadaki yeri ve parçanın bütün süresi. */
export interface Sound { buffer: AudioBuffer; rhythm: Rhythm; part?: { from: number; total: number } }
/** Parçanın bütün süresi. */
export const fullLength = (s: Sound) => s.part?.total ?? s.buffer.duration;
/** İstenen bölüm eldeki seste var mı? */
export const covers = (s: Sound, start: number, seconds: number) => !s.part || (start >= s.part.from && start + seconds <= s.part.from + s.buffer.duration + 0.5);

/** Uzun dosya çözülmeden geri çevrilir (çözülünce gigabaytlar tutar). Süresi okunamayan dosya `decodeSound`a kalır. */
export async function checkLength(file: File): Promise<void> {
  const url = URL.createObjectURL(file);
  try {
    const seconds = await new Promise<number>((ok) => {
      const el = new Audio();
      el.preload = 'metadata';
      el.onloadedmetadata = () => ok(el.duration);
      el.onerror = () => ok(0);
      setTimeout(() => ok(0), 4000);
      el.src = url;
    });
    if (Number.isFinite(seconds) && seconds > MAX_TRACK_SECONDS) throw new Error(TOO_LONG);
  } finally { URL.revokeObjectURL(url); }
}

/** Videonun ses parçasını çözer; tarayıcı parça parça okuyamıyorsa dosyanın tamamı denenir. */
export async function decodeFile(file: File, recorded = false): Promise<Sound> {
  if (recorded || !isVideoFile(file)) return decodeSound(await file.arrayBuffer(), recorded);
  const { ALL_FORMATS, AudioBufferSink, BlobSource, Input } = await import('mediabunny');
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new Error('Bu videoda ses yok.');
    if (!(await track.canDecode())) return await decodeSound(await file.arrayBuffer());
    const from = await track.getFirstTimestamp(); const seconds = (await track.computeDuration()) - from;
    if (seconds > MAX_TRACK_SECONDS) throw new Error(TOO_LONG);
    // Tek tek gelen parçalar tek bir ses olarak, stüdyonun örnek hızında birleştirilir.
    const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(seconds * RATE)), RATE);
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
      const src = ctx.createBufferSource(); src.buffer = buffer;
      src.connect(ctx.destination); src.start(Math.max(0, timestamp - from));
    }
    return await measured(await ctx.startRendering());
  } finally { input.dispose(); }
}

export async function decodeSound(bytes: ArrayBuffer, recorded = false): Promise<Sound> {
  return measured(await new OfflineAudioContext(2, 1, RATE).decodeAudioData(bytes), recorded);
}

/** Bundan kısa ses (alkış, "hop", kapı gıcırtısı) aralıklı tekrarlansın diye sonuna sessizlik eklenir. */
const SHORT = 1.6;

/** Mikrofon kaydı: baştaki ve sondaki sessizlik atılır, kısık ses yükseltilir. */
function tidy(buffer: AudioBuffer): AudioBuffer {
  const data = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  let top = 0;
  data.forEach((d) => { for (let i = 0; i < d.length; i += 1) top = Math.max(top, Math.abs(d[i])); });
  if (top < 0.004) return buffer;
  const loud = (i: number) => data.some((d) => Math.abs(d[i]) > top * 0.06);
  let a = 0; let b = buffer.length - 1;
  while (a < b && !loud(a)) a += 1;
  while (b > a && !loud(b)) b -= 1;
  a = Math.max(0, a - Math.round(buffer.sampleRate * 0.12)); b = Math.min(buffer.length, b + Math.round(buffer.sampleRate * 0.35));
  const out = new AudioBuffer({ length: Math.max(1, b - a), numberOfChannels: data.length, sampleRate: buffer.sampleRate });
  const gain = Math.min(12, 0.9 / top);
  data.forEach((d, c) => out.copyToChannel(d.slice(a, b).map((v) => v * gain), c));
  return out;
}

function padded(buffer: AudioBuffer): AudioBuffer {
  if (buffer.duration >= SHORT) return buffer;
  const out = new AudioBuffer({ length: Math.ceil(SHORT * buffer.sampleRate), numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate });
  for (let c = 0; c < buffer.numberOfChannels; c += 1) out.copyToChannel(buffer.getChannelData(c), c);
  return out;
}

async function measured(raw: AudioBuffer, recorded = false): Promise<Sound> {
  if (raw.duration < 0.08) throw new Error('Bu ses dosyası çok kısa.');
  const buffer = padded(recorded ? tidy(raw) : raw);
  if (buffer.duration > MAX_TRACK_SECONDS) throw new Error(TOO_LONG);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  // Ağır hesaptan önce ekran bir kez yenilensin.
  await new Promise((ok) => { setTimeout(ok, 0); });
  const rhythm = analyze(downmix(channels, 4), RATE / 4);
  if (rhythm.level < 0.0008) throw new Error('Bu seste duyulan bir şey yok. Mikrofona biraz daha yakın deneyin.');
  return { buffer, rhythm };
}

/** Videoya düşen bölümün ritmi (zamanlar videonun başından). */
export const rhythmFor = (sound: Sound, start: number, seconds: number): Rhythm => {
  const at = Math.max(0, start - (sound.part?.from ?? 0));
  return sliceRhythm(loopRhythm(sound.rhythm, at + seconds), at, seconds);
};

/** Dalga formu için `count` sütunluk ses gücü. */
export function peaks(r: Rhythm, count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const a = Math.floor((i / count) * r.energy.length); const b = Math.max(a + 1, Math.floor(((i + 1) / count) * r.energy.length));
    let top = 0;
    for (let k = a; k < b; k += 1) top = Math.max(top, r.energy[k] ?? 0);
    return top;
  });
}

export function whoosh(ctx: OfflineAudioContext, noise: AudioBuffer, at: number, volume: number) {
  const src = ctx.createBufferSource(); src.buffer = noise;
  const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 0.9;
  const from = Math.max(0, at - 0.24);
  band.frequency.setValueAtTime(320, from);
  band.frequency.exponentialRampToValueAtTime(3400, at + 0.02);
  band.frequency.exponentialRampToValueAtTime(500, at + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, from);
  gain.gain.exponentialRampToValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start(from, 0, 0.6);
}

/** KAR-TA sesi: porselen "tın" ve üstünde kısa bir nota. */
export function chime(ctx: OfflineAudioContext, at: number, note: number, volume: number) {
  // Porselenin uyumsuz üst sesleri çabuk söner, nota kalır.
  const parts: [ratio: number, gain: number, seconds: number][] = [[1, 0.5, 1.1], [2, 0.16, 0.6], [2.76, 0.2, 0.22], [5.4, 0.16, 0.12], [8.93, 0.1, 0.06]];
  for (const [ratio, level, seconds] of parts) {
    const osc = ctx.createOscillator(); osc.frequency.value = note * ratio;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level * volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at); osc.stop(at + seconds + 0.02);
  }
}

/**
 * Videonun bitmiş sesi; duyulacak hiçbir şey yoksa null. `cuts` geçişlerin, `sign` KAR-TA imzasının saniyesidir;
 * imzada müzik kısılır ki iki nota her şarkıda aynı duyulsun.
 */
export async function mixSound(sound: Sound | null, o: { start: number; seconds: number; volume: number; cuts: number[]; sign?: number }): Promise<AudioBuffer | null> {
  if (!sound && !o.cuts.length && o.sign === undefined) return null;
  const ctx = new OfflineAudioContext(2, Math.ceil(o.seconds * RATE), RATE);
  if (sound && o.volume > 0) {
    const src = ctx.createBufferSource();
    src.buffer = sound.buffer;
    // Ses imzaya kadar yetiyorsa baştan başlamaz: söz bitince video da biter.
    src.loop = !sound.part && sound.buffer.duration < (o.sign ?? o.seconds) - 0.4;
    const gain = ctx.createGain();
    const fade = Math.min(1.1, o.seconds * 0.12);
    gain.gain.setValueAtTime(0, 0);
    gain.gain.linearRampToValueAtTime(o.volume, 0.04);
    if (o.sign !== undefined) {
      const hit = o.sign + CLINK;
      gain.gain.setValueAtTime(o.volume, hit - 0.16);
      gain.gain.linearRampToValueAtTime(o.volume * 0.22, hit);
      gain.gain.setValueAtTime(o.volume * 0.22, Math.max(hit, o.seconds - fade));
    } else gain.gain.setValueAtTime(o.volume, o.seconds - fade);
    gain.gain.linearRampToValueAtTime(0, o.seconds);
    src.connect(gain).connect(ctx.destination);
    src.start(0, Math.max(0, o.start - (sound.part?.from ?? 0)) % sound.buffer.duration);
  }
  if (o.cuts.length) {
    const noise = noiseBuffer(ctx);
    o.cuts.forEach((at) => whoosh(ctx, noise, Math.max(0.25, at), 0.3));
  }
  if (o.sign !== undefined) {
    chime(ctx, 0.02, NOTES.kar, 0.35);
    chime(ctx, o.sign + CLINK, NOTES.kar, 0.75);
    chime(ctx, o.sign + CLINK + SECOND, NOTES.ta, 0.85);
  }
  return ctx.startRendering();
}
