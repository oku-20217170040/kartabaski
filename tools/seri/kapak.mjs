/**
 * Dizinin sabit kapağı (1080×1920): filmin gece masası, bölüm numarası kupanın üstünde.
 *   node tools/seri/kapak.mjs bolum-1 [--yazi]     bolum-1/kapak.json {no, baslik} → bolum-1/kapak.jpg
 * Yalnız numara ve başlık değişir. --yazi: sahneyi yeniden çizmez, yalnız yazıyı değiştirir.
 * Instagram profilde kapağın ortasını (3:4) gösterir; yazı ve kupa 240–1680 arasında kalır.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BU = dirname(fileURLToPath(import.meta.url));
const BOLUM = join(BU, process.argv[2] ?? 'bolum-1');
const k = JSON.parse(readFileSync(join(BOLUM, 'kapak.json'), 'utf8'));
if (!Number.isInteger(k.no) || k.no < 1) throw new Error('kapak.json: no bir sayı olmalı');
if (!k.baslik || k.baslik.length > 20) throw new Error('kapak.json: baslik en çok 20 harf olmalı');
const url = (f) => pathToFileURL(f).href;
const F = join(BU, '../../node_modules/@fontsource-variable/archivo/files');
const YAZI = `@font-face{font-family:Archivo;src:url(${url(join(F, 'archivo-latin-standard-normal.woff2'))});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(${url(join(F, 'archivo-latin-ext-standard-normal.woff2'))});font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02BA,U+1E00-1E9F}`;
const G = mkdtempSync(join(tmpdir(), 'kapak-'));
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((x) => x && existsSync(x));

function cek(html, en, boy, cikti) {
  writeFileSync(join(G, 'k.html'), `<!doctype html><meta charset="UTF-8"><style>${YAZI}${html}`);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', '--allow-file-access-from-files', '--default-background-color=00000000', `--user-data-dir=${join(G, 'p')}`, `--window-size=${en},${boy}`, '--virtual-time-budget=3000', `--screenshot=${cikti}`, url(join(G, 'k.html'))], { stdio: 'ignore', timeout: 60000 });
}

const KARE = join(BOLUM, 'kapak-kare.jpg');
if (!process.argv.includes('--yazi')) {
  // Kupanın baskısı: dev numara ve "bölüm". İki haneli numara kupaya sığsın diye daralır.
  mkdirSync(join(BOLUM, 'kupa'), { recursive: true });
  cek(`html,body{margin:0;width:2000px;height:1300px;overflow:hidden}div{position:absolute;left:0;right:0;text-align:center;font-family:Archivo;color:#1B2257}
.n{top:-30px;font-weight:900;font-size:1230px;line-height:.95;font-stretch:${k.no > 9 ? 70 : 125}%}.b{top:1050px;font-weight:840;font-size:200px;font-stretch:112%;line-height:1;color:#CF3128;letter-spacing:-3px}
</style><div class="n">${k.no}</div><div class="b">bölüm</div>`, 2000, 1300, join(BOLUM, 'kupa', 'numara.png'));
  const blender = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe';
  execFileSync(blender, ['-b', '--factory-startup', '-P', join(BU, 'film.py'), '--', 'kapak', BOLUM, G, '0', '100'], { stdio: 'ignore', env: { ...process.env, ORNEK: process.env.ORNEK ?? '96' } });
  const cizilen = join(G, 'kapak-0000.jpg');
  if (!existsSync(cizilen)) throw new Error('Blender kareyi çizemedi');
  writeFileSync(KARE, readFileSync(cizilen));
}

cek(`body{margin:0;width:1080px;height:1920px;font-family:Archivo;color:#fff;position:relative;overflow:hidden;background:#05060F url(${url(KARE)}) 0 0/1080px 1920px}
i{position:absolute;left:0;top:1290px;width:1080px;height:630px;background:linear-gradient(transparent,rgba(9,6,14,.72) 26%,rgba(9,6,14,.72) 45%,rgba(9,6,14,.5))}
div{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap}
.seri{top:292px;font-weight:860;font-stretch:118%;font-size:104px;line-height:1.08;letter-spacing:-3px}
.ad{top:1412px;font-weight:840;font-stretch:108%;font-size:${k.baslik.length > 18 ? 86 : 104}px;letter-spacing:-2px;color:#FFC51B}
</style><i></i><div class="seri">Bir kupa,<br>bir hikâye</div><div class="ad">${k.baslik}</div>`, 1080, 1920, join(G, 'k.png'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(G, 'k.png'), '-vf', 'scale=1080:1920:flags=lanczos', '-pix_fmt', 'yuvj444p', '-q:v', '1', join(BOLUM, 'kapak.jpg')]);
try { rmSync(G, { recursive: true, force: true }); } catch { /* Chrome profili birazdan bırakır */ }
console.log(join(BOLUM, 'kapak.jpg'));
