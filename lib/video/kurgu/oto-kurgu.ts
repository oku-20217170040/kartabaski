// "Otomatik kur": seçilen görüntüler, kupalar ve müzikten bitmiş bir proje kurar (saf, testli; yapay zekâ servisi yoktur).
// Her basışta başka bir video çıksın diye en az kullanılmış hareket, zemin, geçiş, yazı ve renkler öne alınır (`Memory`).
import { CAST, BackgroundId, LightId, MoveId, ParticleId, Plan, Ratio } from '../model';
import { SIGN_SECONDS } from '../imza';
import { PALETTES } from '../sablonlar';
import { paletteFor } from '../oto';
import { Clip, Design, Layer, MugScene, Project, centre, emptyProject, lengthOf, makeClip, makeSound, makeText, plainLook, startsOf } from './proje';
import { EnterId, JoinId, TEXT_STYLES } from './katalog';
import { SOUND_EFFECTS, SoundEffectId, effectTrack } from './sesler';

export const AUTO_STYLES = { karisik: 'Karışık', viral: 'Viral akım', hareketli: 'Hareketli', sinema: 'Sinema', eglenceli: 'Eğlenceli', vitrin: 'Ürün vitrini', duygusal: 'Duygusal', sakin: 'Sakin' } as const;
export type AutoStyle = keyof typeof AUTO_STYLES;
type Real = Exclude<AutoStyle, 'karisik'>;
const REAL = Object.keys(AUTO_STYLES).filter((s) => s !== 'karisik') as Real[];

export interface AutoMedia { id: string; kind: 'video' | 'foto'; name: string; total: number; /** Kırpılmadan bütün görünür (sitedeki ürün fotoğrafı). */ whole?: boolean }
export interface AutoMug { slug: string; title: string; /** Bu videoda görünecek renkler. */ colors: string[]; /** İlk rengin ekrandaki karşılığı. */ hex?: string }
export interface AutoInput {
  media: AutoMedia[]; mug: AutoMug | null; design?: { id: string; value: Design } | null;
  music: { id: string; name: string; total: number; start: number; /** Videonun başından vuruş ve ölçü başları. */ beats: number[]; bars: number[]; /** İlahi ve benzeri: sarsıntı, dans ve parlama olmaz. */ calm?: boolean } | null;
  style: AutoStyle; seconds: number; ratio: Ratio; name?: string;
}
/** Neyin kaç kez kullanıldığı. */
export type Memory = Record<string, number>;

/** En az kullanılanların arasından seçer ve sayar. */
export function fresh<T extends string>(kind: string, list: readonly T[], memory: Memory, random: () => number): T {
  const count = (x: T) => memory[`${kind}:${x}`] ?? 0;
  const least = Math.min(...list.map(count));
  const pool = list.filter((x) => count(x) === least);
  const chosen = pool[Math.floor(random() * pool.length) % pool.length];
  memory[`${kind}:${chosen}`] = count(chosen) + 1;
  return chosen;
}

interface Recipe {
  /** Bir çekimin saniyesi: en kısa, en uzun. */
  shot: [number, number];
  open: MoveId[]; moves: MoveId[]; close: MoveId[]; grounds: BackgroundId[]; lights: LightId[]; particles: ParticleId[];
  joins: JoinId[]; motions: string[]; filters: string[]; effects: string[]; fonts: string[]; styles: string[]; enters: EnterId[]; power: number; hooks: string[]; lines: string[]; ends: string[];
}
const ROOMS: BackgroundId[] = ['r-pencere', 'r-masa', 'r-sofra', 'r-kitaplik', 'r-ofis', 'r-sahil', 'r-park', 'r-gul', 'r-sabah', 'r-yagmur', 'r-firin', 'r-dukkan', 'r-zeytin', 'r-koy'];
const RECIPES: Record<Real, Recipe> = {
  viral: {
    shot: [0.65, 1.45], power: 1, open: ['carpma', 'patlama', 'savrul', 'firil'], close: ['detay', 'nabiz', 'kapak'],
    moves: ['carpma', 'firil', 'kesit', 'davul', 'savrul', 'basamak', 'yanki', 'ayna', 'gecit', 'dalgalan', 'detay', 'rampa'],
    grounds: ['sok', 'pist', 'serit', 'ekolayzer', 'spot', 'patlak', 'izgara', 'dalga'], lights: ['gece', 'studyo'], particles: ['kivilcim', 'sim', 'konfeti', 'yok'],
    joins: ['kesme', 'zoom', 'glitch', 'savur', 'kaydir', 'renk', 'dikey'], motions: ['vurus', 'yaklas', 'egik'], filters: ['canli', 'neon', 'dramatik', 'temiz'], effects: ['nabiz', 'renkkayma', 'halka', 'yok'],
    fonts: ['anton', 'bungee', 'bebas-neue', 'bangers', 'black-ops-one'], styles: ['kutu', 'cizgiroman', 'afis', 'serit', 'egik'], enters: ['carp', 'buyu', 'zipla', 'silme'],
    hooks: ['3 saniyede fikriniz değişecek', 'Bunu gören herkes soruyor', 'Düz kupa almayın, bunu görün', 'Sonuna kadar izleyin', 'İsminiz burada nasıl durur?', 'Hediye aramayı bırakın', 'Tek detay her şeyi değiştirir'],
    lines: ['Ön yüz, arka yüz, tam sizin tarzınız', 'Yıkansa da solmayan canlı baskı', 'Ofiste herkes bunu soracak', 'Fotoğrafınız telefonda kalmasın', 'Çiçek 3 gün, bu ömür boyu', 'Sıradan hediye devri bitti'],
    ends: ['Sizinki hangisi? Yoruma yazın', 'Etiketle, o zaten anlar', 'Başa dönüp tekrar bakın'],
  },
  hareketli: {
    shot: [0.8, 2], power: 1, open: ['carpma', 'patlama', 'dusus', 'savrul', 'ucus'], close: ['kapak', 'basamak', 'nabiz'],
    moves: ['firil', 'kesit', 'adim', 'dans', 'zipla', 'yuvarlan', 'davul', 'savrul', 'basamak', 'orkestra', 'yanki', 'plak', 'rampa', 'gecit', 'dalgalan', 'yagmur', 'ayna', 'detay'],
    grounds: ['serit', 'gunes', 'sok', 'patlak', 'halka', 'kare', 'pist', 'dalga', 'spot', 'ekolayzer', 'duz', 'nokta'], lights: ['studyo', 'gece'], particles: ['yok', 'yok', 'konfeti', 'kivilcim'],
    joins: ['kesme', 'kesme', 'savur', 'zoom', 'glitch', 'kaydir', 'dikey', 'don', 'silme', 'renk'], motions: ['vurus', 'yaklas', 'egik', 'uzaklas'], filters: ['canli', 'temiz', 'neon', 'yok'], effects: ['yok', 'yok', 'nabiz', 'renkkayma', 'halka'],
    fonts: ['anton', 'bebas-neue', 'duz', 'bangers', 'bungee', 'black-ops-one', 'oswald'], styles: ['kutu', 'serit', 'cizgiroman', 'egik', 'afis', 'kontur'], enters: ['carp', 'zipla', 'sol', 'sag', 'silme', 'buyu'],
    hooks: ['Durun, buna bakın', 'Sesi açın', 'Gözünüzü ayırmayın', 'İşte beklediğiniz kupa', 'Bir saniye bakın', 'Masanız bunu hak ediyor', 'Böylesini gördünüz mü?'],
    lines: ['Her açıdan güzel', 'Rengini siz seçin', 'Tasarımı sizden', 'Ön yüz, arka yüz, ikisi de sizin', 'Sıradan kupalara veda', 'Hayal edin, biz basalım'], ends: ['Şimdi sıra sizde', 'Tasarlayın, biz basalım', 'Sizinki nasıl olsun?'],
  },
  sinema: {
    shot: [1.8, 3.6], power: 0.45, open: ['siluet', 'dolly', 'yorunge', 'belir'], close: ['kapak', 'havada', 'dolly'],
    moves: ['yorunge', 'dolly', 'rampa', 'detay', 'havada', 'siluet', 'salinim', 'tepeden', 'yarim', 'belir', 'sarmal'],
    grounds: ['isik', 'spot', 'bokeh', 'uzay', 'r-yagmur', 'r-masa', 'r-gece', 'r-sahil', 'r-kitaplik'], lights: ['gece', 'sicak'], particles: ['yok', 'yok', 'sim'],
    joins: ['eritme', 'karart', 'bulanik', 'yanik', 'zoom', 'beyaz'], motions: ['yaklas', 'uzaklas', 'sola', 'saga'], filters: ['sinema', 'gece', 'bakir', 'altin', 'dramatik'], effects: ['yok', 'sinema', 'vinyet', 'sizma', 'film'],
    fonts: ['cinzel', 'duz', 'oswald', 'playfair-display', 'josefin-sans', 'montserrat'], styles: ['duz', 'sade', 'altin', 'bos'], enters: ['bulanik', 'belir', 'harf', 'kelime'],
    hooks: ['Bir şey geliyor', 'Işıklar kapandı', 'Hikâye burada başlıyor', 'Önce ışığa bakın', 'Karanlıktan çıktı', 'Yakından bakınca'],
    lines: ['Her ayrıntı düşünüldü', 'Işığı tutan bir parlaklık', 'Üstünde sizin hikâyeniz', 'Bir isim yeter', 'Elinizde, masanızda, aklınızda'], ends: ['Başrolde siz varsınız', 'Hikâyenizi basalım', 'Sahne sizin'],
  },
  eglenceli: {
    shot: [1, 2.4], power: 0.95, open: ['patlama', 'dusus', 'yuvarlan', 'ucus'], close: ['zipla', 'dans', 'nabiz'],
    moves: ['dans', 'zipla', 'konusan', 'yuvarlan', 'kule', 'sarkac', 'dalgalan', 'ayna', 'yagmur', 'kalabalik', 'halka', 'orkestra', 'salinim', 'gecit'],
    grounds: ['gunes', 'nokta', 'patlak', 'dalga', 'halka', 'serit', 'kare', 'haber'], lights: ['studyo'], particles: ['konfeti', 'balon', 'yildiz', 'cekirdek', 'nota', 'yok'],
    joins: ['daire', 'yildiz', 'kalp', 'kareler', 'jaluzi', 'elmas', 'kaydir', 'saat', 'dalga'], motions: ['egik', 'vurus', 'yaklas'], filters: ['canli', 'pastel', 'yok', 'seksen'], effects: ['yok', 'yok', 'nabiz', 'dortlu', 'uclu'],
    fonts: ['luckiest-guy', 'baloo-2', 'bangers', 'grandstander', 'righteous', 'shrikhand', 'paytone-one'], styles: ['derin', 'yuvarlak', 'cizgiroman', 'golge', 'vurgulu', 'afis'], enters: ['zipla', 'dalga', 'carp', 'don', 'buyu'],
    hooks: ['Bu kupa yerinde duramıyor', 'Kahve molası başladı', 'Pazartesiye iyi gelir', 'Kim demiş kupa sıkıcı diye?', 'Bunu görünce gülümseyin', 'Kupanın keyfi yerinde'],
    lines: ['Çayını kapan gelsin', 'İçi dolu, dışı neşeli', 'Renk renk, isim isim', 'Ofiste kapışılır', 'Üstüne ne yazalım?', 'Sahibini hemen bulur'], ends: ['Sizinki hangi renk?', 'Siz söyleyin, biz basalım', 'Bir tane de size'],
  },
  vitrin: {
    shot: [1.4, 2.8], power: 0.5, open: ['yukselis', 'donus', 'tepeden', 'belir'], close: ['kapak', 'salinim'],
    moves: ['donus', 'detay', 'yarim', 'tepeden', 'salinim', 'ikili', 'gecit', 'halka', 'adim', 'kapak', 'dolly', 'sutun', 'kesit'],
    grounds: ['duz', 'serit', 'nokta', 'halka', 'isik', 'r-masa', 'r-ofis', 'r-sofra', 'r-pencere'], lights: ['studyo'], particles: ['yok'],
    joins: ['silme', 'kaydir', 'eritme', 'yukari', 'perde', 'renk', 'daire'], motions: ['yaklas', 'sola', 'saga', 'uzaklas'], filters: ['temiz', 'yok', 'canli'], effects: ['yok'],
    fonts: ['duz', 'montserrat', 'poppins', 'raleway', 'josefin-sans', 'oswald'], styles: ['kutu', 'beyazkutu', 'altcizgi', 'duz', 'yuvarlak'], enters: ['silme', 'kay', 'kelime', 'sol'],
    hooks: ['Kupanızı tanıyın', 'Önden, arkadan, yandan', 'Seçtiğiniz renkte', 'Baskısına yakından bakın', 'Masanızın yeni üyesi'],
    lines: ['İki yüzüne de baskı', 'Kulbundan ağzına kadar', 'İsminiz, fotoğrafınız, sözünüz', 'Tasarımı sitede kendiniz yapın', 'Rengini siz belirleyin'], ends: ['kartabaski.com', 'Tasarlamaya başlayın', 'Kendi kupanızı yapın'],
  },
  duygusal: {
    shot: [2, 3.6], power: 0.35, open: ['belir', 'siluet', 'salinim'], close: ['kapak', 'havada'],
    moves: ['salinim', 'havada', 'detay', 'belir', 'yarim', 'dolly', 'yorunge', 'ikili', 'tepeden'],
    grounds: ['bokeh', 'r-gul', 'r-pencere', 'r-yagmur', 'r-sabah', 'r-kitaplik', 'r-sofra', 'isiklar'], lights: ['sicak'], particles: ['yok', 'kalp', 'yaprak', 'sim'],
    joins: ['eritme', 'bulanik', 'karart', 'kalp', 'beyaz'], motions: ['yaklas', 'uzaklas', 'yukari'], filters: ['altin', 'gul', 'bal', 'soluk', 'pastel'], effects: ['yok', 'yok', 'vinyet', 'sizma'],
    fonts: ['pacifico', 'dancing-script', 'caveat', 'playfair-display', 'kalam', 'courgette', 'merienda'], styles: ['duz', 'sade', 'golge'], enters: ['belir', 'kelime', 'bulanik', 'kay'],
    hooks: ['Söyleyemediğinizi yazın', 'Her sabah sizi hatırlasın', 'Bazı hediyeler eskimez', 'Küçük bir kupa, büyük bir söz', 'Onu düşünerek'],
    lines: ['Bir isim, bir hatıra', 'İlk yudumda gülümsesin', 'Fotoğrafınız elinde dursun', 'Uzakta olsa da yanınızda', 'Sizin cümlenizle'], ends: ['Sevdiğinize hazırlayın', 'Sözünüzü basalım', 'Ona özel olsun'],
  },
  sakin: {
    shot: [2.4, 4.2], power: 0.2, open: ['yukselis', 'belir', 'havada'], close: ['kapak', 'salinim'],
    moves: ['salinim', 'havada', 'donus', 'tepeden', 'dolly', 'yorunge', 'kapak', 'yarim', 'detay'],
    grounds: ['duz', 'r-sabah', 'r-zeytin', 'r-koy', 'r-pencere', 'r-sahil', 'r-park', 'r-masa', 'bokeh'], lights: ['studyo', 'sicak'], particles: ['yok', 'yaprak'],
    joins: ['eritme', 'bulanik', 'beyaz', 'karart'], motions: ['yaklas', 'uzaklas', 'sola', 'saga'], filters: ['yok', 'temiz', 'soluk', 'altin', 'orman'], effects: ['yok'],
    fonts: ['duz', 'josefin-sans', 'raleway', 'lora', 'quicksand', 'caveat'], styles: ['duz', 'sade', 'altcizgi'], enters: ['belir', 'kay', 'kelime'],
    hooks: ['Bir yudum mola', 'Günaydın', 'Acele etmeyin', 'Sessiz bir sabah', 'Çay demlendi'], lines: ['Masanızda sade bir güzellik', 'Her sabah aynı kupa', 'Kendi sözünüzle', 'Yavaşlamak için iyi bir sebep'], ends: ['Kendinize bir kupa', 'Sizin kupanız', 'Bir mola da siz verin'],
  },
};
/** İlahi ve dua eşliğinde ürün satırı ve oyunlu cümle yazılmaz. */
const CALM = { hooks: ['Bir yudum huzur', 'Gönülden bir hediye', 'Sessizce dinleyin'], lines: ['Sevdiğiniz bir söz üstünde', 'Her sabah aynı niyetle', 'Sevdiklerinizi anın'], ends: ['Hayırlı günler', 'Gönlünüzce olsun'] };

/** Açık zeminde koyu, koyu zeminde beyaz yazı. */
export const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#121214' : '#FFFFFF';
};

const NIGHT_PHOTOS: BackgroundId[] = ['r-gece', 'r-yagmur'];
/** Gece ışığı yalnız koyu zeminde: açık renkte beyaz kupa kirli gri görünür. */
export function lightFor(lights: LightId[], ground: BackgroundId, color: string, random: () => number): LightId {
  const n = parseInt(color.slice(1), 16); const bright = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  const dark = ground.startsWith('r-') ? NIGHT_PHOTOS.includes(ground) : bright < 0.2;
  const fit = dark ? lights : lights.filter((l) => l !== 'gece');
  return fit[Math.floor(random() * fit.length)] ?? 'studyo';
}

export interface MugLook { move: MoveId; ground: BackgroundId; a: string; b: string; ink: string; accent: string; light?: LightId; particles?: ParticleId; power?: number; behind?: string; font?: string }
/** Tek kupa sahnesinin tarifi: imza, filigran ve müzik çizelgenin işidir. */
export function mugPlan(o: MugLook, seconds: number, ratio: Ratio): Plan {
  return {
    v: 1, template: 'kurgu', ratio, seconds: Math.max(0.2, seconds), name: '',
    scenes: [{ id: 'k', move: o.move, beats: 1, transition: 'kesme', text: o.behind ?? '', place: 'arka', anim: 'buyu' }],
    background: { kind: o.ground, a: o.a, b: o.b, swap: false }, ink: o.ink, accent: o.accent, font: o.font ?? 'duz', textStyle: 'duz', textSize: 1,
    particles: o.particles ?? 'yok', light: o.light ?? 'studyo', effects: { zoom: false, shake: false, flash: false, vignette: false }, power: o.power ?? 0.6,
    music: { id: null, start: null, volume: 1, sfx: false }, sign: false, watermark: { on: false, place: 'alt' },
  };
}
export const mugClip = (scene: Omit<MugScene, 'plan'>, look: MugLook, len: number, ratio: Ratio, over: Partial<Clip> = {}): Clip => makeClip({ kind: 'kupa', name: 'Kupa', len, mug: { ...scene, plan: mugPlan(look, len, ratio) }, ...over });
export const signClip = (): Clip => makeClip({ kind: 'imza', name: 'KAR-TA imzası', len: SIGN_SECONDS });

/** Kesim yerleri: hedef sürelere en yakın ölçü başları ya da vuruşlar; müzik yoksa düz süreler. */
export function cutTimes(seconds: number, shot: [number, number], beats: number[], bars: number[], random: () => number): number[] {
  const out: number[] = [];
  let t = 0;
  while (t < seconds - shot[0] * 0.8) {
    const want = t + shot[0] + random() * (shot[1] - shot[0]);
    const near = (list: number[], reach: number) => list.filter((b) => b - t >= shot[0] * 0.7 && b <= seconds && Math.abs(b - want) <= reach).sort((x, y) => Math.abs(x - want) - Math.abs(y - want))[0];
    const next = near(bars, shot[1] * 0.3) ?? near(beats, 0.45) ?? want;
    if (next > seconds - shot[0] * 0.7) break;
    out.push(Math.round(next * 1000) / 1000); t = next;
  }
  return [...out, seconds];
}

const manyColours = (m: MoveId) => CAST[m]?.from === 'renk';

export function autoProject(input: AutoInput, memory: Memory, random: () => number = Math.random): Project {
  const { mug, music } = input;
  const calm = Boolean(music?.calm);
  const style: Real = calm ? (input.style === 'duygusal' ? 'duygusal' : 'sakin') : input.style === 'karisik' ? fresh('tarz', REAL, memory, random) : input.style;
  const r = calm ? { ...RECIPES[style], ...CALM, particles: ['yok'] as ParticleId[] } : RECIPES[style];
  const pick = <T extends string>(kind: string, list: readonly T[]) => fresh(kind, list, memory, random);
  const p = emptyProject(input.ratio, input.name ?? '');
  if (input.design) p.designs = { [input.design.id]: input.design.value };

  // İlahide melodili imza yoktur.
  const sign = !calm; const seconds = Math.max(4, input.seconds) - (sign ? SIGN_SECONDS : 0);
  const cuts = cutTimes(seconds, r.shot, music?.beats ?? [], music?.bars ?? [], random);
  const palettes = PALETTES.map((_, i) => String(i));
  const own = mug?.hex ? paletteFor(mug.hex) : null;
  const font = pick('yazi', r.fonts); const look = pick('stil', r.styles);
  // Bütün çekimlerde tek filtre: video tek elden çıkmış görünür.
  const filter = pick('filtre', r.filters);
  const queue = [...input.media].sort(() => random() - 0.5);
  /** Aynı videonun daha önce kullanılan yeri: ikinci kez gelince başka bir bölümü çıkar. */
  const used = new Map<string, number>();
  const several = (mug?.colors.length ?? 0) > 1;
  let last = 0;
  const share = Math.max(1, Math.round(cuts.length * (mug ? 0.55 : 1)));
  // Ürün fotoğrafı kupalı videoda bir kez görünür; kendi videolarınızın başka bölümleri yeniden gelebilir.
  const media = !queue.length ? 0 : mug && queue.every((m) => m.whole) ? Math.min(share, queue.length) : share;
  let shownMedia = 0;
  const effectAt = Math.floor(random() * cuts.length);

  const clips = cuts.map((to, i): Clip => {
    const len = Math.round((to - last) * 1000) / 1000; const from = last; last = to;
    const first = i === 0; const end = i === cuts.length - 1;
    const join = { kind: first ? 'kesme' : pick('gecis', r.joins), seconds: Math.min(0.5, len * 0.4) };
    const lookNow = plainLook({ filter, power: 0.8, effect: i === effectAt && !calm ? pick('efekt', r.effects) : 'yok', effectPower: 0.55 });
    // Görüntüler aralara eşit dağılır; videoyu kupa açar ve kapatır.
    const wants = queue.length > 0 && (!mug || (!first && !end && shownMedia < media && (i % 2 === 1 || cuts.length - i <= media - shownMedia)));
    if (wants) {
      const m = queue[shownMedia % queue.length]; shownMedia += 1;
      const start = m.kind === 'video' ? (used.get(m.id) ?? Math.min(0.4, Math.max(0, m.total - len) / 2)) : 0;
      const at = m.kind === 'video' && start + len > m.total ? Math.max(0, m.total - len) : start;
      if (m.kind === 'video') used.set(m.id, at + len + 0.6 < m.total ? at + len + 0.6 : 0);
      const speed = m.kind === 'video' && len > m.total ? Math.max(0.25, m.total / len) : 1;
      return makeClip({ kind: m.kind, name: m.name, media: m.id, total: m.kind === 'video' ? m.total : len, in: speed < 1 ? 0 : at, len, speed, volume: music ? 0 : 1, fit: m.whole ? 'sigdir' : 'doldur', motion: m.kind === 'foto' ? pick('kamera', r.motions) : 'sabit', join, look: lookNow });
    }
    const palette = own && random() < 0.5 ? own : PALETTES[Number(pick('renk', palettes))];
    const allowed = (list: MoveId[]) => { const ok = list.filter((m) => several || !manyColours(m)); return ok.length ? ok : list; };
    // Çok renkli kupada ortada bütün renkler birlikte geçer.
    const parade = several && i === Math.floor(cuts.length / 2);
    const move = first ? pick('hareket', allowed(r.open)) : end ? pick('hareket', allowed(r.close)) : parade ? pick('hareket', allowed(r.moves).filter(manyColours).length ? allowed(r.moves).filter(manyColours) : (['gecit', 'halka', 'kalabalik'] as MoveId[])) : pick('hareket', allowed(r.moves));
    const color = mug!.colors[i % mug!.colors.length] ?? '';
    const ground = pick('zemin', r.grounds);
    return mugClip(
      { slug: mug!.slug, color, design: input.design?.id ?? null, room: first || end ? 'ust' : undefined },
      { move, ground, a: palette.a, b: palette.b, ink: palette.ink, accent: palette.accent, light: lightFor(r.lights, ground, palette.a, random), particles: first || parade ? pick('parca', r.particles) : 'yok', power: r.power },
      // Kupanın gerçek rengi bozulmasın diye filtre kupada hafiftir.
      len, input.ratio, { name: `Kupa ${from ? i + 1 : 1}`, join, look: { ...lookNow, power: 0.35 } },
    );
  });
  p.clips = sign ? [...clips, { ...signClip(), join: { kind: 'daire', seconds: 0.4 } }] : clips;

  // Yazılar: açılış, ortada bir iki cümle, kapanış. Okunacak kadar kalır, kesimlere oturur.
  const accent = own?.accent ?? PALETTES[Number(pick('renk', palettes))].accent;
  const write = (text: string, a: number, b: number, y: number, size: number): Layer => {
    const under = clips.find((_, i) => (i ? cuts[i - 1] : 0) <= a + 0.01 && cuts[i] > a + 0.01);
    const ground = under?.mug?.plan.background; const plain = look === 'sade' || look === 'altcizgi' || look === 'bos';
    // Fotoğrafın ve videonun rengi bilinmez: çıplak yazı orada zeminli yazılır.
    if ((under?.media || ground?.kind.startsWith('r-')) && !TEXT_STYLES[look].box && TEXT_STYLES[look].stroke !== '#121214') return makeText(text, a, Math.max(0.6, b - a), { font, style: 'kutu', color: inkOn(accent), accent, size: size * 0.92 }, { enter: pick('giris', r.enters), leave: 'belir', place: centre({ y }) });
    const color = look === 'altin' ? '#FFD56B' : look === 'afis' ? accent : plain && ground && !ground.kind.startsWith('r-') ? inkOn(ground.a) : '#FFFFFF';
    return makeText(text, a, Math.max(0.6, b - a), { font, style: look, color: look === 'kutu' || look === 'yuvarlak' || look === 'beyazkutu' ? inkOn(look === 'beyazkutu' ? '#FFFFFF' : accent) : color, accent, size }, { enter: pick('giris', r.enters), leave: 'belir', place: centre({ y }) });
  };
  const top = input.ratio === '16:9' ? 0.16 : 0.2;
  const readable = (text: string) => 0.9 + text.length * 0.05;
  const hook = pick('acilis', r.hooks); const finish = pick('kapanis', r.ends);
  const until = (from: number, need: number, max: number) => Math.min(max, cuts.find((c) => c >= from + need) ?? max);
  const hookEnd = until(0, readable(hook), seconds);
  const endFrom = Math.max(hookEnd, [0, ...cuts].filter((c) => c <= seconds - readable(finish)).pop() ?? seconds);
  p.layers = [write(hook, 0.05, hookEnd, top, 1.2)];
  let at = hookEnd + 0.2;
  while (at + 1.6 < endFrom - 0.2 && p.layers.length < (seconds > 18 ? 4 : 3)) {
    const line = pick('cumle', r.lines); const to = until(at, readable(line), endFrom - 0.1);
    if (to - at < readable(line) * 0.8) break;
    p.layers.push(write(line, at, to, pick('yer', ['ust', 'alt']) === 'ust' ? top : input.ratio === '9:16' ? 0.76 : 0.84, 0.9));
    at = to + (style === 'hareketli' || style === 'eglenceli' ? 0.5 : 1);
  }
  if (seconds - endFrom > 0.8) p.layers.push(write(finish, endFrom + 0.05, seconds, top, 1.1));

  // Üstünde yazı duran kupa ona yer açar.
  const starts = startsOf(p.clips);
  p.clips = p.clips.map((c, i) => {
    const over = c.mug && p.layers.filter((l) => l.at < starts[i] + c.len - 0.3 && l.at + l.len > starts[i] + 0.3);
    return over && over.length && c.mug ? { ...c, mug: { ...c.mug, room: over[0].place.y > 0.5 ? 'alt' : 'ust' } } : c;
  });

  const total = lengthOf(p);
  const sounds = [];
  if (music) {
    const start = Math.min(music.start, Math.max(0, music.total - 1));
    sounds.push(makeSound({ track: music.id, name: music.name, at: 0, in: start, len: Math.min(total, music.total - start), total: music.total, volume: 0.9, fadeOut: 1 }));
  }
  // Enerjik ve sinematik kurgularda açılış kancasına, orta kesime ve final ortaya çıkışına otomatik SFX vuruşları.
  if (!calm && (style === 'viral' || style === 'hareketli' || style === 'eglenceli' || style === 'sinema') && starts.length >= 2) {
    const addFx = (id: SoundEffectId, atSec: number, vol: number) => {
      if (atSec < 0 || atSec >= total - 0.15) return;
      const fx = SOUND_EFFECTS[id];
      sounds.push(makeSound({ kind: 'efekt', track: effectTrack(id), name: fx.ad, at: Math.round(atSec * 100) / 100, len: fx.sure, total: fx.sure, volume: vol, fadeOut: 0.05 }));
    };
    addFx(style === 'sinema' ? 'yuksel' : style === 'eglenceli' ? 'pop' : 'vurus', 0.04, style === 'sinema' ? 0.45 : 0.65);
    const mid = starts[Math.floor(starts.length / 2)];
    if (mid > 1.2) addFx(style === 'viral' ? 'vinn' : style === 'eglenceli' ? 'hop' : 'deklansor', Math.max(0, mid - 0.08), 0.55);
    const lastStart = starts[Math.max(1, clips.length - 1)];
    if (lastStart > mid + 1) addFx('pirilti', Math.max(0, lastStart - 0.05), 0.5);
  }
  p.sounds = sounds;
  p.cover = null;
  return p;
}

/** Toplu yapımda her renk için ayrı girdi; `birlikte` seçilirse hepsi tek videodadır. */
export function bulkInputs(base: AutoInput, colors: { name: string; hex?: string }[], together: boolean): AutoInput[] {
  if (!base.mug || !colors.length) return [];
  const { mug } = base;
  if (together) return [{ ...base, mug: { ...mug, colors: colors.map((c) => c.name), hex: undefined }, name: `${mug.title}, bütün renkler` }];
  return colors.map((c) => ({ ...base, mug: { ...mug, colors: [c.name], hex: c.hex }, name: c.name ? `${mug.title}, ${c.name}` : mug.title }));
}
