// Projenin sesi: müzik, kayıt, efekt ve videoların kendi sesi tek parçada karışır. Önizleme ile dosyanın sesi aynıdır.
import { CLINK, NOTES, SECOND } from '@/lib/video/imza';
import type { Rhythm } from '@/lib/video/ritim';
import { Project, lengthOf, startsOf } from '@/lib/video/kurgu/proje';
import type { SoundEffectId } from '@/lib/video/kurgu/sesler';
import { SOUND_EFFECTS } from '@/lib/video/kurgu/sesler';
import { RATE, Sound, chime, decodeFile, decodeSound, noiseBuffer, whoosh } from '../ses';
import { getMedia } from './depo';
import { rangeAudio } from './kaynak';

type Ctx = OfflineAudioContext;
/** Tek ses: sıklığı ve gücü zamanla değişen bir dalga. */
function tone(ctx: Ctx, type: OscillatorType, from: number, to: number, at: number, len: number, volume: number) {
  const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len + 0.02);
}
/** Süzülmüş hışırtı. */
function hiss(ctx: Ctx, type: BiquadFilterType, from: number, to: number, at: number, len: number, volume: number, rise = false) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuffer(ctx, len + 0.1);
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = 0.8; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  const g = ctx.createGain(); g.gain.setValueAtTime(rise ? 0.0001 : volume, at); g.gain.exponentialRampToValueAtTime(rise ? volume : 0.0001, at + len);
  s.connect(f).connect(g).connect(ctx.destination); s.start(at, 0, len);
}
const EFFECTS: Record<SoundEffectId, (c: Ctx) => void> = {
  vinn: (c) => whoosh(c, noiseBuffer(c), 0.26, 0.6),
  pop: (c) => tone(c, 'sine', 320, 950, 0, 0.09, 0.7),
  tin: (c) => chime(c, 0, NOTES.ta, 0.9),
  tokus: (c) => { chime(c, 0, NOTES.kar, 0.9); chime(c, 0.06, NOTES.kar * 1.5, 0.4); },
  vurus: (c) => { tone(c, 'sine', 130, 32, 0, 1.1, 0.95); hiss(c, 'lowpass', 900, 60, 0, 0.25, 0.5); },
  yuksel: (c) => { hiss(c, 'bandpass', 250, 6500, 0, 1.75, 0.5, true); tone(c, 'sawtooth', 110, 880, 0, 1.75, 0.06); },
  deklansor: (c) => { hiss(c, 'highpass', 2500, 5000, 0, 0.035, 0.7); hiss(c, 'highpass', 1800, 4000, 0.1, 0.05, 0.6); },
  tik: (c) => tone(c, 'square', 1900, 900, 0, 0.03, 0.25),
  pirilti: (c) => [1, 1.25, 1.5, 2, 2.5].forEach((k, i) => chime(c, i * 0.07, NOTES.ta * k, 0.28)),
  kalp: (c) => { tone(c, 'sine', 75, 42, 0, 0.17, 0.95); tone(c, 'sine', 62, 38, 0.24, 0.2, 0.75); },
  trampet: (c) => { for (let i = 0; i < 26; i += 1) hiss(c, 'bandpass', 1900, 1500, i * 0.05, 0.05, 0.12 + i * 0.012); hiss(c, 'highpass', 5000, 3000, 1.32, 0.26, 0.6); },
  zil: (c) => { hiss(c, 'highpass', 7000, 5200, 0, 1.35, 0.45); tone(c, 'square', 3150, 3100, 0, 0.6, 0.02); },
  dusus: (c) => tone(c, 'triangle', 1250, 110, 0, 0.75, 0.5),
  isin: (c) => tone(c, 'sawtooth', 1700, 160, 0, 0.32, 0.25),
  alkis: (c) => { for (let i = 0; i < 90; i += 1) { const x = Math.sin(i * 91.7) * 43758.5; const r = x - Math.floor(x); hiss(c, 'bandpass', 1100 + r * 1300, 1000, (i / 90) * 1.95 * (0.7 + 0.3 * r), 0.045, 0.3 * (1 - i / 130)); } },
  daktilo: (c) => [0, 0.13, 0.24, 0.4, 0.5, 0.66, 0.77, 0.93].forEach((t, i) => { hiss(c, 'bandpass', 2600 + (i % 3) * 400, 1800, t, 0.03, 0.55); tone(c, 'square', 420, 200, t, 0.02, 0.12); }),
  dogru: (c) => { tone(c, 'triangle', 660, 660, 0, 0.16, 0.45); tone(c, 'triangle', 990, 990, 0.14, 0.34, 0.5); },
  hop: (c) => tone(c, 'sine', 210, 640, 0, 0.26, 0.7),
};
async function synth(id: SoundEffectId): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(SOUND_EFFECTS[id].sure * RATE), RATE);
  EFFECTS[id](ctx);
  return ctx.startRendering();
}

/** Çözülen sesler: müzikler, kayıtlar, efektler ve videoların kullanılan bölümleri. */
export function createSounds(urlOf: (track: string) => string | undefined) {
  const songs = new Map<string, Promise<Sound>>(); const ready = new Map<string, Sound>();
  const effects = new Map<string, Promise<AudioBuffer>>();
  const films = new Map<string, { from: number; to: number; buffer: Promise<AudioBuffer | null> }>();

  const song = (track: string): Promise<Sound> => {
    const had = songs.get(track);
    if (had) return had;
    const job = (async () => {
      if (track.startsWith('medya:')) {
        const file = await getMedia(track.slice(6));
        if (!file) throw new Error('Bu ses bu cihazda bulunamadı.');
        return decodeFile(file, file.name.startsWith('kayit-'));
      }
      const url = urlOf(track);
      if (!url) throw new Error('Bu müzik artık listede yok.');
      const res = await fetch(url);
      if (!res.ok) throw new Error('Müzik inmedi. Bağlantınızı kontrol edin.');
      return decodeSound(await res.arrayBuffer());
    })();
    songs.set(track, job);
    job.then((s) => ready.set(track, s), () => songs.delete(track));
    return job;
  };
  const film = (id: string, from: number, to: number) => {
    const had = films.get(id);
    if (had && had.from <= from + 0.01 && had.to >= to - 0.01) return had;
    const next = { from: Math.max(0, Math.min(from, had?.from ?? from) - 0.5), to: Math.max(to, had?.to ?? to) + 0.5, buffer: Promise.resolve<AudioBuffer | null>(null) };
    next.buffer = getMedia(id).then((f) => (f ? rangeAudio(f, next.from, next.to) : null)).catch(() => null);
    films.set(id, next);
    return next;
  };
  return {
    song, film,
    effect: (id: SoundEffectId) => { let e = effects.get(id); if (!e) { e = synth(id); effects.set(id, e); } return e; },
    rhythmOf: (track: string): Rhythm | null => ready.get(track)?.rhythm ?? null,
    /** Projede artık geçmeyen parçalar bellekten çıkar; son dinlenen ikisi kalır. */
    keep(tracks: string[]) {
      const idle = Array.from(songs.keys()).filter((k) => !tracks.includes(k));
      idle.slice(0, Math.max(0, idle.length - 2)).forEach((k) => { songs.delete(k); ready.delete(k); });
    },
  };
}
export type Sounds = ReturnType<typeof createSounds>;

/** Bitmiş ses. Çözülemeyen parça atlanır ve adı `failed` ile döner. */
export async function mixProject(p: Project, sounds: Sounds): Promise<{ audio: AudioBuffer | null; failed: string[] }> {
  const total = lengthOf(p); const starts = startsOf(p.clips); const failed: string[] = [];
  const films = [
    ...p.clips.flatMap((c, i) => (c.kind === 'video' && c.media && c.volume > 0 ? [{ media: c.media, at: starts[i], in: c.in, len: c.len, speed: c.speed, volume: c.volume }] : [])),
    ...p.layers.flatMap((l) => (l.kind === 'video' && l.media && (l.volume ?? 1) > 0 ? [{ media: l.media, at: l.at, in: l.in ?? 0, len: l.len, speed: l.speed ?? 1, volume: l.volume ?? 1 }] : [])),
  ];
  const signs = p.clips.flatMap((c, i) => (c.kind === 'imza' ? [starts[i]] : []));
  if (!films.length && !p.sounds.length && !signs.length) return { audio: null, failed };
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * RATE)), RATE);
  // Bütün sesler toplanınca patlamasın.
  const master = ctx.createDynamicsCompressor(); master.threshold.value = -3; master.knee.value = 3; master.ratio.value = 12; master.attack.value = 0.002; master.release.value = 0.12;
  master.connect(ctx.destination);
  const talks = p.sounds.filter((s) => s.kind === 'kayit');

  await Promise.all([
    ...films.map(async (f) => {
      const part = sounds.film(f.media, f.in, f.in + f.len * f.speed); const buffer = await part.buffer;
      if (!buffer) return;
      const src = ctx.createBufferSource(); src.buffer = buffer; src.playbackRate.value = f.speed;
      const g = ctx.createGain(); const end = f.at + f.len;
      // Kesim yerinde "çıt" sesi olmasın.
      g.gain.setValueAtTime(0, f.at); g.gain.linearRampToValueAtTime(f.volume, f.at + 0.02); g.gain.setValueAtTime(f.volume, Math.max(f.at + 0.02, end - 0.03)); g.gain.linearRampToValueAtTime(0, end);
      src.connect(g).connect(master); src.start(f.at, Math.max(0, f.in - part.from), f.len * f.speed);
    }),
    ...p.sounds.map(async (s) => {
      if (s.at >= total || s.volume <= 0) return;
      let buffer: AudioBuffer;
      try { buffer = s.track.startsWith('efekt:') ? await sounds.effect(s.track.slice(6) as SoundEffectId) : (await sounds.song(s.track)).buffer; } catch { failed.push(s.name); return; }
      const src = ctx.createBufferSource(); src.buffer = buffer;
      const g = ctx.createGain(); const end = Math.min(total, s.at + s.len); const fadeIn = Math.max(0.01, Math.min(s.fadeIn, (end - s.at) / 2)); const fadeOut = Math.max(0.02, Math.min(s.fadeOut, (end - s.at) / 2));
      g.gain.setValueAtTime(0, s.at); g.gain.linearRampToValueAtTime(s.volume, s.at + fadeIn); g.gain.setValueAtTime(s.volume, Math.max(s.at + fadeIn, end - fadeOut)); g.gain.linearRampToValueAtTime(0, end);
      let out: AudioNode = src.connect(g);
      if (s.kind === 'muzik') {
        // Konuşma kaydı sürerken ve KAR-TA imzasında müzik kendiliğinden kısılır.
        const duck = ctx.createGain(); duck.gain.setValueAtTime(1, 0);
        const quiet = [...talks.map((k) => [k.at, k.at + k.len, 0.32] as const), ...signs.map((x) => [x + CLINK, total, 0.22] as const)].sort((a, b) => a[0] - b[0]);
        let after = 0;
        quiet.forEach(([a, b, level]) => {
          const from = Math.max(after, a - 0.2);
          duck.gain.setValueAtTime(1, from); duck.gain.linearRampToValueAtTime(level, from + 0.2);
          after = Math.max(from + 0.25, b); duck.gain.setValueAtTime(level, after); after += 0.35; duck.gain.linearRampToValueAtTime(1, after);
        });
        out = out.connect(duck);
      }
      out.connect(master);
      src.start(s.at, Math.min(s.in, Math.max(0, buffer.duration - 0.01)), Math.min(s.len, end - s.at));
    }),
  ]);
  signs.forEach((x) => { chime(ctx, x + CLINK, NOTES.kar, 0.75); chime(ctx, x + CLINK + SECOND, NOTES.ta, 0.85); });
  return { audio: await ctx.startRendering(), failed };
}
