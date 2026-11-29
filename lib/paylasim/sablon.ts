// Günlük şablon paylaşımı: hazır şablonun kupa üstündeki görseli (testli, saf).
// Görseller `tools/vitrin-uret/` ile üretilir: `public/sosyal/<kimlik>.jpg` + `lib/sosyal-sablon.json`.
import liste from '../sosyal-sablon.json';
import { PHONE_DISPLAY } from '../constants';
import { SITE_URL } from '../site';

export interface SosyalSablon { id: string; ad: string; grup: string; slug: string }

export const SOSYAL_SABLONLAR: SosyalSablon[] = liste;
export const YILBASI = 'Yılbaşı';

export const sablonDosyasi = (id: string) => `sosyal/${id}.jpg`;
export const sablonGorseli = (id: string) => `${SITE_URL}/${sablonDosyasi(id)}`;
export const sablonBaglantisi = (t: SosyalSablon) => `${SITE_URL}/sablonlar/${t.slug}`;

/** Yılbaşı şablonları yalnız kasım ve aralıkta (Türkiye saatiyle) paylaşılır. */
const yilbasiZamani = (at: number) => [10, 11].includes(new Date(at + 3 * 3600_000).getUTCMonth());

/** Başlıklar art arda gelmesin diye sırayla birer birer alınır. */
function karistir(list: SosyalSablon[]): SosyalSablon[] {
  const groups = new Map<string, SosyalSablon[]>();
  for (const t of list) groups.set(t.grup, [...(groups.get(t.grup) ?? []), t]);
  const lists = Array.from(groups.values());
  const out: SosyalSablon[] = [];
  for (let i = 0; out.length < list.length; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

/**
 * O gün paylaşılacak şablon: önce hiç paylaşılmamış olan, hepsi paylaşıldıysa en eskisi.
 * Mevsiminde yılbaşı şablonları bir gün arayla öne geçer.
 */
export function sablonSec(
  templates: SosyalSablon[], usedAt: Record<string, number>, at: number, last?: string
): SosyalSablon | null {
  const season = yilbasiZamani(at);
  const allowed = templates.filter((t) => season || t.grup !== YILBASI);
  const fresh = allowed.filter((t) => usedAt[t.id] === undefined);
  const pool = fresh.length ? fresh : [...allowed].sort((a, b) => usedAt[a.id] - usedAt[b.id]).slice(0, 1);
  const lastGroup = templates.find((t) => t.id === last)?.grup;
  const ny = pool.filter((t) => t.grup === YILBASI);
  const others = karistir(pool.filter((t) => t.grup !== YILBASI));
  const first = season && lastGroup !== YILBASI ? [...ny, ...others] : [...others, ...ny];
  // Karışık başlıklarda da bir öncekiyle aynı başlık gelmesin.
  return first.find((t) => t.grup !== lastGroup) ?? first[0] ?? null;
}

const etiketler = (t: SosyalSablon) => [
  '#kişiyeözelkupa', '#kupabaskı', '#hediyefikirleri', ...(t.grup === YILBASI ? ['#yılbaşıhediyesi'] : ['#kupa']), '#kartabaski',
].join(' ');
const baslik = (t: SosyalSablon) => `☕ ${t.ad} (${t.grup} şablonu)`;

export function sablonMetni(t: SosyalSablon): string {
  return [
    baslik(t), '',
    'Bu hazır şablonu seçin, isminizi yazın, kupanın üstünde görün.', '',
    `📲 Sipariş için WhatsApp: ${PHONE_DISPLAY}`,
    `👉 ${sablonBaglantisi(t)}`, '',
    etiketler(t),
  ].join('\n');
}

/** Sınırlı alanlar (Threads, Pinterest). */
export const sablonKisa = (t: SosyalSablon, max: number) =>
  [baslik(t), 'Seçin, isminizi yazın, kupanın üstünde görün.', `👉 ${sablonBaglantisi(t)}`].join('\n').slice(0, max);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const sablonTelegram = (t: SosyalSablon) =>
  [`<b>${esc(baslik(t))}</b>`, '', 'Bu hazır şablonu seçin, isminizi yazın, kupanın üstünde görün.', '', `👉 ${sablonBaglantisi(t)}`].join('\n');
