// Müzik çözümlemesi: tempo, vuruş anları, ses gücü ve en hareketli yer. Saf matematik (testli).

export interface Rhythm {
  bpm: number;
  /** Vuruşların saniyeleri; `bars` ölçü başlarıdır. */
  beats: number[];
  bars: number[];
  /** Ses gücü 0–1, saniyede `ENV_RATE` örnek. */
  energy: Float32Array;
  seconds: number;
}

export const ENV_RATE = 30;
const HOP = 128;

/** Müzik yokken kullanılan sabit tempo. */
export function steadyRhythm(seconds: number, bpm = 112): Rhythm {
  const step = 60 / bpm;
  const beats = Array.from({ length: Math.ceil(seconds / step) + 1 }, (_, i) => i * step);
  return {
    bpm, beats, bars: beats.filter((_, i) => i % 4 === 0), seconds,
    energy: new Float32Array(Math.ceil(seconds * ENV_RATE) + 1).fill(0.5),
  };
}

/** Kanalları tek kanala indirip örnek hızını `factor` kat düşürür (blok ortalaması). */
export function downmix(channels: Float32Array[], factor: number): Float32Array {
  const out = new Float32Array(Math.floor(channels[0].length / factor));
  for (let i = 0; i < out.length; i += 1) {
    let sum = 0;
    for (const ch of channels) for (let k = 0; k < factor; k += 1) sum += ch[i * factor + k];
    out[i] = sum / (factor * channels.length);
  }
  return out;
}

/** Tek kanallı sesten (≈11 kHz) tempo ve vuruşlar. */
export function analyze(mono: Float32Array, rate: number): Rhythm {
  const seconds = mono.length / rate;
  const frames = Math.floor(mono.length / HOP);
  const fps = rate / HOP;
  if (frames < fps * 4) return steadyRhythm(Math.max(1, seconds));

  // Bas (davul) ve tizdeki ani artışlar vuruşu ele verir.
  const low = new Float32Array(frames);
  const high = new Float32Array(frames);
  const all = new Float32Array(frames);
  const k = 1 - Math.exp((-2 * Math.PI * 150) / rate);
  let lp = 0;
  for (let f = 0; f < frames; f += 1) {
    let l = 0; let h = 0; let a = 0;
    for (let i = f * HOP; i < (f + 1) * HOP; i += 1) {
      lp += k * (mono[i] - lp);
      const rest = mono[i] - lp;
      l += lp * lp; h += rest * rest; a += mono[i] * mono[i];
    }
    low[f] = Math.log1p(1000 * Math.sqrt(l / HOP));
    high[f] = Math.log1p(1000 * Math.sqrt(h / HOP));
    all[f] = Math.sqrt(a / HOP);
  }
  const onset = new Float32Array(frames);
  for (let f = 1; f < frames; f += 1) onset[f] = Math.max(0, low[f] - low[f - 1]) + 0.6 * Math.max(0, high[f] - high[f - 1]);
  // Yerel ortalama çıkarılır, ölçek eşitlenir.
  const half = Math.round(fps * 0.4);
  let sum = 0;
  const flat = new Float32Array(frames);
  for (let f = -half; f < frames; f += 1) {
    if (f + half < frames) sum += onset[f + half];
    if (f - half - 1 >= 0) sum -= onset[f - half - 1];
    if (f >= 0) flat[f] = Math.max(0, onset[f] - sum / (2 * half + 1));
  }
  let power = 0;
  flat.forEach((v) => { power += v * v; });
  const scale = Math.sqrt(power / frames);
  if (!(scale > 1e-6)) return { ...steadyRhythm(seconds), energy: envelope(all, fps, seconds) };
  for (let f = 0; f < frames; f += 1) flat[f] /= scale;

  // Tempo: özilinti, 60–180 arası, 112 çevresi biraz ayrıcalıklı.
  const corr = (lag: number) => {
    let s = 0;
    for (let f = lag; f < frames; f += 1) s += flat[f] * flat[f - lag];
    return s / (frames - lag);
  };
  const min = Math.floor((60 / 180) * fps);
  const max = Math.ceil((60 / 60) * fps);
  let best = min; let bestScore = -Infinity;
  const table = new Map<number, number>();
  const at = (lag: number) => { let v = table.get(lag); if (v === undefined) { v = corr(lag); table.set(lag, v); } return v; };
  for (let lag = min; lag <= max; lag += 1) {
    const prior = Math.exp(-0.5 * (Math.log2((60 * fps) / lag / 112) / 0.7) ** 2);
    const score = (at(lag) + 0.5 * at(lag * 2)) * prior;
    if (score > bestScore) { bestScore = score; best = lag; }
  }
  // Tam sayı aralık yerine dört vuruşluk aralığın tepesinden kesirli değer.
  let period = best; let top = -Infinity;
  for (let lag = best * 4 - 4; lag <= best * 4 + 4; lag += 1) if (lag < frames / 2 && at(lag) > top) { top = at(lag); period = lag / 4; }

  // Vuruş izleme (Ellis 2007): komşu vuruşların aralığı tempoya yakın kalırken en güçlü anlar seçilir.
  const score = new Float32Array(frames);
  const back = new Int32Array(frames).fill(-1);
  const near = Math.round(period / 2); const far = Math.round(period * 2);
  for (let f = 0; f < frames; f += 1) {
    let win = 0; let from = -1;
    for (let p = f - far; p <= f - near; p += 1) {
      if (p < 0) continue;
      const s = score[p] - 100 * Math.log((f - p) / period) ** 2;
      if (s > win) { win = s; from = p; }
    }
    score[f] = flat[f] + win;
    back[f] = from;
  }
  let end = frames - 1;
  for (let f = Math.max(0, frames - Math.round(period * 1.5)); f < frames; f += 1) if (score[f] > score[end]) end = f;
  const picked: number[] = [];
  for (let f = end; f >= 0; f = back[f]) picked.push(f);
  picked.reverse();
  let bpm = Math.round((60 * fps) / period);
  if (bpm > 138) {
    // Sakin parçada sekizlikler sayılmıştır: her ikinci vuruş alınır, kupalar telaşlı görünmez.
    const sum = (odd: number) => picked.reduce((n, f, i) => (i % 2 === odd ? n + flat[f] : n), 0);
    const odd = sum(1) > sum(0) ? 1 : 0;
    picked.splice(0, picked.length, ...picked.filter((_, i) => i % 2 === odd));
    bpm = Math.round(bpm / 2);
  }
  const beats = picked.map((f) => f / fps);

  // Ölçü başı: dörtlü gruplarda basın en güçlü olduğu sıra.
  const strength = [0, 0, 0, 0];
  picked.forEach((f, i) => { strength[i % 4] += low[Math.min(frames - 1, f + 1)] + 0.3 * flat[f]; });
  const first = strength.indexOf(Math.max(...strength));
  return { bpm, beats, bars: beats.filter((_, i) => i % 4 === first), energy: envelope(all, fps, seconds), seconds };
}

function envelope(rms: Float32Array, fps: number, seconds: number): Float32Array {
  const out = new Float32Array(Math.ceil(seconds * ENV_RATE) + 1);
  for (let i = 0; i < out.length; i += 1) {
    const a = Math.max(0, Math.floor(((i - 1) / ENV_RATE) * fps));
    const b = Math.min(rms.length, Math.ceil(((i + 1) / ENV_RATE) * fps));
    let s = 0;
    for (let f = a; f < b; f += 1) s += rms[f];
    out[i] = b > a ? s / (b - a) : 0;
  }
  const sorted = Float32Array.from(out).sort();
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 1;
  return out.map((v) => Math.min(1, v / peak));
}

/** Verilen süre için en hareketli başlangıç: bir ölçü başı, mümkünse müziğin yükseldiği an. */
export function bestStart(r: Rhythm, length: number): number {
  const last = r.seconds - length;
  if (last <= 0.5) return 0;
  const sums = new Float64Array(r.energy.length + 1);
  r.energy.forEach((v, i) => { sums[i + 1] = sums[i] + v; });
  const mean = (from: number, to: number) => {
    const a = Math.max(0, Math.round(from * ENV_RATE));
    const b = Math.min(r.energy.length, Math.max(a + 1, Math.round(to * ENV_RATE)));
    return (sums[b] - sums[a]) / (b - a);
  };
  let best = 0; let top = -Infinity;
  for (const t of r.bars) {
    if (t > last) break;
    const rise = t > 2 ? mean(t, t + 2) - mean(t - 2, t) : 0;
    const s = mean(t, t + length) + 0.6 * Math.max(0, rise) + 0.3 * mean(t, t + 1);
    if (s > top + 1e-6) { top = s; best = t; }
  }
  return best;
}

/** Parçanın `start` anından başlayan `length` saniyelik kısmı (zamanlar sıfırdan). */
export function sliceRhythm(r: Rhythm, start: number, length: number): Rhythm {
  const cut = (list: number[]) => list.filter((t) => t >= start - 0.05 && t <= start + length + 0.05).map((t) => Math.max(0, t - start));
  const from = Math.round(start * ENV_RATE);
  const beats = cut(r.beats);
  const steady = steadyRhythm(length);
  return beats.length < 4
    ? { ...steady, energy: Float32Array.from(steady.energy, (v, i) => r.energy[from + i] ?? v) }
    : { bpm: r.bpm, beats, bars: cut(r.bars), seconds: length, energy: r.energy.slice(from, from + Math.ceil(length * ENV_RATE) + 1) };
}

/** Parça videodan kısaysa art arda çalınır; ritmi de aynı biçimde uzatılır. */
export function loopRhythm(r: Rhythm, length: number): Rhythm {
  if (r.seconds >= length) return r;
  const times = Math.ceil(length / r.seconds);
  const repeat = (list: number[]) => Array.from({ length: times }, (_, k) => list.filter((t) => t < r.seconds - 0.05).map((t) => t + k * r.seconds)).flat();
  const energy = new Float32Array(Math.ceil(times * r.seconds * ENV_RATE) + 1);
  for (let i = 0; i < energy.length; i += 1) energy[i] = r.energy[Math.min(r.energy.length - 1, Math.round(((i / ENV_RATE) % r.seconds) * ENV_RATE))];
  return { bpm: r.bpm, beats: repeat(r.beats), bars: repeat(r.bars), energy, seconds: times * r.seconds };
}

export interface Beat {
  /** Son vuruştan beri sönen 1 → 0. */
  pulse: number;
  /** Kaçıncı vuruş; ilk vuruştan önce -1. */
  index: number;
  /** Vuruşlar arasındaki yer 0–1. */
  phase: number;
  energy: number;
}

export function beatAt(r: Rhythm, t: number): Beat {
  let lo = 0; let hi = r.beats.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (r.beats[m] <= t) lo = m + 1; else hi = m; }
  const index = lo - 1;
  const step = 60 / r.bpm;
  const from = index >= 0 ? r.beats[index] : (r.beats[0] ?? step) - step;
  const to = r.beats[index + 1] ?? from + step;
  const e = t * ENV_RATE; const i = Math.floor(e);
  const a = r.energy[Math.min(i, r.energy.length - 1)] ?? 0; const b = r.energy[Math.min(i + 1, r.energy.length - 1)] ?? a;
  return {
    pulse: index >= 0 ? Math.exp(-(t - from) * 7) : 0,
    index,
    phase: Math.min(1, Math.max(0, (t - from) / Math.max(0.05, to - from))),
    energy: a + (b - a) * (e - i),
  };
}
