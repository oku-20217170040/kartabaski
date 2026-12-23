// Ses çözümlemesi: tempo, gerçek vuruş anları (davul / ezgi / zil), ses bantları, sessizlik ve patlama anları.
// Müzik, konuşma, gülme, alkış, ortam sesi: ne gelirse dinlenir. Saf matematik (testli).

/** muzik: düzenli tempo · melodi: temposu serbest müzik · konusma: kesik kesik ses · ortam: süren ses · efekt: çok kısa ses. */
export type SoundKind = 'muzik' | 'melodi' | 'konusma' | 'ortam' | 'efekt';
/** Duyulan tek bir vuruş. `voice` 0 davul (bas), 1 ezgi ve ses (orta), 2 zil (tiz). */
export interface Hit { t: number; power: number; voice: 0 | 1 | 2 }

export interface Rhythm {
  bpm: number;
  /** Vuruşların saniyeleri; `bars` ölçü başlarıdır. */
  beats: number[];
  bars: number[];
  /** Ses gücü 0–1, saniyede `ENV_RATE` örnek. */
  energy: Float32Array;
  seconds: number;
  hits: Hit[];
  /** Pesten tize `BANDS` bandın gücü 0–1, `energy` ile aynı hızda. */
  bands: Float32Array[];
  /** Sesin birden yükseldiği anlar. */
  drops: number[];
  kind: SoundKind;
  /** 0 pes – 1 tiz. */
  tone: number;
  /** Sesin parmak izi: aynı ses hep aynı sayıyı verir. */
  key: number;
  /** Ham ses düzeyi; sıfıra yakınsa kayıtta duyulan bir şey yoktur. */
  level: number;
}

export const ENV_RATE = 60;
export const BANDS = 5;
const HOP = 128;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Vuruşları düzenli tempoya değil sesin kendisine bağlı olan sesler. */
export const isFree = (r: Pick<Rhythm, 'kind'>) => r.kind !== 'muzik';

/** Müzik yokken kullanılan sabit tempo. */
export function steadyRhythm(seconds: number, bpm = 112): Rhythm {
  const step = 60 / bpm;
  const beats = Array.from({ length: Math.ceil(seconds / step) + 1 }, (_, i) => i * step);
  const size = Math.ceil(seconds * ENV_RATE) + 1;
  return {
    bpm, beats, bars: beats.filter((_, i) => i % 4 === 0), seconds,
    energy: new Float32Array(size).fill(0.5),
    // Davul her vuruşta, ezgi ikincilerde, zil aralarda: müzik seçilmeden de kupa ritim tutar.
    hits: beats.flatMap((t, i): Hit[] => [
      { t, power: i % 4 ? 0.7 : 1, voice: 0 }, ...(i % 2 ? [{ t, power: 0.7, voice: 1 } as Hit] : []), { t: t + step / 2, power: 0.5, voice: 2 },
    ]),
    bands: Array.from({ length: BANDS }, (_, b) => Float32Array.from({ length: size }, (__, i) => 0.3 + 0.55 * Math.exp(-((((i / ENV_RATE) / step + (b % 2) * 0.5) % 1) * 3.2)))),
    drops: [], kind: 'muzik', tone: 0.5, key: 1, level: 1,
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
  if (frames < 8) return { ...steadyRhythm(Math.max(0.1, seconds)), hits: [], level: 0 };
  const heard = listen(mono, rate, frames, fps, seconds);
  // Kısa seste tempo aranmaz: vuruşlar duyulduğu yerdedir.
  if (frames < fps * 4) return heard.level ? free(heard, seconds, seconds < 2.5 || heard.hits.length < 4 ? 'efekt' : kindOf(heard, seconds)) : { ...steadyRhythm(seconds), ...heard, kind: 'ortam' };

  // Bas (davul) ve tizdeki ani artışlar vuruşu ele verir.
  const low = new Float32Array(frames);
  const high = new Float32Array(frames);
  const k = 1 - Math.exp((-2 * Math.PI * 150) / rate);
  let lp = 0;
  for (let f = 0; f < frames; f += 1) {
    let l = 0; let h = 0;
    for (let i = f * HOP; i < (f + 1) * HOP; i += 1) {
      lp += k * (mono[i] - lp);
      const rest = mono[i] - lp;
      l += lp * lp; h += rest * rest;
    }
    low[f] = Math.log1p(1000 * Math.sqrt(l / HOP));
    high[f] = Math.log1p(1000 * Math.sqrt(h / HOP));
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
  if (!(scale > 1e-6)) return { ...steadyRhythm(seconds), ...heard, kind: 'ortam' };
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

  // Düzenli müzikte vuruşlar dört vuruş sonra da aynı yere düşer; konuşmada ve ortam sesinde düşmez.
  // Kısa ya da sık susulan seste birkaç rastlantı da düzenli görünür: orada daha çok kanıt istenir.
  const steady = Math.max(at(best), at(Math.round(period * 2)), top) / Math.max(1e-6, corr(0));
  if (isDrone(heard.energy) || (heard.tone > HISS && steady < 0.5) || steady < (seconds < 10 || (seconds < 40 && stillness(heard.energy) > 0.35) ? 0.55 : STEADY)) return free(heard, seconds, kindOf(heard, seconds));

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
  const bars = beats.filter((_, i) => i % 4 === first);
  return { ...heard, bpm, beats, bars, seconds, kind: 'muzik', drops: rises(heard.energy, beats, seconds, 120 / bpm) };
}

/** Bunun altındaki özilintide düzenli tempo yok sayılır (gerçek parçalar ve konuşma kayıtlarıyla ölçüldü). */
export const STEADY = 0.2;
/** Bunun altındaki ses gücü oynaması süren sestir: yağmur, uğultu, tek nota. */
const FLAT = 0.2;
const flatness = (energy: Float32Array) => { const s = Float32Array.from(energy).sort(); return s[Math.floor(s.length * 0.92)] - s[Math.floor(s.length * 0.08)]; };
/** Susulan yerlerin payı. */
const stillness = (energy: Float32Array) => energy.reduce((n, v) => n + (v < 0.12 ? 1 : 0), 0) / energy.length;
const isDrone = (energy: Float32Array) => flatness(energy) < FLAT && meanOf(energy, 0, energy.length / ENV_RATE) > 0.3;
/** Bundan tiz ve temposuz ses hışırtıdır (yağmur, dalga, rüzgâr). */
const HISS = 0.8;
type Heard = Pick<Rhythm, 'energy' | 'hits' | 'bands' | 'tone' | 'key' | 'level'>;

const CUTS = [150, 400, 1000, 2500];
/** Sesi beş banda ayırır; her banttaki ani yükselişler vuruştur. */
function listen(mono: Float32Array, rate: number, frames: number, fps: number, seconds: number): Heard {
  const raw = Array.from({ length: BANDS }, () => new Float32Array(frames));
  const all = new Float32Array(frames);
  const ks = CUTS.map((hz) => 1 - Math.exp((-2 * Math.PI * hz) / rate));
  // Her sınırda art arda iki süzgeç: davul ezgiye, ezgi zile karışmasın.
  const p = new Float64Array(CUTS.length); const q = new Float64Array(CUTS.length); const sum = new Float64Array(BANDS);
  for (let f = 0; f < frames; f += 1) {
    sum.fill(0); let a = 0;
    for (let i = f * HOP; i < (f + 1) * HOP; i += 1) {
      const x = mono[i]; let below = 0;
      for (let c = 0; c < ks.length; c += 1) {
        p[c] += ks[c] * (x - p[c]); q[c] += ks[c] * (p[c] - q[c]);
        const v = q[c] - below; sum[c] += v * v; below = q[c];
      }
      const v = x - below; sum[BANDS - 1] += v * v; a += x * x;
    }
    for (let b = 0; b < BANDS; b += 1) raw[b][f] = Math.sqrt(sum[b] / HOP);
    all[f] = Math.sqrt(a / HOP);
  }
  const level = top95(all);
  const mass = raw.map((r) => r.reduce((n, v) => n + v, 0)); const total = mass.reduce((n, v) => n + v, 0) || 1;
  const hits = ([[0], [1, 2, 3], [4]] as const).flatMap((group, voice) => onsets(group.map((b) => raw[b]), level, fps, voice as Hit['voice'])).sort((x, y) => x.t - y.t);
  const energy = envelope(all, fps, seconds, true);
  // Parmak izi: ses gücünün kaba biçimi ve bantların payı.
  let key = 2166136261;
  const stamp = (n: number) => { key = Math.imul(key ^ (n & 255), 16777619) >>> 0; };
  for (let i = 0; i < 64; i += 1) stamp(Math.round((energy[Math.floor((i / 64) * energy.length)] ?? 0) * 24));
  mass.forEach((m) => stamp(Math.round((m / total) * 200))); stamp(Math.round(seconds * 10));
  return {
    level, hits, energy, key,
    bands: raw.map((r) => envelope(r, fps, seconds, false)),
    tone: clamp((mass.reduce((n, m, b) => n + m * b, 0) / total - 0.6) / 2.4),
  };
}

const top95 = (list: ArrayLike<number>) => { const s = Float32Array.from(list).sort(); return Math.max(s[Math.floor(s.length * 0.95)] ?? 0, 0.3 * (s[s.length - 1] ?? 0)); };

const GAP = [0.13, 0.11, 0.09];
/** Bir ses grubundaki ani yükselişler; güçleri kendi içinde ölçülür. */
function onsets(bands: Float32Array[], level: number, fps: number, voice: Hit['voice']): Hit[] {
  if (level < 1e-6) return [];
  const n = bands[0].length; const flux = new Float32Array(n);
  // Sesin kendi düzeyine göre: kısık kayıt da yüksek kayıt da aynı duyulur.
  bands.forEach((band) => { let before = 0; let last = 0; for (let f = 0; f < n; f += 1) { const v = Math.log1p((25 * band[f]) / level); flux[f] += Math.max(0, v - Math.min(before, last)); before = last; last = v; } });
  const half = Math.round(fps * 0.3); let sum = 0;
  const near = Math.max(2, Math.round(fps * 0.035));
  const found: { f: number; v: number }[] = [];
  for (let f = -half; f < n; f += 1) {
    if (f + half < n) sum += flux[f + half];
    if (f - half - 1 >= 0) sum -= flux[f - half - 1];
    if (f < 0) continue;
    const v = flux[f];
    if (v < 0.22 * bands.length ** 0.5 || v < (2.1 * sum) / (2 * half + 1)) continue;
    let peak = true;
    for (let k = Math.max(0, f - near); k <= Math.min(n - 1, f + near) && peak; k += 1) if (flux[k] > v || (flux[k] === v && k < f)) peak = false;
    if (!peak) continue;
    const last = found[found.length - 1];
    if (last && f - last.f < GAP[voice] * fps) { if (v > last.v) { last.f = f; last.v = v; } } else found.push({ f, v });
  }
  const ref = top95(found.map((x) => x.v)) || 1;
  // Davulun tıkırtısı zil sayılmasın: vuruşun kendi bandında gerçekten ses bırakması gerekir.
  const loud = new Float32Array(n);
  bands.forEach((band) => { for (let f = 0; f < n; f += 1) loud[f] += band[f]; });
  const full = top95(loud) || 1;
  return found.flatMap(({ f, v }) => {
    let stay = 0;
    for (let k = f; k < Math.min(n, f + 5); k += 1) stay += loud[k] / 5;
    const power = clamp((v / ref) * (0.2 + (0.95 * stay) / full));
    return power < 0.16 ? [] : [{ t: f / fps, power, voice }];
  });
}

/** Düzenli temposu olmayan sesin türü: susma payı ve vuruş sıklığından. */
function kindOf(h: Heard, seconds: number): SoundKind {
  const still = stillness(h.energy);
  const often = h.hits.filter((x) => x.voice < 2 && x.power > 0.35).length / seconds;
  if (isDrone(h.energy) || (h.tone > HISS && seconds > 6) || often < 0.7) return 'ortam';
  // Uzun kayıtta ara ara susmak müzikte de olur.
  return still > (seconds > 40 ? 0.25 : 0.1) ? 'konusma' : 'melodi';
}

/** Temposuz ses: vuruşlar tahmin edilmez, sesin gerçekten vurduğu yerlerdir. Uzun boşluklara sessiz ara vuruşlar konur. */
function free(heard: Heard, seconds: number, kind: SoundKind): Rhythm {
  // Süren seste ani yükseliş gürültüdür.
  const h = isDrone(heard.energy) || kind === 'ortam' && heard.tone > HISS ? { ...heard, hits: [] } : heard;
  const strong: Hit[] = [];
  for (const x of [...h.hits].sort((a, b) => b.power - a.power || a.t - b.t)) {
    if (x.power >= 0.25 && strong.every((s) => Math.abs(s.t - x.t) >= 0.36)) strong.push(x);
    if (strong.length > 4000) break;
  }
  strong.sort((a, b) => a.t - b.t);
  const beats: number[] = [];
  const to = (t: number) => { const from = beats[beats.length - 1] ?? 0; const n = Math.floor((t - from) / 1.1); for (let i = 1; i < n; i += 1) beats.push(from + ((t - from) * i) / n); };
  strong.forEach((s) => { to(s.t); beats.push(s.t); });
  to(seconds);
  if (!beats.length) beats.push(0);
  const gaps = beats.slice(1).map((b, i) => b - beats[i]).sort((a, b) => a - b);
  const bpm = Math.round(clamp(60 / (gaps[Math.floor(gaps.length / 2)] ?? 0.6), 60, 138));
  // Cümle başı: sessizlikten sonraki ilk ses; uzun cümlede her dördüncü vuruş.
  let since = 0;
  const bars = beats.filter((b, i) => {
    const calm = i > 0 && b - beats[i - 1] > 0.3 && meanOf(h.energy, b - 0.22, b - 0.04) < 0.12 && meanOf(h.energy, b, b + 0.1) > 0.2;
    since = !i || calm || since === 3 ? 0 : since + 1;
    return !since;
  });
  return { ...h, bpm, beats, bars, seconds, kind, drops: rises(h.energy, strong.map((s) => s.t), seconds, 0.6) };
}

export function meanOf(energy: Float32Array, from: number, to: number): number {
  const a = clamp(Math.round(from * ENV_RATE), 0, energy.length - 1); const b = Math.min(energy.length, Math.max(a + 1, Math.round(to * ENV_RATE)));
  let s = 0;
  for (let i = a; i < b; i += 1) s += energy[i];
  return s / (b - a);
}

/** Sesin birden yükseldiği anlar: en güçlüleri, aralarında en az üç saniye. */
function rises(energy: Float32Array, times: number[], seconds: number, width: number): number[] {
  const list = times.filter((t) => t > 0.8 && t < seconds - 0.8)
    .map((t) => ({ t, v: meanOf(energy, t, t + width) - meanOf(energy, t - width, t) })).filter((x) => x.v > 0.26).sort((a, b) => b.v - a.v);
  const out: number[] = [];
  list.forEach((x) => { if (out.every((t) => Math.abs(t - x.t) > 3)) out.push(x.t); });
  return out.sort((a, b) => a - b);
}

/** Çerçeve gücünü saniyede `ENV_RATE` örneğe indirir; `floor` zemindeki uğultuyu düşer ki susulan yer sessiz sayılsın. */
function envelope(rms: Float32Array, fps: number, seconds: number, floor: boolean): Float32Array {
  const out = new Float32Array(Math.ceil(seconds * ENV_RATE) + 1);
  for (let i = 0; i < out.length; i += 1) {
    const a = Math.max(0, Math.floor(((i - 1) / ENV_RATE) * fps));
    const b = Math.min(rms.length, Math.max(a + 1, Math.ceil(((i + 1) / ENV_RATE) * fps)));
    let s = 0;
    for (let f = a; f < b; f += 1) s += rms[f];
    out[i] = b > a ? s / (b - a) : 0;
  }
  const peak = top95(out) || 1;
  const low = Float32Array.from(out).sort()[Math.floor(out.length * 0.05)] ?? 0;
  const base = floor && low < peak * 0.35 ? low : 0;
  return out.map((v) => clamp((v - base) / (peak - base)));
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
  const inside = (t: number) => t >= start - 0.05 && t <= start + length + 0.05;
  const cut = (list: number[]) => list.filter(inside).map((t) => Math.max(0, t - start));
  const from = Math.round(start * ENV_RATE); const size = Math.ceil(length * ENV_RATE) + 1;
  const part = (list: Float32Array) => Float32Array.from({ length: size }, (_, i) => list[from + i] ?? 0);
  const beats = cut(r.beats);
  const steady = beats.length < 4 && !isFree(r) ? steadyRhythm(length) : null;
  return {
    ...r, bpm: steady?.bpm ?? r.bpm, beats: steady?.beats ?? beats, bars: steady?.bars ?? cut(r.bars), seconds: length,
    energy: part(r.energy), bands: r.bands.map(part), drops: cut(r.drops),
    hits: r.hits.filter((h) => inside(h.t)).map((h) => ({ ...h, t: Math.max(0, h.t - start) })),
  };
}

/** Parça videodan kısaysa art arda çalınır; ritmi de aynı biçimde uzatılır. */
export function loopRhythm(r: Rhythm, length: number): Rhythm {
  if (r.seconds >= length) return r;
  const times = Math.ceil(length / r.seconds);
  const each = <T,>(make: (shift: number) => T[]) => Array.from({ length: times }, (_, k) => make(k * r.seconds)).flat();
  const repeat = (list: number[]) => each((shift) => list.filter((t) => t < r.seconds - 0.05).map((t) => t + shift));
  const size = Math.ceil(times * r.seconds * ENV_RATE) + 1;
  const long = (list: Float32Array) => Float32Array.from({ length: size }, (_, i) => list[Math.min(list.length - 1, Math.round(((i / ENV_RATE) % r.seconds) * ENV_RATE))]);
  return {
    ...r, beats: repeat(r.beats), bars: repeat(r.bars), drops: repeat(r.drops), seconds: times * r.seconds,
    energy: long(r.energy), bands: r.bands.map(long),
    hits: each((shift) => r.hits.filter((h) => h.t < r.seconds - 0.05).map((h) => ({ ...h, t: h.t + shift }))),
  };
}

/** Bir sesin (davul, ezgi ya da zil) şu anki hali. */
export interface Voice {
  /** Vuruşun tam anında 1; öncesinde kısa bir yükseliş, sonrasında sönüş. */
  k: number;
  /** Son vuruştan beri geçen, sonrakine kalan süre (yoksa 99) ve güçleri. */
  since: number; next: number; power: number; nextPower: number;
  /** Kaçıncı vuruş; ilkinden önce -1. */
  i: number;
  /** Her vuruşta yön değiştiren salınım (-1–1): bir yandan öbürüne kayarak geçer, atlamaz; sık vuruşta küçülür. */
  s: number;
}

export interface Beat {
  /** Duyulan vuruşla parlayıp sönen 0–1. */
  pulse: number;
  /** Kaçıncı vuruş; ilk vuruştan önce -1. */
  index: number;
  /** Vuruşlar arasındaki yer 0–1. */
  phase: number;
  energy: number;
  bass: Voice; mid: Voice; high: Voice;
  /** Pesten tize bantların gücü. */
  bands: number[];
  /** Patlama anından beri sönen 1 → 0 ve patlamadan önceki gerilim 0 → 1. */
  drop: number; tension: number;
  /** 1: ses sustu. */
  quiet: number;
}

const split = new WeakMap<Hit[], [Hit[], Hit[], Hit[]]>();
const voicesOf = (r: Rhythm) => {
  let v = split.get(r.hits);
  if (!v) { v = [0, 1, 2].map((id) => r.hits.filter((h) => h.voice === id)) as [Hit[], Hit[], Hit[]]; split.set(r.hits, v); }
  return v;
};
/** `t` anına kadar geçen öğe sayısı (sıralı listede). */
function passed<T>(list: T[], t: number, time: (x: T) => number): number {
  let lo = 0; let hi = list.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (time(list[m]) <= t) lo = m + 1; else hi = m; }
  return lo;
}
const RISE = 0.05;
/** Salınımın bir yandan öbürüne geçtiği süre. */
const SWAY = 0.12;
const swayOf = (list: Hit[], i: number) => { const h = list[i]; if (!h) return 0; const gap = i ? h.t - list[i - 1].t : 1; return (i % 2 ? 1 : -1) * h.power * Math.min(1, gap / 0.35); };
function voiceAt(list: Hit[], t: number, fade: number): Voice {
  const i = passed(list, t, (h) => h.t) - 1;
  const last = list[i]; const next = list[i + 1];
  const since = last ? t - last.t : 99; const left = next ? next.t - t : 99;
  const after = last ? last.power * Math.exp(-since * fade) : 0;
  // Doruk tam sesin üstüne gelsin diye hareket biraz önce başlar.
  const before = next && left < RISE ? next.power * (1 - left / RISE) ** 2 : 0;
  const u = clamp(1 - left / SWAY);
  const s0 = swayOf(list, i) * Math.exp(-since * fade);
  const s = s0 + (swayOf(list, i + 1) - s0) * u * u * (3 - 2 * u);
  return { k: Math.max(after, before), since, next: left, power: last?.power ?? 0, nextPower: next?.power ?? 0, i, s };
}
const sample = (list: Float32Array, t: number) => {
  const e = Math.max(0, t) * ENV_RATE; const i = Math.floor(e);
  const a = list[Math.min(i, list.length - 1)] ?? 0; const b = list[Math.min(i + 1, list.length - 1)] ?? a;
  return a + (b - a) * (e - i);
};

export function beatAt(r: Rhythm, t: number): Beat {
  const index = passed(r.beats, t, (b) => b) - 1;
  const step = 60 / r.bpm;
  const from = index >= 0 ? r.beats[index] : (r.beats[0] ?? step) - step;
  const to = r.beats[index + 1] ?? from + step;
  const [b, m, h] = voicesOf(r);
  const bass = voiceAt(b, t, 7); const mid = voiceAt(m, t, 8); const high = voiceAt(h, t, 13);
  const energy = sample(r.energy, t);
  const d = passed(r.drops, t, (x) => x); const next = r.drops[d]; const last = r.drops[d - 1];
  const around = meanOf(r.energy, t - 0.12, t + 0.12);
  const grid = index >= 0 ? Math.exp(-(t - from) * 7) : 0;
  return {
    // Duyulan davul önde; ızgaradaki vuruş yalnız ses varken hafifçe eşlik eder.
    pulse: Math.max(bass.k, 0.6 * mid.k, 0.4 * grid * Math.min(1, energy * 2)),
    index,
    phase: clamp((t - from) / Math.max(0.05, to - from)),
    energy, bass, mid, high,
    bands: r.bands.map((x) => sample(x, t)),
    drop: last === undefined ? 0 : Math.exp(-(t - last) * 2.4),
    tension: next === undefined ? 0 : clamp(1 - (next - t) / 1.4) ** 2,
    quiet: clamp(1 - around / 0.1),
  };
}

const bigs = new WeakMap<Hit[], Set<number>>();
/** Geniş alanı aydınlatabilecek vuruşlar: aynı andakiler tek sayılır, aralarında en az 0,35 sn olur (saniyede üç parlamayı aşmaz). */
export function bigHits(r: Rhythm): Set<number> {
  let set = bigs.get(r.hits);
  if (!set) {
    set = new Set(); let last = -1;
    for (let i = 0; i < r.hits.length; i += 1) if (r.hits[i].t - last >= 0.35) { set.add(i); last = r.hits[i].t; }
    bigs.set(r.hits, set);
  }
  return set;
}
const loudest = new WeakMap<Hit[], Set<number>>();
/** Videonun en güçlü `n` vuruşu; iz bırakan desenlerde hepsi sona kadar kalır. */
export function topHits(r: Rhythm, n: number): Set<number> {
  let set = loudest.get(r.hits);
  if (!set) { set = new Set(r.hits.map((_, i) => i).sort((a, b) => r.hits[b].power - r.hits[a].power || a - b).slice(0, n)); loudest.set(r.hits, set); }
  return set;
}

const flows = new WeakMap<Float32Array, Float64Array>();
/** Müziğin kendi saati: `from`–`to` arasında `t` anına kadar sesin ne kadarı geçti (0–1). Ses susunca saat yavaşlar, coşunca hızlanır. */
export function flow(r: Rhythm, from: number, to: number, t: number): number {
  let sums = flows.get(r.energy);
  if (!sums) {
    sums = new Float64Array(r.energy.length + 1);
    for (let i = 0; i < r.energy.length; i += 1) sums[i + 1] = sums[i] + 0.22 + r.energy[i];
    flows.set(r.energy, sums);
  }
  const at = (x: number) => { const e = clamp(x * ENV_RATE, 0, sums!.length - 1); const i = Math.floor(e); const a = sums![i]; return a + ((sums![i + 1] ?? a) - a) * (e - i); };
  const all = at(to) - at(from);
  return all > 0 ? clamp((at(t) - at(from)) / all) : clamp((t - from) / Math.max(1e-6, to - from));
}
