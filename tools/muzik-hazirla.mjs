// Video stüdyosunun hazır müzikleri: CC0 (kamu malı) parçaları indirir, en hareketli 75 saniyeyi keser, ses
// seviyesini eşitler; `public/muzik/*.m4a` ve `lib/video/muzikler.json` yazar.
// Çalıştırma (ffmpeg gerekir): node tools/muzik-hazirla.mjs [indirilen mp3 klasörü]
// Kaynak: HoliznaCC0, Free Music Archive. Lisans her albüm sayfasında CC0 1.0 olarak doğrulandı (Aralık 2026).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyze, bestStart } from '../lib/video/ritim.ts';

const LENGTH = 75;
const LOUDNESS = -14;
const FMA = 'https://freemusicarchive.org/music/holiznacc0/';
/** [kimlik, görünen ad, tür, FMA dosya adı] */
const LIST = [
  ['love-love-love', 'Işıl Işıl', 'enerjik', 'love-love-love', 'power-pop/love-love-love', 'Love Love Love'],
  ['we-used-to-dance', 'Büyük Lansman', 'enerjik', 'we-used-to-dance', 'waves-of-nostalgia-2/we-used-to-dance', 'We used To Dance'],
  ['retro-synths', 'Pist', 'enerjik', 'retro-synths', 'power-pop/retro-synths', 'Retro Synths'],
  ['never-giving-up', 'Trend', 'enerjik', 'never-giving-up', 'left-overs/never-giving-up', 'Never Giving Up'],
  ['swingin-richards', 'Neşeli Swing', 'neseli', 'swingin-richards', 'orphaned-media/swingin-richards', 'Swingin’ Richards'],
  ['make-funk', 'Funk', 'neseli', 'make-funk', 'bassic/make-funk', 'Make Funk'],
  ['ragtime-getdown', 'Ragtime', 'neseli', 'ragtime-getdown', 'orphaned-media/ragtime-getdown', 'Ragtime Getdown'],
  ['dancing', 'Rahat Dans', 'neseli', 'dancing', 'only-in-the-milky-way-part-2/dancing', 'Dancing'],
  ['day-dreams', 'Seksenler', 'retro', 'day-dreams', 'power-pop/day-dreams', 'Day Dreams'],
  ['sunny-afternoon', 'Atari', 'retro', 'sunny-afternoon', 'chiptunes/sunny-afternoon', 'Sunny Afternoon'],
  ['city-lights', 'Şehir Işıkları', 'sakin', 'city-lights', 'be-happy-with-who-you-are/city-lights-1', 'City Lights'],
  ['unwind', 'Saksafon', 'sakin', 'unwind', 'kick-it-laid-back-hiphop/unwind', 'Unwind'],
  ['good-vibes', 'Tatlı Hava', 'sakin', 'good-vibes', 'left-overs/good-vibes', 'Good Vibes'],
  ['first-snow', 'İlk Kar', 'sakin', 'first-snow-mp3', 'winter-lofi/first-snowmp3', 'First Snow'],
  ['spring-at-last', 'Bahar', 'duygusal', 'spring-at-last', 'spring-at-last-lofi-tape/spring-at-last', 'Spring At Last'],
  ['drifting-piano', 'Piyano', 'duygusal', 'drifting-piano', 'background-music/drifting-piano', 'Drifting Piano'],
  ['2-jazz', 'Akşam Cazı', 'duygusal', '2-jazz', 'busted-guitar-jazz/2-jazz', '2 (jazz)'],
];

const cache = process.argv[2] ?? join(process.env.TEMP ?? '/tmp', 'karta-muzik');
mkdirSync(cache, { recursive: true });
mkdirSync('public/muzik', { recursive: true });
const RATE = 11025;
const out = [];
for (const [id, ad, tur, dosya, sayfa, asil] of LIST) {
  const src = join(cache, `${dosya}.mp3`);
  if (!existsSync(src)) {
    const r = await fetch(`https://freemusicarchive.org/track/${sayfa.split('/').pop()}/download/`);
    if (!r.ok) throw new Error(`${dosya}: ${r.status}`);
    writeFileSync(src, Buffer.from(await r.arrayBuffer()));
  }
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const rhythm = analyze(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), RATE);
  const start = Math.max(0, bestStart(rhythm, Math.min(LENGTH, rhythm.seconds)) - 0.02);
  const length = Math.min(LENGTH, rhythm.seconds - start);
  const log = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(start), '-t', String(length), '-i', src, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const loud = Number(log.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/)[1]);
  const file = `public/muzik/${id}.m4a`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(start), '-t', String(length), '-i', src, '-map', '0:a', '-map_metadata', '-1',
    '-af', `volume=${(LOUDNESS - loud).toFixed(2)}dB,alimiter=limit=0.89:level=false,afade=t=out:st=${(length - 1.5).toFixed(2)}:d=1.5`,
    '-ar', '44100', '-ac', '2', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', file]);
  out.push({ id, ad, tur, bpm: rhythm.bpm, sure: Math.floor(length), asil, kaynak: FMA + sayfa, lisans: 'CC0 1.0' });
  console.log(id, rhythm.bpm, `${start.toFixed(1)}s`, `${loud} LUFS`, `${Math.round(statSync(file).size / 1024)} KB`);
}
// Tabiat seslerini `tabiat-sesi.mjs` yazar; burada yerinde kalır.
const nature = JSON.parse(readFileSync('lib/video/muzikler.json', 'utf8')).filter((t) => t.tur === 'tabiat');
writeFileSync('lib/video/muzikler.json', `${JSON.stringify([...out, ...nature], null, 1)}\n`);
