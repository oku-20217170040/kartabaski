// Hikâye defterini (docs/DINI_HIKAYELER.md) video şablonlarına çevirir: lib/video/hikayeler.json
//   node tools/hikaye/cevir.mjs
// esles.txt, satır satır: <no> <kime> <mekân>[,<sahne>:<mekân>…] [<şarkı>]
//   kime: a anne, b baba, s sevgili, r arkadaş / komşu, h hoca / usta, k kendime, d dede / nine, e evlat, x kardeş
//   Mekânlar artık çizilmez (videolar stüdyo ışığında, lansman havasındadır); defterde dursun diye saklanır.
// lansman.txt: videoda görünen iki sahne ve gerekiyorsa daha uygun şarkı.
import { readFileSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const KIME = { a: 'anne', b: 'baba', s: 'sevgili', r: 'arkadas', h: 'hoca', k: 'kendim', d: 'buyuk', e: 'evlat', x: 'kardes' };
const DUYGU = { Hüzün: 'huzun', Umut: 'umut', Sevinç: 'sevinc', Tebessüm: 'tebessum', Huzur: 'huzur' };
/** Telifsiz fon müziği duyguya göredir; ağır hikâyede önce defterdeki "Fon". */
const FON = { huzun: ['drifting-piano', 'duduk-yagmur'], umut: ['spring-at-last', 'drifting-piano'], sevinc: ['good-vibes', 'spring-at-last'], tebessum: ['good-vibes', 'dancing'], huzur: ['spring-at-last', 'city-lights'] };
const FILISTIN = ['falastin', 'forgotten', 'on-the-nature-of-daylight', 'aksa-genc', 'palestine', 'aksa-kuskaya', 'taweel-al-shawq'];
/** Altına satış cümlesi yazılmayanlar (hüzünlülerin yanında). */
const AGIR = (n) => (n >= 107 && n <= 128) || [49, 157, 158, 174, 177].includes(n);

const sarkilar = JSON.parse(read('./sarkilar.json'));
const parcalar = JSON.parse(read('../../lib/video/muzikler.json'));
const ilahi = new Map(Object.entries(sarkilar).map(([id, s]) => [s.ad, id]));
const esles = new Map(read('./esles.txt').trim().split('\n').map((l) => { const [n, ...rest] = l.split(' '); return [Number(n), rest]; }));
const lansman = new Map(read('./lansman.txt').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => { const [n, ...rest] = l.split(' '); return [Number(n), rest]; }));

const out = read('../../docs/DINI_HIKAYELER.md').split(/^### /m).slice(1).map((b) => {
  const [, no, ad] = b.match(/^(\d+)\. (.+)/); const n = Number(no);
  const g = (k) => [...b.matchAll(new RegExp(`^- ${k}: (.+)$`, 'gm'))].map((m) => m[1]);
  const [kime, , sarkiAdi] = esles.get(n) ?? [];
  const [sec, yeniSarki] = lansman.get(n) ?? [];
  if (!kime || !sec) throw new Error(`Eşleşmesi yok: ${n}`);
  const duygu = DUYGU[g('Duygu')[0]];
  const agir = duygu === 'huzun' || AGIR(n);
  const fon = (agir && parcalar.find((p) => p.ad === g('Fon')[0])?.id) || FON[duygu][n % 2];
  const sarki = yeniSarki ?? ilahi.get(g('İlahi')[0]) ?? (n >= 107 && n <= 128 ? FILISTIN[n % FILISTIN.length] : sarkiAdi);
  if (!sarkilar[sarki]) throw new Error(`Şarkısı yok: ${n} ${sarki}`);
  return {
    id: `h-${n}`, ad, duygu, kime: [...kime].map((k) => { if (!KIME[k]) throw new Error(`Bilinmeyen kime: ${n} ${k}`); return KIME[k]; }), kupada: g('Kupada')[0], hook: g('Açılış')[0], satir: g('Sahne'), son: g('Son')[0],
    sec: [...sec].map(Number), fon, sarki, ...(agir ? { agir: true } : {}),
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
console.log(out.length, 'hikâye,', new Set(out.map((h) => h.sarki)).size, 'şarkı.');
