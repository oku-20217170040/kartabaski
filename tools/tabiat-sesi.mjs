// Video stüdyosunun "Tabiat ve bendir" sesleri: `public/muzik/*.m4a` ve `lib/video/muzikler.json` içindeki kayıtları.
// Yağmur ve dere gerçek kayıttır (Wikimedia Commons, CC0); kuş, rüzgâr ve bendir burada hesaplanarak üretilir, kimseye ait değildir.
// Çalıştırma (ffmpeg gerekir): node tools/tabiat-sesi.mjs [indirme klasörü]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LENGTH = 60;
const RATE = 44100;
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const REAL = [
  { id: 'yagmur', ad: 'Yağmur', from: 8, file: 'Light Rain Distant Thunder July 5th 2016.wav', loud: -23, eq: 'highshelf=f=4000:g=-6' },
  { id: 'su-sesi', ad: 'Dere', from: 3, file: '433589 jackthemurray stream-river-water-up-close.wav', loud: -25, eq: 'equalizer=f=2200:t=o:w=2:g=-5,highshelf=f=6000:g=-4' },
];

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Tek kutuplu alçak geçiren süzgeç. */
const soften = (hz) => { let y = 0; const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE); return (x) => { y += k * (x - y); return y; }; };
const blank = () => [new Float32Array(LENGTH * RATE), new Float32Array(LENGTH * RATE)];

/** Yavaş kabarıp çekilen rüzgâr. */
function wind(out, gain, hz) {
  out.forEach((d, c) => {
    const one = soften(hz); const two = soften(hz * 1.8); const swell = soften(0.12); let goal = 0.5;
    for (let i = 0; i < d.length; i += 1) {
      if (i % (RATE * 3) === 0) goal = 0.3 + 0.7 * rnd();
      d[i] += gain * (0.35 + swell(goal)) * two(one(rnd() * 2 - 1)) * (1 + 0.15 * Math.sin((i / RATE) * 0.5 + c));
    }
  });
}
/** Bir ötüş: kısa, kayan ve titreyen ıslıklar. */
function bird(out, at, base, notes, gain, pan) {
  let t = at;
  for (const [len, from, to, shake] of notes) {
    let phase = 0; const n = Math.floor(len * RATE); const start = Math.floor(t * RATE);
    for (let i = 0; i < n && start + i < out[0].length; i += 1) {
      const k = i / n; const hz = base * (from + (to - from) * k) * (1 + shake * Math.sin(2 * Math.PI * 26 * (i / RATE)));
      phase += (2 * Math.PI * hz) / RATE;
      const v = gain * Math.sin(Math.PI * k) ** 1.4 * (Math.sin(phase) + 0.12 * Math.sin(2 * phase));
      out[0][start + i] += v * (1 - pan); out[1][start + i] += v * pan;
    }
    t += len + 0.035 + rnd() * 0.05;
  }
}
/** Basit oda yankısı. */
function room(out, wet) {
  out.forEach((d, c) => { for (const [ms, g] of [[43, 0.5], [71, 0.4], [113, 0.32], [171, 0.24]]) { const n = Math.floor(((ms + c * 7) / 1000) * RATE); for (let i = n; i < d.length; i += 1) d[i] += wet * g * d[i - n]; } });
}

const MADE = {
  'kus-sesleri': { ad: 'Kuş sesleri', loud: -24, eq: 'equalizer=f=3400:t=o:w=1.6:g=-4,highshelf=f=6000:g=-6', make: () => {
    const out = blank(); wind(out, 0.9, 380);
    const songs = [
      { base: 3300, pan: 0.25, every: 6.5, notes: () => [[0.12, 1, 1.22, 0], [0.09, 1.2, 0.95, 0], [0.22, 0.98, 1.15, 0.03]] },
      { base: 4300, pan: 0.75, every: 5.2, notes: () => Array.from({ length: 4 + Math.floor(rnd() * 4) }, () => [0.055, 1.15, 0.9, 0]) },
      { base: 2500, pan: 0.55, every: 9, notes: () => [[0.28, 1, 1.05, 0.012], [0.2, 1.25, 1.1, 0.02], [0.34, 1.05, 0.92, 0.012]] },
    ];
    for (const s of songs) for (let t = 0.8 + rnd() * s.every; t < LENGTH - 2; t += s.every * (0.6 + 0.9 * rnd())) bird(out, t, s.base * (0.96 + 0.08 * rnd()), s.notes(), 0.05 + 0.05 * rnd(), s.pan);
    room(out, 0.5); return out;
  } },
  'gece-ruzgari': { ad: 'Gece esintisi', loud: -24, eq: 'highpass=f=110', make: () => {
    const out = blank(); wind(out, 1, 260);
    // Uzakta cırcır böcekleri.
    out.forEach((d, c) => { for (let i = 0; i < d.length; i += 1) { const t = i / RATE; const chirp = Math.max(0, Math.sin(2 * Math.PI * (0.9 + c * 0.13) * t)) ** 6 * Math.max(0, Math.sin(2 * Math.PI * 17 * t)); d[i] += 0.006 * chirp * Math.sin(2 * Math.PI * (4150 + c * 210) * t); } });
    return out;
  } },
  bendir: { ad: 'Bendir', bpm: 60, loud: -24, eq: 'highshelf=f=2500:g=-6', make: () => {
    const out = blank();
    const hit = (at, kind, gain) => {
      const start = Math.floor(at * RATE); const deep = kind === 'dum'; const hz = deep ? 74 : 168; const len = deep ? 1.1 : 0.4; const hiss = soften(deep ? 500 : 1300);
      for (let i = 0; i < len * RATE && start + i < out[0].length; i += 1) {
        const t = i / RATE; const f = hz * (1 + 0.35 * Math.exp(-t * 38));
        const skin = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (deep ? 4.2 : 13)) + 0.35 * Math.sin(2 * Math.PI * f * 1.59 * t) * Math.exp(-t * (deep ? 9 : 20));
        // Kirişin cızırtısı.
        const gut = hiss(rnd() * 2 - 1) * Math.exp(-t * (deep ? 7 : 16)) * (deep ? 0.12 : 0.35);
        const v = gain * (skin + gut) * Math.min(1, i / (deep ? 500 : 260)); out[0][start + i] += v * 0.95; out[1][start + i] += v;
      }
    };
    // Seyrek ve yumuşak: ayetin önüne geçmesin. düm . . te | düm . . (tek)
    for (let bar = 0; bar < LENGTH / 4; bar += 1) {
      const t = bar * 4; hit(t, 'dum', 0.5); hit(t + 1.5, 'tek', 0.07); hit(t + 2, 'dum', 0.3);
      if (bar % 2 === 1) hit(t + 3, 'tek', 0.09);
    }
    room(out, 0.7); return out;
  } },
};

const cache = process.argv[2] ?? join(process.env.TEMP ?? '/tmp', 'karta-tabiat');
mkdirSync(cache, { recursive: true });
const encode = (src, from, id, loud, eq) => {
  const log = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(from), '-t', String(LENGTH), '-i', src, '-af', `${eq},ebur128`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const now = Number(log.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/)[1]);
  const file = `public/muzik/${id}.m4a`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-t', String(LENGTH), '-i', src, '-map', '0:a', '-map_metadata', '-1',
    '-af', `${eq},volume=${(loud - now).toFixed(2)}dB,alimiter=limit=0.8:level=false,afade=t=in:d=0.6,afade=t=out:st=${LENGTH - 1.5}:d=1.5`,
    '-ar', String(RATE), '-ac', '2', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', file]);
  console.log(id, `${now} → ${loud} LUFS`, `${Math.round(statSync(file).size / 1024)} KB`);
};
const wav = (out, file) => {
  const n = out[0].length; const b = Buffer.alloc(44 + n * 4); const peak = Math.max(...out.map((d) => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i += 1) for (const c of [0, 1]) b.writeInt16LE(Math.round((out[c][i] / peak) * 30000), 44 + i * 4 + c * 2);
  writeFileSync(file, b);
};

const list = [];
for (const r of REAL) {
  const src = join(cache, r.file.replaceAll(' ', '_'));
  if (!existsSync(src)) {
    const got = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(r.file)}`);
    if (!got.ok) throw new Error(`${r.file}: ${got.status}`);
    writeFileSync(src, Buffer.from(await got.arrayBuffer()));
  }
  encode(src, r.from, r.id, r.loud, r.eq);
  list.push({ id: r.id, ad: r.ad, tur: 'tabiat', sure: LENGTH, asil: r.file.replace(/\.\w+$/, ''), kaynak: COMMONS + encodeURIComponent(r.file.replaceAll(' ', '_')), lisans: 'CC0 1.0' });
}
for (const [id, m] of Object.entries(MADE)) {
  const src = join(cache, `${id}.wav`);
  wav(m.make(), src); encode(src, 0, id, m.loud, m.eq);
  list.push({ id, ad: m.ad, tur: 'tabiat', ...(m.bpm ? { bpm: m.bpm } : {}), sure: LENGTH, asil: m.ad, kaynak: 'tools/tabiat-sesi.mjs', lisans: 'Kendi üretimimiz' });
}
const others = JSON.parse(readFileSync('lib/video/muzikler.json', 'utf8')).filter((t) => t.tur !== 'tabiat');
writeFileSync('lib/video/muzikler.json', `${JSON.stringify([...others, ...list], null, 1)}\n`);
