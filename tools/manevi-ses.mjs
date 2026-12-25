// Video stüdyosunun "Manevi" sesleri: Freesound'daki CC0 (kamu malı) çalgı kayıtlarını indirir, nefes ve kesilme
// yerlerini atlar, ses seviyesini eşitler; `public/muzik/*.m4a` ve `lib/video/muzikler.json` yazar.
// Çalıştırma (ffmpeg gerekir): node tools/manevi-ses.mjs
// Lisanslar kayıtların kendi sayfasında CC0 1.0 olarak görüldü (Aralık 2026).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const PREVIEW = 'https://cdn.freesound.org/previews/';
const DUDUK = `${PREVIEW}352/352572_6510257-hq.mp3`;
/** Kaydın temiz iki bölümü, birbirine geçirilerek. */
const CLEAN = '[0]atrim=1:27.4,asetpts=PTS-STARTPTS[a];[0]atrim=61.2:98,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=2.2:c1=tri:c2=tri,highpass=f=70,loudnorm=I=-19:TP=-2,aresample=44100';
const END = 'atrim=0:60,afade=t=in:d=0.6,afade=t=out:st=56:d=4';
const under = (volume) => `${CLEAN}[m];[1]aresample=44100,volume=${volume}[w];[m][w]amix=inputs=2:duration=first:normalize=0,${END}`;
const duduk = { asil: 'Duduk Armenian Sample Sound', kaynak: 'https://freesound.org/s/352572/', lisans: 'CC0 1.0' };
const LIST = [
  { id: 'duduk', ad: 'Duduk', sure: 60, inputs: [DUDUK], filter: `${CLEAN},${END}`, ...duduk },
  { id: 'duduk-yagmur', ad: 'Duduk ve yağmur', sure: 60, inputs: [DUDUK, 'public/muzik/yagmur.m4a'], filter: under(0.5), ...duduk },
  { id: 'duduk-su', ad: 'Duduk ve su sesi', sure: 60, inputs: [DUDUK, 'public/muzik/su-sesi.m4a'], filter: under(0.35), ...duduk },
];

const file = 'lib/video/muzikler.json';
const rest = JSON.parse(readFileSync(file, 'utf8')).filter((t) => t.tur !== 'manevi');
for (const { id, inputs, filter } of LIST) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs.flatMap((i) => ['-i', i]), '-filter_complex', filter, '-ar', '44100', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', `public/muzik/${id}.m4a`]);
}
writeFileSync(file, `${JSON.stringify([...rest, ...LIST.map(({ id, ad, sure, asil, kaynak, lisans }) => ({ id, ad, tur: 'manevi', sure, asil, kaynak, lisans }))], null, 1)}\n`);
