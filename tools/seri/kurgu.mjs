/**
 * Bölümü kurar: film karelerini birleştirir, ses kuşağını karıştırır, altyazılı kurgu dosyasını yazar.
 *   python tools/seri/ses.py tools/seri/bolum-1            seslendirme ve zaman.json
 *   bash tools/seri/film.sh tools/seri/bolum-1             3B kareler ($TEMP/seri-film/bolum-1)
 *   node tools/seri/kurgu.mjs bolum-1 [--ses]              bolum-1/video/ (--ses: film yeniden kodlanmaz)
 *   npx hyperframes render tools/seri/bolum-1/video -o …   mp4
 * Sahne sırası ve kare sayısı planlar.txt, efekt anları efekt.json dosyasındadır.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BU = dirname(fileURLToPath(import.meta.url));
const KOK = join(BU, '../..');
const AD = process.argv[2] ?? 'bolum-1';
const BOLUM = join(BU, AD);
const KARE = process.env.KARELER ?? join(process.env.TEMP ?? tmpdir(), 'seri-film', AD);
const V = join(BOLUM, 'video');
mkdirSync(V, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const n = (x) => Math.round(x * 1000) / 1000;
const oku = (f) => JSON.parse(readFileSync(join(BOLUM, f), 'utf8'));

const metin = oku('metin.json');
const zaman = oku('ses/zaman.json');
let t = 0;
const sahne = {};
const planlar = readFileSync(join(BOLUM, 'planlar.txt'), 'utf8').trim().split(/\r?\n/).map((s) => s.split(' ')).map(([ad, say]) => { sahne[ad] = t; t += say / 30; return { ad, say: Number(say) }; });
const SON = n(t);
if (Math.abs(SON - zaman.son) > 0.25) throw new Error(`Film ${SON} sn, ses ${zaman.son} sn: planlar.txt güncellenmeli`);

/* Film: kareler büyütülür, hafif kenar koyuluğu ve film greni eklenir. */
if (!process.argv.includes('--ses')) {
  const g = planlar.flatMap(({ ad }) => ['-framerate', '30', '-start_number', '0', '-i', join(KARE, `${ad}-%04d.jpg`)]);
  const s = planlar.map(({ say }, i) => `[${i}]trim=end_frame=${say},setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos,setsar=1[k${i}]`);
  s.push(`${planlar.map((_, i) => `[k${i}]`).join('')}concat=n=${planlar.length},unsharp=5:5:0.45,vignette=PI/6.5,noise=alls=5:allf=t,format=yuv420p[c]`);
  ff(...g, '-filter_complex', s.join(';'), '-map', '[c]', '-r', '30', '-c:v', 'libx264', '-crf', '15', '-preset', 'fast', '-g', '15', join(V, 'film.mp4'));
}

/* Ses: anlatım + piyano (konuşurken kısılır) + ortam + porselen, cam ve karton sesleri. */
const e = oku('efekt.json');
const muz = (ad) => join(KOK, 'public/muzik', `${ad}.m4a`);
const SES = {
  porselen: "'(0.5*sin(2*PI*2093*t)+0.3*sin(2*PI*3322*t)+0.16*sin(2*PI*5274*t))*exp(-16*t)+0.5*sin(2*PI*170*t)*exp(-45*t)'",
  cam: "'(0.5*sin(2*PI*3730*t)+0.35*sin(2*PI*5920*t)+0.2*sin(2*PI*8410*t))*exp(-22*t)'",
  tok: "'(0.8*sin(2*PI*95*t)+0.4*sin(2*PI*160*t))*exp(-26*t)+0.12*(random(0)-0.5)*exp(-40*t)'",
};
const girdi = [], suz = [];
metin.forEach((m, i) => { girdi.push('-i', join(BOLUM, 'ses', `${m.id}.wav`)); suz.push(`[${i}]adelay=${Math.round(zaman[m.id][0] * 1000)}[v${i}]`); });
let k = metin.length;
suz.push(`${metin.map((_, i) => `[v${i}]`).join('')}amix=inputs=${k}:normalize=0,apad=whole_dur=${SON},loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,asplit=2[anl][anahtar]`);
girdi.push('-ss', String(e.muzik.bas), '-i', muz(e.muzik.ad));
suz.push(`[${k++}]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${SON},volume=${e.muzik.ses},afade=t=in:d=0.8,afade=t=out:st=${n(SON - 1.8)}:d=1.8[pi]`, '[pi][anahtar]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=700[pk]');
const kat = ['[anl]', '[pk]'];
e.ortam.forEach((o, i) => { const s = n(o.son - o.bas); girdi.push('-stream_loop', '-1', '-i', muz(o.ad)); suz.push(`[${k++}]aresample=48000,atrim=0:${s},volume=${o.ses},afade=t=in:d=0.6,afade=t=out:st=${n(s - 0.7)}:d=0.7,adelay=${Math.round(o.bas * 1000)}:all=1[o${i}]`); kat.push(`[o${i}]`); });
e.vurus.forEach(([tur, an, ses], i) => { girdi.push('-f', 'lavfi', '-i', `aevalsrc=${SES[tur]}:d=0.6:s=48000`); suz.push(`[${k++}]volume=${ses},adelay=${Math.round(an * 1000)}[t${i}]`); kat.push(`[t${i}]`); });
suz.push(`${kat.join('')}amix=inputs=${kat.length}:normalize=0:duration=longest,atrim=0:${SON},alimiter=limit=0.89:level=false[cik]`);
ff(...girdi, '-filter_complex', suz.join(';'), '-map', '[cik]', '-ar', '48000', '-ac', '2', join(V, 'ses.wav'));

for (const a of ['latin', 'latin-ext']) copyFileSync(join(KOK, 'node_modules/@fontsource-variable/archivo/files', `archivo-${a}-standard-normal.woff2`), join(V, `archivo-${a}.woff2`));

/* Altyazı: cümle cümle; iki cümlelik satır harf payına göre bölünür. */
const yazilar = metin.flatMap((m) => {
  const parca = (m.y ?? m.s).match(/[^.?!]+[.?!]+/g).map((x) => x.trim());
  const say = parca.reduce((a, p) => a + p.length, 0);
  let b = zaman[m.id][0];
  return parca.map((p) => { const d = ((zaman[m.id][1] - zaman[m.id][0]) * p.length) / say; const o = { p: m.vurgu ? p.replace(m.vurgu, `<b>${m.vurgu}</b>`) : p, uz: p.length, bas: b, son: b + d }; b += d; return o; });
});
yazilar.forEach((y, i) => { const s = yazilar[i + 1]; const kes = Object.values(sahne).find((x) => x > y.bas && s && x <= s.bas); y.bit = s ? Math.min(kes ?? s.bas, y.son + 1.2) : SON; });

writeFileSync(join(V, 'index.html'), `<!doctype html>
<html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920"><title>Bir kupa, bir hikâye</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<style>
@font-face{font-family:Archivo;src:url(archivo-latin.woff2);font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(archivo-latin-ext.woff2);font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02BA,U+1E00-1E9F}
body{margin:0;background:#0B1030}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Archivo}
#film{position:absolute;left:0;top:0;width:1080px;height:1920px}
#ust{position:absolute;left:0;top:0;width:1080px;height:760px;background:linear-gradient(#070A20d9,#070A20b8 58%,#070A2000)}
.yazi{position:absolute;left:90px;width:900px;top:230px;height:250px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:780;font-stretch:108%;font-size:70px;line-height:1.12;letter-spacing:-1px;text-wrap:balance;opacity:0;text-shadow:0 2px 6px rgba(5,6,20,.7),0 6px 34px rgba(5,6,20,.6)}
.yazi.kisa{font-size:88px}.yazi b{color:#FFC51B;font-weight:inherit}
#imza{position:absolute;left:0;width:1080px;top:1410px;text-align:center;color:#fff;font-weight:760;font-size:76px;font-stretch:84%;opacity:0;text-shadow:0 2px 14px rgba(5,6,20,.8)}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1920" data-duration="${SON}" data-fps="30">
<video id="film" src="film.mp4" muted playsinline data-start="0" data-duration="${SON}" data-track-index="0"></video>
<div id="yazilar" class="clip" data-start="0" data-duration="${SON}" data-track-index="1"><div id="ust"></div>
${yazilar.map((y, i) => `<div class="yazi${y.uz < 24 ? ' kisa' : ''}" id="y${i}"><span>${y.p}</span></div>`).join('\n')}
<div id="imza">kartabaski.com</div></div>
<audio id="kusak" src="ses.wav" data-start="0" data-duration="${SON}" data-track-index="2" data-volume="1"></audio>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
${JSON.stringify(yazilar.map((y) => [n(y.bas), n(y.bit)]))}.forEach(([b, c], i, h) => {
  // İlk cümle ilk karede ekrandadır: akışta video sessiz başlar.
  if (!i) tl.set('#y0', { opacity: 1 }, 0); else tl.fromTo('#y' + i, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .28, ease: 'power2.out' }, Math.max(0, b - .06));
  if (i < h.length - 1) tl.to('#y' + i, { opacity: 0, duration: .14 }, Math.max(b + .4, c - .16));
});
tl.fromTo('#imza', { opacity: 0 }, { opacity: 1, duration: .5 }, ${n(SON - 3.6)});
window.__timelines.main = tl;
</script></body></html>`);
console.log('süre', SON, JSON.stringify(sahne));
