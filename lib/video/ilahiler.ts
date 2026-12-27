// Çok dinlenen ilahiler ve her birinin kendi video taslağı (yalnız yönetici görür).
// Ses dosyaları `data/ilahi-ses/<id>.mp3` altındadır ve yalnız yönetici oturumuyla `/api/admin/ilahi-ses/[id]` üzerinden sunulur.
// Yazılar kendi cümlelerimizdir, şarkı sözü alıntılanmaz (saf, testli).
import { hookBeats } from './zaman';
import { BackgroundId, LightId, MAX_SECONDS, MoveId, ParticleId, Plan, Scene, TextAnimId, TransitionId } from './model';
import type { Track } from './muzikler';
import type { VideoTemplate } from './sablonlar';

export const HAVALAR = { sakin: 'Sakin', ritimli: 'Ritimli' } as const;
export type Hava = keyof typeof HAVALAR;

export interface Ilahi {
  id: string; ad: string; kim: string;
  /** Dakikadaki vuruş; kaydın kendisinden ölçüldü. */
  bpm: number;
  /** Kaydın toplam süresi (saniye). */
  sure: number;
  /** Nakaratın kayıttaki saniyesi: ses buradan başlatılır. `tahmini`: şarkının adı o anda duyularak doğrulanamadı. */
  nakarat: number; tahmini?: boolean;
  /** Şarkının kendi havası; öbürü de her zaman seçilebilir. */
  hava: Hava;
  bg: [BackgroundId, string, string]; ink: string; accent: string; font: string;
  light?: LightId; particles?: ParticleId;
  hook: string;
  satir: [string, string, string];
  /** Şarkının hikâyesine uyan açılış ve kapanış hareketi. */
  ac?: MoveId; son?: MoveId;
}

const W = '#FFFFFF';
/** Önce videolarda en çok kullanılanlar. */
export const ILAHILER: Ilahi[] = [
  { id: 'kabede-hacilar', ad: 'Kâbe’de Hacılar', kim: 'Abdurrahman Önül, Celal Karatüre', bpm: 108, sure: 176, nakarat: 54, hava: 'ritimli', bg: ['kabe', '#0B1330', '#2B3F7E'], ink: W, accent: '#F0C75E', font: 'el-messiri', light: 'gece', hook: 'Kâbe’yi ilk gördüğünüz an', satir: ['Kelimeler boğazda kalır', 'Eller kendiliğinden açılır', 'O anın hatırası evde dursun'] },
  { id: 'ey-sevgili', ad: 'Ey Sevgili', kim: 'Fadıl Aydın', bpm: 105, sure: 224, nakarat: 84, hava: 'sakin', bg: ['kubbe', '#143A4A', '#E9A27B'], ink: W, accent: '#FFD98A', font: 'amiri', light: 'sicak', ac: 'siluet', hook: 'Hiç görmeden özlemek', satir: ['Adını duyunca ses kısılır', 'Bir sessizlik, bir salavat', 'Siz de bir salavat bırakın'] },
  { id: 'ya-nabi-salam', ad: 'Ya Nabi Salam Alayka', kim: 'Maher Zain', bpm: 88, sure: 297, nakarat: 173, hava: 'ritimli', bg: ['r-gul', '#14060A', '#9C2340'], ink: W, accent: '#F5B7C4', font: 'reem-kufi', light: 'sicak', particles: 'gul', hook: 'Selam olsun en güzel örneğe', satir: ['Yetimin başını okşayana', 'Komşusunu düşünene', 'Bugün birine iyi davranın'] },
  { id: 'hasbi-rabbi', ad: 'Hasbi Rabbi', kim: 'Aayat Arif', bpm: 102, sure: 347, nakarat: 50, hava: 'ritimli', bg: ['r-tesbih', '#120B07', '#6B4E37'], ink: W, accent: '#FFB454', font: 'kufam', light: 'sicak', hook: 'Canınız sıkkınsa bunu açın', satir: ['Derdinizi söyleyin', 'Sonra sahibine bırakın', 'Omuzlar hafiflesin'] },
  { id: 'rahmatun', ad: 'Rahmatun Lil’Alameen', kim: 'Maher Zain', bpm: 92, sure: 260, nakarat: 76, hava: 'ritimli', bg: ['r-avlu', '#14161C', '#8C8A80'], ink: W, accent: '#FFD45A', font: 'archivo-black', hook: 'Dünyaya merhamet lazım', satir: ['Bir kediye su bırakın', 'Bugün bir gönül alın', 'İyilik böyle yayılır'] },
  { id: 'assubhu-bada', ad: 'Assubhu Bada', kim: 'Maher Zain', bpm: 130, sure: 303, nakarat: 103, tahmini: true, hava: 'ritimli', bg: ['r-sabah', '#1A1410', '#F6C79A'], ink: W, accent: '#FFD98A', font: 'baloo-2', light: 'sicak', hook: 'Bugün pencereyi siz açın', satir: ['Işık içeri girsin', 'İlk söz besmele olsun', 'Günaydın, çay demlendi'] },
  { id: 'beauty-of-existence', ad: 'The Beauty of Existence', kim: 'Muhammad al Muqit', bpm: 82, sure: 263, nakarat: 140, tahmini: true, hava: 'sakin', bg: ['r-gece', '#070B18', '#2A3F7A'], ink: W, accent: '#BFD4FF', font: 'el-messiri', light: 'gece', ac: 'havada', hook: 'Telefonu bırakın, göğe bakın', satir: ['Bu renkleri kim seçti?', 'Her yıldız yerli yerinde', 'Güzele bakıp şükredin'] },
  { id: 'qalbi-medine', ad: 'Qalbi Fil Madinah', kim: 'Maher Zain, Harris J', bpm: 93, sure: 247, nakarat: 73, hava: 'ritimli', bg: ['kubbe', '#1B2257', '#D98FA0'], ink: W, accent: '#7FE0B0', font: 'baloo-2', hook: 'Valiz döndü, ben dönemedim', satir: ['Kalbim o avluda kaldı', 'Gözümde hâlâ yeşil kubbe', 'Medine’yi özleyen burada mı?'] },
  { id: 'koy-bizi-cennetine', ad: 'Koy Bizi de Cennetine', kim: 'Abdurrahman Önül', bpm: 106, sure: 357, nakarat: 196, hava: 'sakin', bg: ['nur', '#17493C', '#6FBF9A'], ink: W, accent: '#FFD98A', font: 'amiri', ac: 'yukselis', hook: 'Yanınızda en çok kim olsun?', satir: ['Annem, babam, çocuklarım', 'Bir de geç kaldığım dostlar', 'Duanıza bir isim ekleyin'] },
  { id: 'kime-ne', ad: 'Kime Ne', kim: 'Hasan Bayar', bpm: 78, sure: 191, nakarat: 53, hava: 'ritimli', bg: ['r-sokak', '#0B0A12', '#7A4A1E'], ink: W, accent: '#FFC51B', font: 'lalezar', ac: 'carpma', hook: 'Herkes bir şey söyler', satir: ['Siz bildiğiniz yoldan şaşmayın', 'Niyetinizi bilen biliyor', 'Çayınızı alın, keyfinize bakın'] },
  { id: 'neredesin', ad: 'Neredesin', kim: 'Maher Zain', bpm: 76, sure: 346, nakarat: 102, tahmini: true, hava: 'sakin', bg: ['r-yagmur', '#0A0F16', '#4B6E78'], ink: W, accent: '#9ED0E6', font: 'el-messiri', light: 'gece', ac: 'dolly', hook: 'Huzuru nerede arıyorsunuz?', satir: ['Vitrinde, ekranda, uzakta', 'Belki hep yanınızdaydı', 'Bir dua kadar yakın'] },
  { id: 'aglama-bilal', ad: 'Ağlama Sen Bilal', kim: 'Hasan Dursun', bpm: 120, sure: 320, nakarat: 55, hava: 'sakin', bg: ['r-col', '#1D140C', '#C98A4B'], ink: W, accent: '#FFD98A', font: 'mirza', light: 'sicak', ac: 'siluet', hook: 'Bir dost gidince şehir değişir', satir: ['Sesi her köşede kalır', 'Özlemek de sevmektir', 'Sevdiğinizi bugün arayın'] },
  { id: 'vurgunum', ad: 'Vurgunum', kim: 'Mustafa Sevim, Fırat Türkmen', bpm: 90, sure: 275, nakarat: 70, hava: 'ritimli', bg: ['cini', '#FBF3EE', '#C2477A'], ink: '#4A1030', accent: '#C2342B', font: 'reem-kufi', particles: 'gul', hook: 'Bazı sevdalar anlatılmaz', satir: ['Gül kokusunda bulursunuz', 'Bir salavatta, sessizlikte', 'Sizin kalbiniz kime vurgun?'] },
  { id: '571', ad: '571’de Bir Güneş Doğdu', kim: 'Grup 571', bpm: 88, sure: 370, nakarat: 99, hava: 'ritimli', bg: ['r-col', '#160F0A', '#E09A4A'], ink: W, accent: '#FFC96B', font: 'lalezar', light: 'sicak', hook: 'Çölde bir gece her şey değişti', satir: ['Rahmet bir bebekle geldi', 'Adı yeryüzüne yayıldı', 'Bugün hâlâ onu anıyoruz'] },
  { id: 'al-eline-kalemi', ad: 'Al Eline Kalemi', kim: 'Celal Karatüre', bpm: 115, sure: 248, nakarat: 40, tahmini: true, hava: 'ritimli', bg: ['kemer', '#F4E3BC', '#D9A94E'], ink: '#2A1D0B', accent: '#0E6B4F', font: 'mirza', hook: 'Kupaya ne yazılsa güzel durur?', satir: ['Bir isim, bir dua, bir söz', 'Kalem sizde, kupa bizde', 'Siz yazın, biz basalım'], son: 'belir' },
  { id: 'deli-deli-oldum', ad: 'Deli Deli Oldum', kim: 'Hasan Bayar', bpm: 140, sure: 212, nakarat: 47, hava: 'ritimli', bg: ['isiklar', '#3A0F1E', '#B3261E'], ink: W, accent: '#FFC51B', font: 'lalezar', light: 'sicak', ac: 'savrul', hook: 'Aklınız hep aynı yerde mi?', satir: ['İşte, yolda, sofrada', 'Dilinizde aynı isim', 'Kalp sevdiğini anar'] },
  { id: 'fatima-ninnisi', ad: 'Hz. Fatıma Ninnisi', kim: 'Abdullah Beyhan', bpm: 65, sure: 371, nakarat: 172, tahmini: true, hava: 'sakin', bg: ['hilal', '#1B2257', '#5B5FA8'], ink: W, accent: '#FFE3A0', font: 'baloo-2', light: 'gece', particles: 'yildiz8', ac: 'salinim', hook: 'Evin en küçüğü uyuyor', satir: ['Işık kısıldı, ses fısıltı', 'Bir dua, bir öpücük', 'İyi uykular minik'], son: 'salinim' },
  { id: 'curmum-ile', ad: 'Cürmüm ile Geldim Sana', kim: 'Mustafa Özcan Güneşdoğdu', bpm: 92, sure: 312, nakarat: 156, hava: 'sakin', bg: ['r-yagmur', '#0A0F16', '#3A4E63'], ink: W, accent: '#FFC96B', font: 'amiri', light: 'gece', ac: 'siluet', hook: 'Baştan başlamak isteyenlere', satir: ['Eksiğimi biliyorum', 'Kapının açık olduğunu da', 'Bu gece bir dua edin'] },
  { id: 'subhaneke', ad: 'Sübhaneke Ya Allah', kim: 'Mustafa Demirci', bpm: 100, sure: 415, nakarat: 232, hava: 'sakin', bg: ['nur', '#101C4A', '#3E59B8'], ink: W, accent: '#F0C75E', font: 'reem-kufi', light: 'gece', ac: 'havada', hook: 'Gözünüzü kapatın, dinleyin', satir: ['Gürültü dışarıda kalsın', 'Kalp konuşmaya başlar', 'Bir nefeslik huzur'] },
  { id: 'arafat-dagi', ad: 'Arafat Dağı', kim: 'Abdurrahman Önül', bpm: 75, sure: 261, nakarat: 228, tahmini: true, hava: 'sakin', bg: ['r-col', '#1A120B', '#D9A066'], ink: W, accent: '#FFFFFF', font: 'el-messiri', light: 'sicak', ac: 'dolly', hook: 'Milyonlarca kişi, tek dua', satir: ['Herkes aynı beyazın içinde', 'Ne makam kalır ne unvan', 'Gidenlere selam olsun'] },
  { id: 'ya-ilahi-dilegim', ad: 'Ya İlahi Senden Bir Dileğim Var', kim: 'Fatih Zirek', bpm: 105, sure: 435, nakarat: 48, hava: 'sakin', bg: ['kandil', '#2A1440', '#6B3A8A'], ink: W, accent: '#FFC96B', font: 'mirza', light: 'gece', hook: 'Bir dilek hakkınız olsa?', satir: ['Kendiniz için değil', 'Sevdiğiniz biri için', 'Adını içinizden söyleyin'] },
  { id: 'insallah-gelecegim', ad: 'İnşallah Geleceğim', kim: 'Sedat Uçan', bpm: 92, sure: 349, nakarat: 90, hava: 'sakin', bg: ['kabe', '#1B1440', '#7A4A7E'], ink: W, accent: '#FFD98A', font: 'mirza', light: 'gece', ac: 'dolly', hook: 'Valiz hazır, gün belli değil', satir: ['Takvime bakmak bile güzel', 'Niyet çoktan yola çıktı', 'Yolu açılsın diyen amin desin'] },
  { id: 'ucun-kuslar', ad: 'Uçun Kuşlar Medine’ye', kim: 'Abdurrahman Önül', bpm: 93, sure: 328, nakarat: 33, tahmini: true, hava: 'sakin', bg: ['kuslar', '#8FC3DA', '#F9D3B4'], ink: '#14304A', accent: '#C2342B', font: 'baloo-2', ac: 'havada', hook: 'Kuşlara bir selam emanet', satir: ['Biraz özlem, biraz dua', 'Benden önce onlar varsın', 'Siz kime selam yollarsınız?'], son: 'havada' },
  { id: 'dugunu-var', ad: 'Muhammed’in Düğünü Var Cennette', kim: 'Abdurrahman Önül', bpm: 100, sure: 262, nakarat: 85, hava: 'ritimli', bg: ['isiklar', '#17493C', '#2E8B6B'], ink: W, accent: '#FFD45A', font: 'lalezar', light: 'sicak', hook: 'Bugün evde bayram havası', satir: ['Kapı açık, çay demli', 'Gelen gönül alsın', 'Neşenizi paylaşın'] },
  { id: 'islandi-seccadem', ad: 'Islandı Seccadem', kim: 'Mehmet Seyitoğlu', bpm: 92, sure: 414, nakarat: 304, hava: 'sakin', bg: ['girih', '#0E3A30', '#1F6B55'], ink: W, accent: '#F0C75E', font: 'el-messiri', light: 'gece', ac: 'tepeden', hook: 'Bunu kimse görmedi', satir: ['Gece, secde ve gözyaşı', 'Söylenmeyen dua da duyulur', 'İçiniz ferah olsun'] },
  { id: 'bilali-habesi', ad: 'Bilal-i Habeşi', kim: 'Abdurrahman Önül', bpm: 84, sure: 277, nakarat: 142, hava: 'sakin', bg: ['r-cami', '#1B1020', '#B8482B'], ink: W, accent: '#F2B84B', font: 'kufam', light: 'sicak', hook: 'O sesi duyan durur', satir: ['Sokak susar, kalp dinler', 'Asırlardır aynı çağrı', 'Bir sonraki ezanda durun'] },
  { id: 'assalamu-alayka', ad: 'Assalamu Alayka', kim: 'Maher Zain', bpm: 120, sure: 301, nakarat: 118, hava: 'ritimli', bg: ['kuslar', '#1D47C4', '#7FB2F0'], ink: W, accent: '#FFC51B', font: 'archivo-black', hook: 'Selam vermek bedava', satir: ['Komşuya, kuryeye, çocuğa', 'Bir gülümseme de ekleyin', 'Bugün kaç selam verdiniz?'] },
  { id: 'bereketlendirsin', ad: 'Allah İkinizi Bereketlendirsin', kim: 'Maher Zain', bpm: 98, sure: 325, nakarat: 71, hava: 'sakin', bg: ['isiklar', '#3B2230', '#C98A6B'], ink: W, accent: '#FFE3A0', font: 'amiri', light: 'sicak', particles: 'gul', ac: 'ikili', hook: 'İki isim, tek sofra', satir: ['Bir evet, bin dua', 'Muhabbetiniz eksilmesin', 'Yeni evin ilk kupaları'], son: 'ikili' },
];

/** Nakaratın yeri, dakika:saniye. */
export const nakaratAt = (s: Ilahi) => `${Math.floor(s.nakarat / 60)}:${String(s.nakarat % 60).padStart(2, '0')}`;

/** Sakin: her cümle tek bir yavaş hareket. Ritimli: aynı cümlede kupa ölçü başında hareket değiştirir. Sarsıntı ve flaş ikisinde de yoktur. */
const MOVES_OF: Record<Hava, MoveId[]> = {
  sakin: ['dolly', 'yorunge', 'salinim', 'havada', 'sarkac'],
  ritimli: ['adim', 'nabiz', 'yarim', 'dans', 'basamak', 'dalgalan', 'ayna', 'donus', 'sutun'],
};
/** Kutsal mekân ve cami önünde kupa dans etmez, sıra sıra zıplamaz. */
const AGIR: MoveId[] = ['adim', 'nabiz', 'yarim', 'basamak', 'donus'];
const MEKAN = new Set<BackgroundId>(['kabe', 'kubbe', 'r-cami', 'r-avlu', 'r-tesbih', 'kemer']);
const OPEN: Record<Hava, MoveId> = { sakin: 'kapak', ritimli: 'basamak' };
const PASS: Record<Hava, TransitionId[]> = { sakin: ['karart'], ritimli: ['kaydir', 'zoom', 'daire'] };
const ANIM: Record<Hava, TextAnimId> = { sakin: 'kelime', ritimli: 'buyu' };
/** Cümle okunacak kadar kalır (saniye). */
const READ: Record<Hava, number> = { sakin: 3.6, ritimli: 2.6 };

export const ilahiPlanId = (id: string, hava: Hava) => `ilahi-${id}-${hava}`;
export const ilahiTrackId = (id: string) => `ilahi-ses-${id}`;
export const ilahiAudioUrl = (id: string) => `/api/admin/ilahi-ses/${id}`;

/** Uzun kaydın yalnız videoda çalan bölümünün adresi; ilahi değilse ya da yeri belli değilse null. */
export function ilahiPart(track: Pick<Track, 'tur' | 'url' | 'sure'>, plan: Pick<Plan, 'music' | 'seconds'>): string | null {
  if (track.tur !== 'ilahi' || plan.music.start === null) return null;
  const from = Math.min(plan.music.start, Math.max(0, track.sure - plan.seconds));
  return `${track.url}?bas=${from.toFixed(2)}&sure=${(plan.seconds + 0.5).toFixed(2)}`;
}

/** Şarkının seçilen havadaki kurgusu: her kesim bir ölçü başına oturur. */
export function ilahiPlan(s: Ilahi, hava: Hava = s.hava): Plan {
  const tempo = s.bpm;
  const bar = 240 / tempo;
  const fits = (sec: number) => Math.max(1, Math.ceil(sec / bar - 0.05));
  const nth = ILAHILER.indexOf(s);
  const moves = hava === 'ritimli' && MEKAN.has(s.bg[0]) ? AGIR : MOVES_OF[hava]; let m = nth * 2;
  const next = () => { m += 1; return moves[m % moves.length]; };
  const scenes: Scene[] = [];
  let bars = 0;
  const add = (move: MoveId, n: number, transition: TransitionId, text: string, place: Scene['place'], anim: TextAnimId) => {
    scenes.push({ id: scenes.length ? `s${scenes.length}` : 'hook', move, beats: n * 4, transition, text, place, anim, ...(scenes.length ? {} : { hook: true }) });
    bars += n;
  };
  add(s.ac ?? OPEN[hava], hookBeats(s.hook, tempo) / 4, 'kesme', s.hook, 'dev', hava === 'sakin' ? 'sabit' : 'buyu');
  s.satir.forEach((text, i) => {
    const n = fits(READ[hava]); const last = i === s.satir.length - 1;
    const pass = PASS[hava][(nth + i) % PASS[hava].length];
    if (hava === 'sakin' || n < 2) add(last && s.son ? s.son : next(), n, pass, text, 'ust', ANIM[hava]);
    else { add(next(), n - 1, pass, text, 'ust', ANIM[hava]); add(last && s.son ? s.son : next(), 1, 'kesme', text, 'ust', ANIM[hava]); }
  });
  add('kapak', fits(2.2), PASS[hava][0], '', 'alt', 'sabit');
  return {
    v: 1, template: ilahiPlanId(s.id, hava), ratio: '9:16', name: '', tempo, ilahi: ilahiPlanId(s.id, hava), scenes,
    seconds: Math.min(MAX_SECONDS, Math.round(bars * bar * 100) / 100),
    background: { kind: s.bg[0], a: s.bg[1], b: s.bg[2], swap: false },
    ink: s.ink, accent: s.accent, font: s.font, textStyle: 'duz', textSize: hava === 'sakin' ? 1 : 1.1,
    particles: s.particles ?? 'yok', light: s.light ?? 'studyo',
    effects: { zoom: hava === 'ritimli', shake: false, flash: false, vignette: s.light === 'gece' }, power: hava === 'sakin' ? 0.2 : 0.65,
    music: { id: ilahiTrackId(s.id), start: s.nakarat, volume: 1, sfx: false },
    sign: false, watermark: { on: true, place: 'alt' },
  };
}

/** Her şarkının kendi havasındaki taslağı; listede ve kaydırmalı akışta bunlar görünür. */
export const ILAHI_TEMPLATES: VideoTemplate[] = ILAHILER.map((s) => ({ id: ilahiPlanId(s.id, s.hava), label: s.ad, plan: ilahiPlan(s) }));

/** Yönetici video stüdyosunda çalan ilahi sesleri (yalnız yönetici oturumuyla erişilir). */
export const ILAHI_TRACKS: Track[] = ILAHILER.map((s) => ({
  id: ilahiTrackId(s.id), ad: s.ad, tur: 'ilahi', bpm: s.bpm, sure: s.sure, url: ilahiAudioUrl(s.id),
}));

const byPlan = new Map(ILAHILER.flatMap((s) => (Object.keys(HAVALAR) as Hava[]).map((h) => [ilahiPlanId(s.id, h), { s, h }] as const)));
/** Kurgu bir ilahi taslağıysa şarkısı ve havası. */
export const ilahiOf = (plan: Pick<Plan, 'ilahi'>) => byPlan.get(plan.ilahi ?? '') ?? null;
/** Şarkıyı uygulamada bulmak için arama bağlantısı. */
export const ilahiSearch = (s: Ilahi) => `https://www.tiktok.com/search?q=${encodeURIComponent(`${s.ad} ${s.kim.split(',')[0]}`)}`;
