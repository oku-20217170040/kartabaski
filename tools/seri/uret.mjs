/**
 * Seri bölümünü kurar: sesleri kırpar, zamanı seslerden çıkarır, ses kuşağını karıştırır ve kurgu dosyasını yazar.
 *   python tools/seri/ses.py tools/seri/bolum-1          (seslendirme)
 *   blender … tools/seri/kupa.py                          (kupa kareleri)
 *   node tools/seri/uret.mjs bolum-1                      (bu dosya → bolum-1/video/)
 *   npx hyperframes render tools/seri/bolum-1/video -o …  (mp4)
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as C from './cizim.mjs';

const BU = dirname(fileURLToPath(import.meta.url));
const KOK = join(BU, '../..');
const BOLUM = join(BU, process.argv[2] ?? 'bolum-1');
const V = join(BOLUM, 'video');
mkdirSync(V, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

/* Ses: baştaki ve sondaki boşluk kırpılır; her sahne kendi cümlelerinin boyuna göre uzar. */
const metin = JSON.parse(readFileSync(join(BOLUM, 'metin.json'), 'utf8'));
const KIRP = 'silenceremove=start_periods=1:start_threshold=-45dB';
/** Cümleden önce beklenen süre: yeni sahnenin ilk cümlesi geçişi, duygulu cümle bir nefesi bekler. */
const ONCE = { a1: 0.25, a2: 0.35, b1: 0.75, b2: 0.5, c1: 1.15, d1: 1.0, d2: 0.45, e1: 1.6, e2: 0.45, f1: 1.6, f2: 0.4, g1: 1.7, g2: 0.45, g3: 0.5 };
let t = 0;
const S = {};
for (const m of metin) {
  const wav = join(BOLUM, 'ses', `${m.id}.wav`);
  ff('-i', join(BOLUM, 'ses', `${m.id}.mp3`), '-af', `${KIRP},areverse,${KIRP},areverse,apad=pad_dur=0.06`, '-ar', '48000', '-ac', '1', wav);
  const d = sure(wav);
  t += ONCE[m.id] ?? 0.4;
  S[m.id] = { ...m, bas: t, son: t + d, wav };
  t += d;
}
const SON = Math.ceil((t + 1.4) * 10) / 10;
const n = (x) => Math.round(x * 1000) / 1000;

/* Sahne sınırları: yeni sahne ilk cümlesinden biraz önce girer. */
const sahne = { A: 0, C: S.c1.bas - 0.75, D: S.d1.bas - 0.7, E: S.e1.bas - 0.7, F: S.f1.bas - 0.7, G: S.g1.bas - 0.75 };
const inis = { D: S.d2.son + 0.15, E: S.e2.son + 0.1, F: S.f2.son + 0.1 };

/* Kuşak: anlatım + piyano (konuşurken kısılır) + gece rüzgârı, kuşlar ve porselen tınısı. */
const muz = (ad) => join(KOK, 'public/muzik', `${ad}.m4a`);
const tin = join(V, 'tin.wav');
ff('-f', 'lavfi', '-i', "aevalsrc='(0.5*sin(2*PI*2093*t)+0.3*sin(2*PI*3322*t)+0.16*sin(2*PI*5274*t))*exp(-16*t)+0.5*sin(2*PI*170*t)*exp(-45*t)':d=0.6:s=48000", '-ac', '1', tin);
const girdi = [], suz = [], sesler = [];
metin.forEach((m) => { girdi.push('-i', S[m.id].wav); sesler.push(m.id); });
sesler.forEach((id, i) => suz.push(`[${i}]adelay=${Math.round(S[id].bas * 1000)}[v${i}]`));
suz.push(`${sesler.map((_, i) => `[v${i}]`).join('')}amix=inputs=${sesler.length}:normalize=0,apad=whole_dur=${SON},loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,asplit=2[anl][anahtar]`);
let k = sesler.length;
girdi.push('-ss', '4', '-i', muz('drifting-piano'), '-i', muz('gece-ruzgari'), '-stream_loop', '-1', '-i', muz('kus-sesleri'));
suz.push(`[${k}]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${SON},volume=0.42,afade=t=in:d=0.8,afade=t=out:st=${SON - 1.6}:d=1.6[pi]`);
suz.push('[pi][anahtar]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=700[pk]');
suz.push(`[${k + 1}]aresample=48000,atrim=0:${n(sahne.C)},volume=0.5,afade=t=out:st=${n(sahne.C - 0.8)}:d=0.8[ru]`);
suz.push(`[${k + 2}]aresample=48000,atrim=0:${n(sahne.G - sahne.F)},volume=0.28,afade=t=in:d=0.6,afade=t=out:st=${n(sahne.G - sahne.F - 0.8)}:d=0.8,adelay=${Math.round(sahne.F * 1000)}:all=1[ku]`);
k += 3;
const tinlar = Object.values(inis).map((x) => x + 0.42);
tinlar.forEach((x, i) => { girdi.push('-i', tin); suz.push(`[${k + i}]volume=0.2,adelay=${Math.round(x * 1000)}[t${i}]`); });
suz.push(`[anl][pk][ru][ku]${tinlar.map((_, i) => `[t${i}]`).join('')}amix=inputs=${4 + tinlar.length}:normalize=0:duration=longest,atrim=0:${SON},alimiter=limit=0.89:level=false[cik]`);
ff(...girdi, '-filter_complex', suz.join(';'), '-map', '[cik]', '-ar', '48000', '-ac', '2', join(V, 'ses.wav'));

/* Görseller: dönüş kareleri tek yaprakta (8 × 5), durağan kupa ayrı. */
const HUCRE = 760;
if (!existsSync(join(V, 'donus.webp')) || process.argv.includes('--kupa')) {
  ff('-framerate', '1', '-start_number', '0', '-i', join(BOLUM, 'kupa/%02d.png'), '-frames:v', '1', '-vf', `scale=${HUCRE}:${HUCRE},tile=8x5`, '-c:v', 'libwebp', '-quality', '88', join(V, 'donus.webp'));
  ff('-i', join(BOLUM, 'kupa/39.png'), '-c:v', 'libwebp', '-quality', '92', join(V, 'kupa.webp'));
  ff('-f', 'lavfi', '-i', 'color=gray:s=1080x1920,noise=alls=70:allf=u,format=gray', '-frames:v', '1', join(V, 'doku.png'));
}
const F = join(KOK, 'node_modules/@fontsource-variable/archivo/files');
for (const a of ['latin', 'latin-ext']) copyFileSync(join(F, `archivo-${a}-standard-normal.woff2`), join(V, `archivo-${a}.woff2`));

/* Altyazı: cümle cümle; uzun cümle ses boyunca harf payına göre bölünür. */
const yazilar = metin.flatMap((m) => {
  const parca = (m.y ?? m.s).match(/(?:[^.?!]|\.(?=\d))+[.?!]+/g).map((x) => x.trim());
  const say = parca.reduce((a, p) => a + p.length, 0);
  let b = S[m.id].bas;
  return parca.map((p) => { const d = ((S[m.id].son - S[m.id].bas) * p.length) / say; const o = { p, bas: b, son: b + d, id: m.id }; b += d; return o; });
});
yazilar.forEach((y, i) => { const s = yazilar[i + 1]; const sinir = Object.values(sahne).find((x) => x > y.bas && s && x < s.bas) ?? (s ? s.bas : SON); y.bit = Math.min(sinir, y.son + 1.5); if (!s) y.bit = SON; });

const kupa = (id, x, taban, boy, donen) => `<div class="kupa" id="${id}" style="left:${x - boy / 2}px;top:${taban - boy * 0.762}px;width:${boy}px;height:${boy}px">
  <i style="left:${boy * 0.2}px;top:${boy * 0.715}px;width:${boy * 0.62}px;height:${boy * 0.085}px"></i>
  ${donen ? `<div class="pencere"><img id="${id}-y" alt="" src="donus.webp" style="width:${boy * 8}px;height:${boy * 5}px"></div>` : `<img alt="" src="kupa.webp" style="width:${boy}px;height:${boy}px">`}</div>`;
const sr = (ad, ic) => `<div class="sr" id="s${ad}w"><div class="kam" id="s${ad}k">${ic}</div></div>`;

const html = `<!doctype html>
<html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920"><title>Bir kupa, bir hikâye</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<style>
@font-face{font-family:Archivo;src:url(archivo-latin.woff2);font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(archivo-latin-ext.woff2);font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02BA,U+1E00-1E9F}
body{margin:0;background:#131A47}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Archivo}
#film,.sr,.kam,.sahne{position:absolute;left:0;top:0;width:1080px;height:1920px}
.sr{overflow:hidden;visibility:hidden;box-shadow:-24px 0 50px rgba(8,6,30,.5)}
.kam{transform-origin:540px 900px}
.kupa{position:absolute}.kupa img{display:block;position:absolute;left:0;top:0;max-width:none}
.kupa i{position:absolute;border-radius:50%;background:#1a0a18;opacity:.42;filter:blur(14px)}
.pencere{position:absolute;inset:0;overflow:hidden}
.yazi{position:absolute;left:70px;width:940px;top:160px;height:320px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:830;font-stretch:112%;font-size:82px;line-height:1.08;letter-spacing:-1.5px;text-wrap:balance;opacity:0;text-shadow:0 3px 18px rgba(10,8,30,.45)}
.yazi.kisa{font-size:104px}.yazi b{color:#FFC51B;font-weight:inherit}
.kart-ad{font:800 46px Archivo;font-stretch:88%;fill:#fff;text-anchor:middle}.kart-no{font:850 62px Archivo;fill:#1B2257;text-anchor:middle}
#imza{position:absolute;left:0;width:1080px;top:1622px;text-align:center;color:#fff;font-weight:700;font-size:40px;font-stretch:75%;letter-spacing:.5px;opacity:0}
#doku{position:absolute;left:0;top:0;width:1080px;height:1920px;mix-blend-mode:soft-light;opacity:.32}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1920" data-duration="${SON}" data-fps="30">
<div id="film" class="clip" data-start="0" data-duration="${SON}" data-track-index="1">
${sr('A', C.masa + kupa('mA', 540, 1476, 980, true))}
${sr('C', C.kutuArka + kupa('mC', 540, 960, 700) + C.kutuOn)}
${sr('D', C.sofra + kupa('mD', 540, 1312, 500))}
${sr('E', C.ogrenci + kupa('mE', 800, 1420, 470))}
${sr('F', C.avlu + kupa('mF', 540, 1470, 620))}
${sr('G', C.secim + kupa('mG', 540, 1075, 840, true))}
${yazilar.map((y, i) => `<div class="yazi${y.p.length < 24 ? ' kisa' : ''}" id="y${i}"><span>${y.p.replace(/(sahibi yok|siz bulacaksınız|adres yeri boş|bir tabak fazla|üçüncü kez|hiç kalmıyor|kime gitsin|1, 2 ya da 3|cuma 21\.00)/, '<b>$1</b>')}</span></div>`).join('\n')}
<div id="imza">kartabaski.com</div><img id="doku" alt="" src="doku.png">
</div>
<audio id="kusak" src="ses.wav" data-start="0" data-duration="${SON}" data-track-index="2" data-volume="1"></audio>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
const SON = ${SON}, s = ${JSON.stringify(Object.fromEntries(Object.entries(sahne).map(([a, b]) => [a, n(b)])))}, v = ${JSON.stringify(Object.fromEntries(metin.map((m) => [m.id, [n(S[m.id].bas), n(S[m.id].son)]])))}, inis = ${JSON.stringify(inis)};
const sira = Object.keys(s);
/* Kitap sayfası: yeni sahne sağdan gelir, eskisi altında hafifçe kayar. */
sira.forEach((k, i) => {
  const b = s[k], c = i < sira.length - 1 ? s[sira[i + 1]] : SON;
  tl.set('#s' + k + 'w', { autoAlpha: 1 }, b);
  if (i) tl.fromTo('#s' + k + 'w', { x: 1140 }, { x: 0, duration: .62, ease: 'power3.inOut', immediateRender: false }, b);
  if (i < sira.length - 1) { tl.to('#s' + k + 'w', { x: -240, duration: .62, ease: 'power3.inOut' }, c); tl.set('#s' + k + 'w', { autoAlpha: 0 }, c + .64); }
});
/* Kamera: her karede yavaş yaklaşma. */
const kam = (k, a, z, y) => { const i = sira.indexOf(k), c = i < sira.length - 1 ? s[sira[i + 1]] + .6 : SON; tl.fromTo('#s' + k + 'k', { scale: a, y: 0 }, { scale: z, y: y || 0, duration: c - s[k], ease: 'sine.inOut', immediateRender: false }, s[k]); };
kam('A', 1.13, 1.01, 0); kam('C', 1, 1.06, 0); kam('D', 1, 1.06, 0); kam('E', 1.01, 1.07, 0); kam('F', 1, 1.05, 0);
/* Kupanın dönüşü: yapraktaki kare kare geçiş. */
const don = (id, boy, a, z, b, d, ease) => { const e = gsap.parseEase(ease || 'none'), adet = Math.max(1, Math.round(d * 30)); let son = -1;
  for (let i = 0; i <= adet; i++) { const f = Math.round(a + (z - a) * e(i / adet)); if (f === son) continue; son = f; tl.set('#' + id + '-y', { x: -(f % 8) * boy, y: -Math.floor(f / 8) * boy }, b + (d * i) / adet); } };
don('mA', 980, 0, 9, 0, v.b1[0], 'none'); don('mA', 980, 9, 17, v.b1[0], v.b2[0] - v.b1[0] - .1, 'none'); don('mA', 980, 17, 39, v.b2[0] - .1, 1.15, 'power2.out');
tl.fromTo('#a-huzme', { opacity: .13 }, { opacity: .24, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
/* Kutu */
tl.fromTo('#mC', { y: -420, rotation: -7 }, { y: 0, rotation: 0, duration: .9, ease: 'power2.out', immediateRender: false }, s.C + .35);
tl.to('#mC', { y: 560, duration: .75, ease: 'power2.in' }, s.C + 1.55);
tl.fromTo('#c-kapak', { y: 0 }, { y: 10, duration: .12, yoyo: true, repeat: 1 }, s.C + 2.28);
const kal = v.c1[0] + 1.7;
tl.fromTo('#c-el', { x: 620, y: 420 }, { x: -190, y: -150, duration: .85, ease: 'power3.out', immediateRender: false }, kal);
tl.to('#c-el', { x: -196, y: -142, duration: .22, ease: 'sine.inOut', yoyo: true, repeat: 3 }, kal + .95);
tl.to('#c-el', { x: 30, y: 40, duration: .8, ease: 'power2.inOut' }, kal + 1.95);
/* Sofra */
tl.fromTo('#d-tasi', { y: 760 }, { y: 0, duration: 1.25, ease: 'power3.out', immediateRender: false }, v.d2[0] - .35);
tl.to(['#d-e1', '#d-e2'], { y: 900, duration: .95, ease: 'power2.in' }, v.d2[0] + 1.5);
tl.fromTo('#d-gunes', { y: 0 }, { y: 64, duration: s.E - s.D, ease: 'none' }, s.D);
tl.fromTo('#d-perde', { skewX: 0 }, { skewX: 2.4, transformOrigin: '0% 0%', duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: 3 }, s.D);
tl.fromTo('#d-perde2', { skewX: 0 }, { skewX: 1.8, transformOrigin: '100% 0%', duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: 3 }, s.D);
/* Öğrenci */
tl.fromTo('#e-kisi', { y: 0 }, { y: 9, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: 4 }, s.E);
tl.fromTo('.e-carpi', { opacity: 0 }, { opacity: 1, duration: .1, stagger: .085, immediateRender: false }, v.e1[0]);
tl.fromTo('.yildiz', { opacity: 1 }, { opacity: .25, duration: .8, stagger: .3, yoyo: true, repeat: 3 }, s.E);
tl.fromTo('#e-huzme', { opacity: .3 }, { opacity: .46, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: 3 }, s.E);
/* Avlu: bardaklar birer birer gider */
tl.fromTo('#f-kus', { x: -120, y: 40 }, { x: 240, y: -90, duration: s.G - s.F, ease: 'none' }, s.F);
tl.fromTo('#f-tepsi', { y: 300 }, { y: 0, duration: 1, ease: 'power3.out', immediateRender: false }, s.F + .2);
['1', '4', '2', '6', '3', '5'].forEach((c, i) => { const yon = i % 2 ? 1 : -1, b = v.f2[0] + .5 + i * .52; tl.to('#f-c' + c, { y: -150, duration: .32, ease: 'power2.out' }, b); tl.to('#f-c' + c, { x: yon * 1000, duration: .5, ease: 'power2.in' }, b + .28); });
tl.fromTo('.buhar', { opacity: 0, y: 30 }, { opacity: .55, y: -10, duration: .9, stagger: .15, ease: 'sine.out' }, s.F + .9);
tl.to('.buhar', { opacity: 0, y: -70, duration: 1.1, stagger: .15, ease: 'sine.in' }, s.F + 2.4);
/* Kupa boş kalan yere iner: ya ona giderse? */
[['D', '#mD'], ['E', '#mE'], ['F', '#mF']].forEach(([k, id]) => {
  tl.set(id, { opacity: 0 }, s[k]); tl.fromTo(id, { y: -190, opacity: 0, rotation: -5 }, { y: 0, opacity: 1, rotation: 0, duration: .46, ease: 'power2.in', immediateRender: false }, inis[k]);
  tl.to(id, { scaleY: .965, transformOrigin: '50% 76%', duration: .07, yoyo: true, repeat: 1 }, inis[k] + .46);
});
/* Seçim */
don('mG', 840, 24, 39, s.G + .1, 1.3, 'power2.out');
tl.fromTo('#g-halka', { scale: .92, transformOrigin: '50% 50%' }, { scale: 1.06, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 7 }, s.G);
[1, 2, 3].forEach((k) => { const b = v.g2[0] + [0, .335, .7][k - 1] * (v.g2[1] - v.g2[0]);
  tl.fromTo('#g-k' + k, { y: 900 }, { y: 0, duration: .55, ease: 'back.out(1.25)', immediateRender: false }, b - .12);
  tl.to('#g-k' + k, { y: -26, duration: .34, ease: 'sine.inOut', yoyo: true, repeat: 1 }, v.g3[0] + .5 + k * .3); });
tl.fromTo('#imza', { opacity: 0 }, { opacity: 1, duration: .5 }, v.g3[0] + 1.6);
/* Altyazı */
${JSON.stringify(yazilar.map((y) => [n(y.bas), n(y.bit)]))}.forEach(([b, c], i, h) => {
  tl.fromTo('#y' + i, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .26, ease: 'power2.out' }, Math.max(0, b - .08));
  if (i < h.length - 1) tl.to('#y' + i, { opacity: 0, duration: .14 }, Math.max(b + .4, c - .2));
});
window.__timelines.main = tl;
</script></body></html>`;
writeFileSync(join(V, 'index.html'), html);
console.log('süre', SON, JSON.stringify(sahne), JSON.stringify(inis));
