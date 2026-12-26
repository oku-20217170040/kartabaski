// Hikâye defterini (docs/DINI_HIKAYELER.md) video şablonlarına çevirir: lib/video/hikayeler.json
//   node tools/hikaye/cevir.mjs
// esles.txt, satır satır: <no> <kime> <mekân>[,<sahne>:<mekân>…] [<şarkı>]
//   kime: a anne, b baba, s sevgili, r arkadaş / komşu, h hoca / usta, k kendime, d dede / nine, e evlat, x kardeş
//   sahne: 0 açılış, 1–5 sahneler, 6 son. Mekân o sahneden sonra da sürer.
// Mekân fotoğrafı public/video-zemin içinde yoksa YEDEK kullanılır; fotoğraf eklenince yeniden çalıştırmak yeter.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const KIME = { a: 'anne', b: 'baba', s: 'sevgili', r: 'arkadas', h: 'hoca', k: 'kendim', d: 'buyuk', e: 'evlat', x: 'kardes' };
const DUYGU = { Hüzün: 'huzun', Umut: 'umut', Sevinç: 'sevinc', Tebessüm: 'tebessum', Huzur: 'huzur' };
const YEDEK = { sinif: 'pencere', kitaplik: 'gul', gar: 'gece', sofra: 'pencere', firin: 'dukkan', zeytin: 'sabah', kapi: 'pencere', koy: 'sabah', durak: 'yagmur', sahil: 'col', park: 'sabah', masa: 'sahur', ofis: 'yagmur', kudus: 'cami' };
/** Telifsiz fon müziği: önce defterdeki "Fon", yoksa duyguya göre. */
const FON = { huzun: ['duduk-yagmur', 'drifting-piano'], umut: ['drifting-piano', 'duduk-su'], sevinc: ['spring-at-last', 'good-vibes'], tebessum: ['good-vibes', 'dancing'], huzur: ['duduk-su', 'duduk'] };
const FILISTIN = ['falastin', 'forgotten', 'on-the-nature-of-daylight', 'aksa-genc', 'palestine', 'aksa-kuskaya', 'taweel-al-shawq'];
/** Altına satış cümlesi yazılmayanlar (hüzünlülerin yanında). */
const AGIR = (n) => (n >= 107 && n <= 128) || [49, 157, 158, 174, 177].includes(n);

const sarkilar = JSON.parse(read('./sarkilar.json'));
const parcalar = JSON.parse(read('../../lib/video/muzikler.json'));
const ilahi = new Map(Object.entries(sarkilar).map(([id, s]) => [s.ad, id]));
const esles = new Map(read('./esles.txt').trim().split('\n').map((l) => { const [n, ...rest] = l.split(' '); return [Number(n), rest]; }));
const yer = (ad) => {
  const foto = (x) => existsSync(new URL(`../../public/video-zemin/${x}.webp`, import.meta.url));
  const found = foto(ad) ? ad : YEDEK[ad];
  if (!found || !foto(found)) throw new Error(`Mekân fotoğrafı yok: ${ad}`);
  return `r-${found}`;
};

const out = read('../../docs/DINI_HIKAYELER.md').split(/^### /m).slice(1).map((b) => {
  const [, no, ad] = b.match(/^(\d+)\. (.+)/); const n = Number(no);
  const g = (k) => [...b.matchAll(new RegExp(`^- ${k}: (.+)$`, 'gm'))].map((m) => m[1]);
  const [kime, yerler, sarkiAdi] = esles.get(n) ?? [];
  if (!kime) throw new Error(`Eşleşmesi yok: ${n}`);
  const duygu = DUYGU[g('Duygu')[0]];
  const steps = yerler.split(',').map((y) => (y.includes(':') ? y.split(':') : ['0', y]));
  const zemin = Array.from({ length: g('Sahne').length + 2 }, (_, i) => yer(steps.filter(([at]) => Number(at) <= i).pop()[1]));
  const fon = parcalar.find((p) => p.ad === g('Fon')[0])?.id ?? FON[duygu][n % 2];
  const sarki = ilahi.get(g('İlahi')[0]) ?? (n >= 107 && n <= 128 ? FILISTIN[n % FILISTIN.length] : sarkiAdi);
  if (!sarkilar[sarki]) throw new Error(`Şarkısı yok: ${n} ${sarki}`);
  return {
    id: `h-${n}`, ad, duygu, kime: [...kime].map((k) => { if (!KIME[k]) throw new Error(`Bilinmeyen kime: ${n} ${k}`); return KIME[k]; }), kupada: g('Kupada')[0], hook: g('Açılış')[0], satir: g('Sahne'), son: g('Son')[0],
    zemin, fon, sarki, ...(duygu === 'huzun' || AGIR(n) ? { agir: true } : {}),
  };
});
const row = (o) => JSON.stringify(o);
writeFileSync(new URL('../../lib/video/hikayeler.json', import.meta.url), `[\n${out.map(row).join(',\n')}\n]\n`);
writeFileSync(new URL('../../lib/video/hikaye-sarkilari.json', import.meta.url), `{\n${Object.entries(sarkilar).map(([k, v]) => `${row(k)}: ${row(v)}`).join(',\n')}\n}\n`);
const bag = (s) => `[${s.ad}](https://youtu.be/${s.yt}), ${s.kim} · [TikTok](https://www.tiktok.com/search?q=${encodeURIComponent(`${s.ad} ${s.kim}`)})`;
const DUYGU_AD = Object.fromEntries(Object.entries(DUYGU).map(([a, b]) => [b, a]));
writeFileSync(new URL('../../docs/HIKAYE_SARKILARI.md', import.meta.url), `# Hangi hikâyeye hangi şarkı

${out.length} hikâye şablonunun her biri için bilinen bir şarkı. **Kayıtların hakkı sahiplerindedir:** siteye konmaz, indirilmez; yalnız bağlantısı burada ve yönetici panelindeki hikâye kartında durur. Paylaşırken uygulamanın kendi müzik listesinden eklenir. TikTok bağlantıları arama açar.

Bu dosya \`node tools/hikaye/cevir.mjs\` ile üretilir; şarkı değiştirmek için \`tools/hikaye/sarkilar.json\` ve \`esles.txt\`.

| No | Hikâye | Duygu | Şarkı |
|---|---|---|---|
${out.map((h) => `| ${h.id.slice(2)} | ${h.ad} | ${DUYGU_AD[h.duygu]} | ${bag(sarkilar[h.sarki])} |`).join('\n')}
`);
const eksik = [...new Set([...esles.values()].flatMap(([, y]) => y.split(',').map((x) => x.split(':').pop())))].filter((x) => yer(x) !== `r-${x}`);
console.log(out.length, 'hikâye,', new Set(out.map((h) => h.sarki)).size, 'şarkı. Yedek kullanan mekân:', eksik.join(', ') || 'yok');
