// Oto mod: tasarıma bakıp hook, şablon, renk, müzik ve ismi kendisi seçer (saf, testli).
import type { Plan } from './model';
import { HOOKS, Occasion, applyHook } from './hook';
import { autoDini } from './dini';
import { PALETTES, TEMPLATES, applyTemplate, pick } from './sablonlar';

export interface AutoInput {
  /** Tasarımdaki yazılar. */
  texts: string[];
  /** Tasarımın baskın rengi (yoksa null). */
  color: string | null;
  hasPhoto: boolean;
}

const RULES: [Occasion, RegExp][] = [
  ['dogum', /doğum|doğdun|yaşın|yaşlar|happy b[iı]rthday/],
  ['dini', /[\u0621-\u064A]|bismill|besmele|allah|elhamd|sübhan|estağf|rabbi|kandil|cumalar|bayramınız|bayramımız|umre|kâbe|tevekkül|inşirah|âmin|hadis-|(hoş geldin|şehr-i|mübarek|hayırlı|11 ayın sultanı) (ya )?(şehr-i )?(ramazan|cuma)|ramazan(-ı| ayı| şerif| bayramı|ınız|ımız)| (ayet|dua|duası|duam|namaz|sabır|şükür|nasip|kısmet|hacı|hadis|kur['’]?an(-ı)?|kur['’]?an['’]?(ı|da|la))( |$)/],
  ['sevgi', /sevgi|aşk|seviyorum|love|kalbim|eşim|karım|kocam|nişan|evlilik|yıldönümü|yıl dönümü/],
  ['aile', / (anne|anan|baba|dede|nine|abla|abi|teyze|halam|dayı|amca|kardeş|öğretmen)/],
  ['taraftar', / (şampiyon|taraftar|gol|maç|tribün|kaptan)/],
  ['is', / (ltd|a\.ş|şirket|holding|ofis|www\.|müdür|ekib|ekip)|\.com/],
  ['kahve', / (kahve|çay|coffee|latte|espresso|fincan|yudum|mola)/],
];
const TEMPLATE_FOR: Record<Exclude<Occasion, 'dini'>, string[]> = {
  genel: ['kar-ta', 'buyuk-lansman', 'ritim-dansi', 'hizli-kesim', 'renk-gecidi', 'seksenler', 'surpriz',
    'agir-cekim', 'uzay-yolculugu', 'cizgi-roman', 'son-dakika', 'kupa-yagmuru', 'ikiz-dans', 'tribun-dalgasi', 'film-fragmani', 'renk-sarmali', 'geri-sayim', 'disko', 'buyuk-harf',
    'orkestra', 'ses-tablosu', 'dj-gecesi', 'davulcu', 'canli-ekolayzer', 'dans-pisti', 'stadyum', 'kivilcim', 'nota-yagmuru'],
  hediye: ['kar-ta', 'surpriz', 'ritim-dansi', 'buyuk-lansman', 'agir-cekim', 'film-fragmani', 'son-dakika', 'ikiz-dans', 'geri-sayim', 'cizgi-roman'],
  dogum: ['dogum-gunu', 'surpriz', 'geri-sayim', 'cizgi-roman'], sevgi: ['kalp-atisi', 'muzik-kutusu', 'sevgiliye', 'yil-donumu', 'film-fragmani'], aile: ['kar-ta', 'ritim-dansi', 'surpriz', 'agir-cekim', 'film-fragmani'],
  is: ['kurumsal', 'buyuk-lansman', 'vitrin-turu', 'agir-cekim'], kahve: ['mutfak-orkestrasi', 'kahve-molasi', 'ritim-dansi', 'gunaydin', 'pazartesi', 'caz-gecesi'], taraftar: ['taraftar', 'hizli-kesim', 'tribun-dalgasi', 'geri-sayim'],
};

const low = (s: string) => s.toLocaleLowerCase('tr-TR');

export function occasionOf({ texts, hasPhoto }: Pick<AutoInput, 'texts' | 'hasPhoto'>): Occasion {
  const all = ` ${low(texts.join(' ')).replace(/\s+/g, ' ')}`;
  return RULES.find(([, re]) => re.test(all))?.[0] ?? (hasPhoto ? 'hediye' : 'genel');
}

const LETTERS = 'a-zA-ZçğıöşüâîûÇĞİÖŞÜÂÎÛ';
const NAME = new RegExp(`^[${LETTERS}]{2,14}$`);
const AFTER = new RegExp(`(?:doğdun|DOĞDUN|Doğdun)[ ,]+([${LETTERS}]+)`);
const NOT_NAMES = new Set(('iyi ki doğdun varsın mutlu yıllar yaşlar nice canım annem babam anne baba dede eşim aşkım sevgilim kahve çay love you happy birthday best mom dad coffee '
  + 'seni seviyorum en dünyanın günaydın hoş geldin the and ile ve için bir bu benim senin bizim öğretmenim kardeşim abim ablam').split(' '));

/** Tasarımda tek başına duran ya da "doğdun"dan sonra gelen isim; emin olunamazsa boş. */
export function nameIn(texts: string[]): string {
  const title = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + low(s.slice(1));
  const isName = (w: string) => NAME.test(w) && !NOT_NAMES.has(low(w));
  for (const t of texts) {
    const after = AFTER.exec(t.replace(/\s+/g, ' '))?.[1];
    if (after && isName(after)) return title(after);
  }
  const alone = texts.map((t) => t.trim()).find((t) => isName(t) && t.charAt(0) !== low(t.charAt(0)));
  return alone ? title(alone) : '';
}

function hsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}

/** RGBA piksellerden en çok geçen canlı renk; beyaz, siyah ve griler sayılmaz. */
export function vividColor(data: ArrayLike<number>): string | null {
  const bins = new Map<number, [n: number, r: number, g: number, b: number]>();
  let seen = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    seen += 1;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b);
    if (max < 60 || (max - Math.min(r, g, b)) / max < 0.35) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0] += 1; bin[1] += r; bin[2] += g; bin[3] += b;
    bins.set(key, bin);
  }
  const top = Array.from(bins.values()).sort((a, b) => b[0] - a[0])[0];
  if (!top || top[0] < seen * 0.004) return null;
  return `#${[1, 2, 3].map((i) => Math.round(top[i] / top[0]).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Tasarımın rengine en yakın hazır renk takımı. */
export function paletteFor(color: string) {
  const { h } = hsl(color);
  const far = (hex: string) => { const p = hsl(hex); return p.s < 0.25 ? 999 : Math.min(Math.abs(p.h - h), 360 - Math.abs(p.h - h)); };
  return PALETTES.reduce((best, p) => (far(p.a) < far(best.a) ? p : best));
}

/** Tek dokunuşla bütün kurgu. Her çağrı başka bir hook ve başka bir deneme verir. */
export function autoPlan(input: AutoInput, now: Plan, musicOf: (id: string | null) => string[], random: () => number = Math.random): Plan {
  const occasion = occasionOf(input);
  const said = low(input.texts.join(' '));
  if (occasion === 'dini') return autoDini(said, now, random);
  const choices = [...TEMPLATE_FOR[occasion], ...(occasion === 'aile' && /anne/.test(said) ? ['anneme'] : []), ...(occasion === 'aile' && /baba/.test(said) ? ['babama'] : []), ...(occasion === 'aile' && /öğretmen/.test(said) ? ['ogretmenime'] : [])];
  const fresh = choices.filter((id) => id !== now.template);
  const chosen = pick(fresh.length ? fresh : choices, random);
  const template = TEMPLATES.find((t) => t.id === chosen)!;
  const used = now.scenes[0]?.hook ? now.scenes[0].text : '';
  let plan = applyTemplate(template, { ...now, name: now.name || nameIn(input.texts) });
  plan = applyHook(plan, pick(HOOKS.filter((x) => x.for.includes(occasion) && x.text !== used), random));
  // Marka şablonunun rengi değişmez; diğerleri tasarımın rengine uyar.
  if (input.color && plan.template !== 'kar-ta') {
    const p = paletteFor(input.color);
    plan = { ...plan, background: { ...plan.background, a: p.a, b: p.b }, ink: p.ink, accent: p.accent };
  }
  const music = musicOf(plan.music.id);
  if (music.length) plan = { ...plan, music: { ...plan.music, id: pick(music, random) } };
  // Oto videoda imza her zaman vardır.
  return { ...plan, sign: true };
}
