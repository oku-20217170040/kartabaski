/**
 * Serinin sabit kapağı (1080×1920): sarı zemin, film karesi, büyük bölüm numarası.
 * Instagram profilde kapağın ortasını gösterir; yazı ve görsel 240–1680 arasında kalır.
 *   node tools/seri/kapak.mjs bolum-1      bolum-1/kapak.json {no, baslik, kare, x, y, boy} → bolum-1/kapak.jpg
 * kare: bölüm klasöründeki görsel; boy: görselin genişliği (px), x/y: kaydırma.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BU = dirname(fileURLToPath(import.meta.url));
const BOLUM = join(BU, process.argv[2] ?? 'bolum-1');
const k = JSON.parse(readFileSync(join(BOLUM, 'kapak.json'), 'utf8'));
const url = (f) => pathToFileURL(f).href;
const F = join(BU, '../../node_modules/@fontsource-variable/archivo/files');
const html = `<!doctype html><meta charset="UTF-8"><style>
@font-face{font-family:Archivo;src:url(${url(join(F, 'archivo-latin-standard-normal.woff2'))});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(${url(join(F, 'archivo-latin-ext-standard-normal.woff2'))});font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02BA,U+1E00-1E9F}
body{margin:0;width:1080px;height:1920px;background:#FFC51B;font-family:Archivo;color:#1B2257;position:relative;overflow:hidden}
div{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap}
.seri{top:278px;font-weight:820;font-stretch:112%;font-size:78px;letter-spacing:-2px}
.kare{top:408px;height:800px;overflow:hidden;background:#0B1030}
.kare img{position:absolute;left:${k.x}px;top:${k.y}px;width:${k.boy}px}
.no{top:1222px;font-weight:900;font-stretch:104%;font-size:216px;line-height:1.05;letter-spacing:-9px}
.ad{top:1462px;font-weight:760;font-stretch:100%;font-size:${k.baslik.length > 20 ? 76 : 92}px;letter-spacing:-2px;color:#CF3128}
</style><div class="seri">Bir kupa, bir hikâye</div><div class="kare"><img src="${url(join(BOLUM, k.kare))}"></div><div class="no">${k.no}. Bölüm</div><div class="ad">${k.baslik}</div>`;
const G = mkdtempSync(join(tmpdir(), 'kapak-'));
writeFileSync(join(G, 'k.html'), html);
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((x) => x && existsSync(x));
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(G, 'p')}`, '--window-size=1080,1920', '--virtual-time-budget=3000', `--screenshot=${join(G, 'k.png')}`, url(join(G, 'k.html'))], { stdio: 'ignore', timeout: 60000 });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(G, 'k.png'), '-q:v', '2', join(BOLUM, 'kapak.jpg')]);
try { rmSync(G, { recursive: true, force: true }); } catch { /* Chrome profili birazdan bırakır */ }
console.log(join(BOLUM, 'kapak.jpg'));
