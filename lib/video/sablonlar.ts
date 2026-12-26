// Hazır lansmanlar: her biri baştan sona kurulu bir kurgudur (sahneler, müzik, renk, yazı). Yılbaşı içeriği yoktur.
import type {
  BackgroundId, LightId, MoveId, ParticleId, Plan, Ratio, Scene, TextAnimId, TextPlace, TextStyleId, TransitionId,
} from './model';
import { newSceneId } from './model';
import { hookScene } from './hook';
import { SIGN_COLORS } from './imza';
import { DINI_IDS, carrySoz, diniTemplates, isDini } from './dini';

type Row = [move: MoveId, beats: number, transition?: TransitionId, text?: string, place?: TextPlace, anim?: TextAnimId];
export interface Look {
  background: Plan['background']; ink: string; accent: string; particles: ParticleId; light: LightId;
}
interface Recipe extends Partial<Pick<Plan, 'textStyle' | 'textSize' | 'power'>> {
  id: string; label: string; seconds: number;
  /** İlk iki saniye: hareket ve iri yazı. */
  hook?: [move: MoveId, text: string]; sign?: boolean;
  music: string; font: string;
  bg: [BackgroundId, string, string, boolean?]; ink: string; accent: string;
  particles?: ParticleId; light?: LightId; fx?: string; sfx?: boolean; rows: Row[];
}

/** `fx`: z yakınlaşma, s sarsıntı, f flaş, k kenar karartma. */
const LIST: Recipe[] = [
  {
    // Markanın kendi görünüşü: imzayla aynı renkler ve yazı. Kararsız kalınca kullanılacak şablon budur.
    id: 'kar-ta', hook: ['carpma', 'Durun, buna bakın'], label: 'KAR-TA Stili', seconds: 14, music: 'love-love-love', font: 'duz', bg: ['serit', SIGN_COLORS.field, '#2B58DA'], ink: SIGN_COLORS.ink, accent: SIGN_COLORS.sun, fx: 'z', sfx: true, power: 0.8,
    rows: [['adim', 5, 'silme', '{ad}', 'ust'], ['detay', 3, 'silme'], ['dans', 5, 'silme', 'Hayal edin, biz basalım', 'ust'], ['donus', 4, 'zoom']],
  },
  {
    id: 'buyuk-lansman', hook: ['siluet', 'Bir şey geliyor'], label: 'Büyük Lansman', seconds: 16, music: 'we-used-to-dance', font: 'anton', bg: ['isik', '#0E1230', '#1D47C4'], ink: '#FFFFFF', accent: '#FFC51B', light: 'gece', fx: 'zk', sfx: true,
    rows: [['detay', 4, 'kesme', 'Hazır mısınız?', 'ust', 'daktilo'], ['firil', 4, 'flas', 'YENİ', 'arka', 'buyu'], ['adim', 4, 'silme', '{ad}', 'ust', 'zipla'], ['kesit', 4, 'zoom', '{ad}', 'ust'], ['kapak', 6, 'daire', 'Şimdi sizin sıranız', 'ust', 'kelime']],
  },
  {
    id: 'ritim-dansi', hook: ['carpma', 'Sesi açın!'], label: 'Ritim Dansı', seconds: 14, music: 'love-love-love', font: 'baloo-2', bg: ['ekolayzer', '#FFC51B', '#F26A1B'], ink: '#121214', accent: '#1D47C4', fx: 'z', power: 1, textStyle: 'golge',
    rows: [['yukselis', 3, 'kesme', 'Müzik başlasın!', 'ust', 'zipla'], ['dans', 6, 'kesme', '{ad}', 'ust', 'zipla'], ['zipla', 5, 'kaydir', '{ad}', 'ust', 'zipla'], ['adim', 4, 'kaydir'], ['nabiz', 4, 'zoom', 'Kahve hazır!', 'ust', 'zipla']],
  },
  {
    id: 'sade-studyo', hook: ['detay', 'Yakından bakın'], label: 'Sade Stüdyo', seconds: 14, music: 'city-lights', font: 'duz', bg: ['duz', '#EFEFEC', '#DEDED9'], ink: '#121214', accent: '#1D47C4', power: 0.35, textSize: 0.85,
    rows: [['tepeden', 5, 'kesme'], ['salinim', 5, 'kesme', '{ad}', 'ust', 'kay'], ['detay', 5, 'kesme'], ['kapak', 6, 'kesme', 'Size özel', 'alt', 'kay']],
  },
  {
    id: 'dogum-gunu', hook: ['patlama', 'Bugün kimin günü?'], label: 'Doğum Günü', seconds: 15, music: 'swingin-richards', font: 'luckiest-guy', bg: ['gunes', '#F5A9B8', '#F9C4CF'], ink: '#1B2257', accent: '#FFC51B', particles: 'balon', fx: 'z', textStyle: 'golge',
    rows: [['dusus', 4, 'kesme', 'İyi ki doğdun', 'ust', 'zipla'], ['dans', 5, 'daire', 'İyi ki doğdun {ad}!', 'ust', 'zipla'], ['yarim', 6, 'silme'], ['zipla', 5, 'daire', 'Nice mutlu yaşlara', 'ust', 'zipla']],
  },
  {
    id: 'sevgiliye', hook: ['siluet', 'Söyleyemedim, bastırdım'], label: 'Sevgiliye', seconds: 16, music: 'spring-at-last', font: 'pacifico', bg: ['bokeh', '#7A1330', '#E5384F'], ink: '#FFFFFF', accent: '#F5A9B8', particles: 'kalp', light: 'sicak', power: 0.5,
    rows: [['belir', 6, 'kesme', 'Sana bir şey hazırladım', 'ust', 'kay'], ['salinim', 5, 'karart', '{ad}', 'ust', 'buyu'], ['detay', 4, 'karart'], ['kapak', 6, 'karart', 'İyi ki varsın', 'ust', 'kay']],
  },
  {
    id: 'renk-gecidi', hook: ['patlama', 'Siz hangi renksiniz?'], label: 'Renk Geçidi', seconds: 15, music: 'retro-synths', font: 'duz', bg: ['serit', '#1D47C4', '#2B58DA', true], ink: '#FFFFFF', accent: '#FFC51B', fx: 'z', sfx: true,
    rows: [['ucus', 3, 'kesme', 'Hangi renk?', 'ust'], ['gecit', 7, 'silme', 'Hangi renk?', 'ust'], ['halka', 6, 'silme', 'Hepsi sizin için', 'ust'], ['kalabalik', 5, 'silme']],
  },
  {
    id: 'hizli-kesim', hook: ['carpma', 'GÖZÜNÜZÜ KIRPMAYIN'], label: 'Hızlı Kesim', seconds: 12, music: 'never-giving-up', font: 'bebas-neue', bg: ['duz', '#CF3128', '#121214', true], ink: '#FFFFFF', accent: '#FFC51B', fx: 'zsf', power: 0.9, sfx: true,
    rows: [['kesit', 2, 'kesme', 'BAK', 'arka', 'buyu'], ['firil', 2, 'kesme', 'BİR', 'arka', 'buyu'], ['detay', 2, 'kesme', 'DAHA', 'arka', 'buyu'], ['yuvarlan', 2, 'flas', 'BAK', 'arka', 'buyu'], ['kesit', 4, 'flas'], ['adim', 3, 'zoom', '{ad}', 'ust'], ['kapak', 4, 'flas', '{ad}', 'ust']],
  },
  {
    id: 'seksenler', hook: ['siluet', 'Seksenlerden geldi'], label: 'Seksenler', seconds: 15, music: 'day-dreams', font: 'righteous', bg: ['izgara', '#1C1040', '#E83E8C'], ink: '#FFFFFF', accent: '#F26A1B', light: 'gece', fx: 'zk',
    rows: [['havada', 5, 'kesme', 'Bir kahve klasiği', 'ust', 'buyu'], ['donus', 5, 'zoom'], ['dolly', 4, 'zoom', '{ad}', 'ust', 'buyu'], ['nabiz', 5, 'zoom', '{ad}', 'ust', 'buyu']],
  },
  {
    id: 'surpriz', hook: ['carpma', 'Sakın geçmeyin'], label: 'Sürpriz', seconds: 14, music: 'ragtime-getdown', font: 'bangers', bg: ['nokta', '#5B2A86', '#7A3FB0'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'z', sfx: true,
    rows: [['belir', 6, 'kesme', 'Ne olabilir?', 'ust', 'daktilo'], ['zipla', 4, 'flas', 'Sürpriz!', 'ust', 'zipla'], ['yuvarlan', 3, 'daire'], ['dans', 5, 'daire', '{ad}', 'ust', 'zipla']],
  },
  {
    id: 'kahve-molasi', hook: ['carpma', 'Kahve içmeden konuşmayın'], label: 'Kahve Molası', seconds: 15, music: 'unwind', font: 'caveat-brush', bg: ['dalga', '#D9A36A', '#7B4A2B'], ink: '#2E170D', accent: '#FFFFFF', particles: 'cekirdek', light: 'sicak', power: 0.5,
    rows: [['tepeden', 5, 'kesme', 'Mola vakti', 'ust', 'kay'], ['salinim', 5, 'daire', '{ad}', 'ust', 'kay'], ['detay', 4, 'daire'], ['nabiz', 5, 'daire', 'Afiyet olsun', 'ust', 'kay']],
  },
  {
    id: 'anneme', hook: ['siluet', 'Hakkı ödenmez ama...'], label: 'Anneme', seconds: 15, music: 'drifting-piano', font: 'dancing-script', bg: ['bokeh', '#F7D9DF', '#E79AAC'], ink: '#6B1F38', accent: '#FFFFFF', particles: 'kalp', light: 'sicak', power: 0.3,
    rows: [['kapak', 5, 'kesme', 'Canım annem', 'ust', 'kay'], ['yarim', 6, 'karart', '{ad}', 'ust', 'kay'], ['detay', 4, 'karart'], ['havada', 5, 'karart', 'Her yudumda sevgiyle', 'ust', 'kay']],
  },
  {
    id: 'babama', hook: ['carpma', 'Babalar bunu saklar'], label: 'Babama', seconds: 15, music: 'dancing', font: 'alfa-slab-one', bg: ['serit', '#17493C', '#1D5A4A'], ink: '#FFFFFF', accent: '#FFC51B', light: 'sicak',
    rows: [['yukselis', 4, 'kesme', 'Kahraman babam', 'ust', 'buyu'], ['adim', 5, 'silme', '{ad}', 'ust'], ['yarim', 5, 'silme'], ['kapak', 5, 'silme', 'En iyi kahve senin', 'ust']],
  },
  {
    id: 'kurumsal', hook: ['patlama', 'Logonuz her masada'], label: 'Kurumsal', seconds: 16, music: 'good-vibes', font: 'montserrat', bg: ['isik', '#1B2257', '#33408F'], ink: '#FFFFFF', accent: '#55AE58', power: 0.45, textSize: 0.9,
    rows: [['dolly', 5, 'kesme', 'Markanız kahve molasında', 'ust', 'kay'], ['ikili', 5, 'silme', '{ad}', 'ust', 'kay'], ['kalabalik', 5, 'silme', 'Ekibinize toplu baskı', 'ust', 'kay'], ['kapak', 5, 'silme', 'Teklif isteyin', 'ust', 'kay']],
  },
  {
    id: 'taraftar', hook: ['carpma', 'MAÇA HAZIR MISINIZ?'], label: 'Tribün', seconds: 13, music: 'make-funk', font: 'anton', bg: ['gunes', '#8E1B22', '#121214'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'zs', power: 0.9,
    rows: [['ucus', 3, 'kesme', 'HAYDİ', 'arka', 'buyu'], ['zipla', 5, 'flas', '{ad}', 'ust', 'zipla'], ['kesit', 4, 'silme', '{ad}', 'ust', 'zipla'], ['dans', 5, 'silme', 'Maç günü kupası', 'ust', 'zipla']],
  },
  {
    id: 'kis', hook: ['savrul', 'Elleriniz mi üşüdü?'], label: 'Kış', seconds: 15, music: 'first-snow', font: 'grandstander', bg: ['dalga', '#2E5E8C', '#DCEBF5'], ink: '#FFFFFF', accent: '#CF3128', particles: 'kar', power: 0.4,
    rows: [['havada', 5, 'kesme', 'Dışarısı soğuk', 'ust', 'kay'], ['salinim', 5, 'daire', 'Kahve sıcak', 'ust', 'kay'], ['detay', 4, 'daire'], ['kapak', 5, 'daire', '{ad}', 'ust', 'kay']],
  },
  {
    id: 'mezuniyet', hook: ['patlama', 'Kepler havaya!'], label: 'Mezuniyet', seconds: 14, music: 'love-love-love', font: 'paytone-one', bg: ['gunes', '#1B2257', '#26307A'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'z',
    rows: [['yukselis', 4, 'kesme', 'Başardın!', 'ust', 'zipla'], ['donus', 5, 'flas', '{ad}', 'ust', 'zipla'], ['zipla', 4, 'silme'], ['kapak', 5, 'silme', 'Yolun açık olsun', 'ust', 'zipla']],
  },
  {
    id: 'atari', hook: ['firil', 'Yeni oyuncu geldi'], label: 'Atari', seconds: 13, music: 'sunny-afternoon', font: 'press-start-2p', bg: ['kare', '#55AE58', '#4A9E4D'], ink: '#121214', accent: '#FFFFFF', particles: 'yildiz', textSize: 0.75, textStyle: 'kutu',
    rows: [['yukselis', 3, 'kesme', 'Oyun başladı', 'ust', 'daktilo'], ['adim', 5, 'kaydir', '{ad}', 'ust', 'daktilo'], ['zipla', 5, 'kaydir', '{ad}', 'ust', 'daktilo'], ['kule', 5, 'kaydir', 'Yeni seviye', 'ust', 'daktilo']],
  },
  {
    id: 'agir-cekim', hook: ['carpma', 'Nefesinizi tutun'], label: 'Ağır Çekim', seconds: 15, music: 'we-used-to-dance', font: 'montserrat', bg: ['spot', '#121214', '#34343B'], ink: '#FFFFFF', accent: '#F26A1B', light: 'gece', fx: 'zk', sfx: true,
    rows: [['rampa', 6, 'flas', '{ad}', 'ust', 'buyu'], ['detay', 3, 'kesme'], ['rampa', 6, 'flas', 'Her ayrıntısı sizin', 'ust', 'kay'], ['basamak', 4, 'zoom']],
  },
  {
    id: 'uzay-yolculugu', hook: ['firil', 'Dünya dışından geldi'], label: 'Uzay Yolculuğu', seconds: 15, music: 'day-dreams', font: 'audiowide', bg: ['uzay', '#0E1230', '#9ED0E6'], ink: '#FFFFFF', accent: '#FFC51B', light: 'gece', fx: 'z', textSize: 0.85,
    rows: [['havada', 5, 'zoom', 'Kalkışa hazır', 'ust', 'daktilo'], ['sarmal', 6, 'zoom', 'Hedef: masanız', 'ust', 'buyu'], ['dolly', 4, 'flas', '{ad}', 'ust', 'buyu'], ['yorunge', 5, 'zoom', 'İniş başarılı', 'ust', 'daktilo']],
  },
  {
    id: 'cizgi-roman', hook: ['carpma', 'BAM! Kahve geldi'], label: 'Çizgi Roman', seconds: 13, music: 'swingin-richards', font: 'bangers', bg: ['patlak', '#9ED0E6', '#1D47C4'], ink: '#121214', accent: '#FFC51B', fx: 'zs', textStyle: 'kutu', sfx: true, power: 0.95,
    rows: [['yuvarlan', 3, 'kaydir', 'O bir kupa mı?', 'ust', 'zipla'], ['ucus', 3, 'kaydir', 'Yoksa kahraman mı?', 'ust', 'zipla'], ['dans', 5, 'flas', '{ad}!', 'ust', 'zipla'], ['basamak', 4, 'kaydir', 'Macera devam ediyor', 'ust', 'zipla']],
  },
  {
    id: 'son-dakika', hook: ['siluet', 'SON DAKİKA'], label: 'Son Dakika', seconds: 14, music: 'never-giving-up', font: 'anton', bg: ['haber', '#8E1B22', '#CF3128'], ink: '#FFFFFF', accent: '#FFC51B', fx: 'zf', sfx: true,
    rows: [['yorunge', 5, 'flas', 'Beklenen kupa göründü', 'ust', 'daktilo'], ['detay', 3, 'silme', 'İlk görüntüler', 'ust', 'daktilo'], ['ikili', 5, 'silme', '{ad}', 'ust', 'buyu'], ['kapak', 5, 'silme', 'Gelişmeler masanızda', 'ust', 'daktilo']],
  },
  {
    id: 'kupa-yagmuru', hook: ['yagmur', 'Hava durumu: kupa yağışlı'], label: 'Kupa Yağmuru', seconds: 14, music: 'make-funk', font: 'paytone-one', bg: ['nokta', '#1D47C4', '#2B58DA'], ink: '#FFFFFF', accent: '#FFC51B', fx: 'z', power: 0.9,
    rows: [['dusus', 3, 'kesme', 'Birini yakalayın', 'ust', 'zipla'], ['yagmur', 6, 'silme', '{ad}', 'ust', 'zipla'], ['zipla', 4, 'silme'], ['nabiz', 4, 'zoom', 'Bu sizin', 'ust', 'zipla']],
  },
  {
    id: 'ikiz-dans', hook: ['firil', 'Biri size, biri ona'], label: 'İkiz Dans', seconds: 14, music: 'retro-synths', font: 'baloo-2', bg: ['halka', '#5B2A86', '#7A3FB0'], ink: '#FFFFFF', accent: '#FFC51B', fx: 'z', power: 1, textStyle: 'golge',
    rows: [['ayna', 6, 'kesme', 'Tek olmaz', 'ust', 'zipla'], ['ikili', 4, 'kaydir', '{ad}', 'ust', 'zipla'], ['ayna', 6, 'kaydir', 'Çift çift güzel', 'ust', 'zipla']],
  },
  {
    id: 'tribun-dalgasi', hook: ['patlama', 'Dalga başlasın!'], label: 'Meksika Dalgası', seconds: 13, music: 'dancing', font: 'luckiest-guy', bg: ['serit', '#17493C', '#1D5A4A'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'z', power: 0.9,
    rows: [['dalgalan', 6, 'kesme', 'Sıra sizde', 'ust', 'zipla'], ['zipla', 4, 'flas', '{ad}', 'ust', 'zipla'], ['dalgalan', 5, 'silme', 'Herkes ayağa', 'ust', 'zipla']],
  },
  {
    id: 'film-fragmani', hook: ['siluet', 'Tek bir kupa vardı...'], label: 'Film Fragmanı', seconds: 18, music: 'drifting-piano', font: 'cinzel', bg: ['film', '#121214', '#34343B'], ink: '#FFFFFF', accent: '#CF3128', light: 'gece', fx: 'k', power: 0.4, textSize: 0.85,
    rows: [['yorunge', 5, 'karart', 'Bir masa', 'ust', 'kay'], ['detay', 4, 'karart', 'Bir sabah', 'ust', 'kay'], ['sarkac', 4, 'karart', 'Bir yudum', 'ust', 'kay'], ['rampa', 5, 'flas', '{ad}', 'ust', 'buyu'], ['kapak', 5, 'karart', 'Yakında masanızda', 'ust', 'kay']],
  },
  {
    id: 'caz-gecesi', hook: ['siluet', 'Işıklar kısıldı'], label: 'Caz Gecesi', seconds: 16, music: '2-jazz', font: 'limelight', bg: ['spot', '#1B2257', '#F26A1B'], ink: '#FFFFFF', accent: '#FFC51B', light: 'sicak', fx: 'k', power: 0.5,
    rows: [['sarkac', 5, 'karart', 'Bu gece sahnede', 'ust', 'kay'], ['salinim', 5, 'daire', '{ad}', 'ust', 'kay'], ['detay', 3, 'daire'], ['yorunge', 5, 'daire', 'Alkış sizin', 'ust', 'kay']],
  },
  {
    id: 'renk-sarmali', hook: ['patlama', 'Biri yetmez'], label: 'Renk Sarmalı', seconds: 15, music: 'love-love-love', font: 'righteous', bg: ['gunes', '#F26A1B', '#F58540'], ink: '#FFFFFF', accent: '#1B2257', fx: 'z', sfx: true,
    rows: [['sarmal', 7, 'kesme', 'Hepsi dönüyor', 'ust', 'buyu'], ['gecit', 6, 'daire', 'Siz seçin', 'ust', 'buyu'], ['dalgalan', 5, 'daire', '{ad}', 'ust', 'buyu']],
  },
  {
    id: 'gunaydin', hook: ['tepeden', 'Alarmı erteleyenlere'], label: 'Günaydın', seconds: 15, music: 'good-vibes', font: 'grandstander', bg: ['gunes', '#FFC51B', '#F2B300'], ink: '#121214', accent: '#CF3128', light: 'sicak', power: 0.5,
    rows: [['yukselis', 5, 'daire', 'Günaydın {ad}', 'ust', 'kay'], ['sarkac', 5, 'daire', 'Beş dakika daha', 'ust', 'kay'], ['detay', 4, 'silme'], ['nabiz', 5, 'daire', 'Şimdi uyandık', 'ust', 'zipla']],
  },
  {
    id: 'pazartesi', hook: ['dusus', 'Yine mi pazartesi?'], label: 'Pazartesi', seconds: 14, music: 'ragtime-getdown', font: 'alfa-slab-one', bg: ['kare', '#EFEFEC', '#DEDED9'], ink: '#121214', accent: '#CF3128', textStyle: 'golge', power: 0.8, sfx: true,
    rows: [['sarkac', 4, 'kesme', 'Toplantı uzadı', 'ust', 'daktilo'], ['yuvarlan', 3, 'kaydir', 'E-posta yağdı', 'ust', 'daktilo'], ['belir', 4, 'daire', 'Ama kupam geldi', 'ust', 'zipla'], ['dans', 5, 'flas', 'Dayan {ad}!', 'ust', 'zipla']],
  },
  {
    id: 'geri-sayim', hook: ['detay', 'Hazır mısınız?'], label: 'Geri Sayım', seconds: 13, music: 'never-giving-up', font: 'bebas-neue', bg: ['halka', '#1B2257', '#26307A'], ink: '#FFFFFF', accent: '#F26A1B', fx: 'zf', sfx: true, power: 0.9, textSize: 1.3,
    rows: [['siluet', 2, 'kesme', '3', 'dev', 'buyu'], ['savrul', 2, 'kesme', '2', 'dev', 'buyu'], ['dolly', 2, 'kesme', '1', 'dev', 'buyu'], ['patlama', 4, 'flas'], ['basamak', 5, 'zoom', '{ad}', 'ust', 'buyu'], ['kapak', 4, 'zoom', 'Ve işte karşınızda', 'ust', 'buyu']],
  },
  {
    id: 'ogretmenime', hook: ['savrul', 'Bir harfin kırk yıl hatırı'], label: 'Öğretmenime', seconds: 15, music: 'unwind', font: 'caveat-brush', bg: ['duz', '#17493C', '#1D5A4A'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'yildiz', light: 'sicak', power: 0.45,
    rows: [['kapak', 5, 'kesme', 'Canım öğretmenim', 'ust', 'daktilo'], ['yorunge', 5, 'silme', '{ad}', 'ust', 'kay'], ['detay', 4, 'silme'], ['salinim', 5, 'silme', 'Emeğinize teşekkürler', 'ust', 'daktilo']],
  },
  {
    id: 'yil-donumu', hook: ['siluet', 'O günü hatırla'], label: 'Yıl Dönümü', seconds: 17, music: 'drifting-piano', font: 'great-vibes', bg: ['film', '#4A1022', '#7A1330'], ink: '#FFFFFF', accent: '#F5A9B8', particles: 'sim', light: 'sicak', power: 0.35, textSize: 1.2,
    rows: [['yorunge', 6, 'karart', 'Dün gibi', 'ust', 'kay'], ['sarkac', 5, 'karart', 'Sen ve ben', 'ust', 'kay'], ['detay', 4, 'karart'], ['havada', 6, 'karart', '{ad}', 'ust', 'kay']],
  },
  {
    id: 'dostuma', hook: ['firil', 'Etiketle, o anlar'], label: 'Dostuma', seconds: 14, music: 'sunny-afternoon', font: 'baloo-2', bg: ['dalga', '#55AE58', '#4A9E4D'], ink: '#121214', accent: '#FFFFFF', fx: 'z',
    rows: [['sarkac', 4, 'kesme', 'Kahveni ben ısmarlarım', 'ust', 'zipla'], ['ayna', 5, 'kaydir', 'Kupası benden', 'ust', 'zipla'], ['adim', 5, 'kaydir', '{ad}', 'ust', 'zipla'], ['nabiz', 4, 'daire', 'Dert de kahve de ortak', 'ust', 'kelime']],
  },
  {
    id: 'disko', hook: ['siluet', 'Pist açıldı'], label: 'Disko', seconds: 14, music: 'retro-synths', font: 'bungee', bg: ['spot', '#1C1040', '#E83E8C', true], ink: '#FFFFFF', accent: '#FFC51B', light: 'gece', particles: 'sim', fx: 'zf', power: 1, textSize: 0.8,
    rows: [['basamak', 4, 'flas', 'Dans', 'ust', 'buyu'], ['ayna', 5, 'zoom'], ['dans', 5, 'zoom', '{ad}', 'ust', 'buyu'], ['sarmal', 5, 'flas']],
  },
  {
    id: 'hos-geldin-bebek', hook: ['belir', 'Aileye biri katıldı'], label: 'Hoş Geldin Bebek', seconds: 15, music: 'spring-at-last', font: 'grandstander', bg: ['nokta', '#9ED0E6', '#B9DFF0'], ink: '#1B2257', accent: '#F5A9B8', particles: 'balon', light: 'sicak', power: 0.4,
    rows: [['havada', 5, 'daire', 'Hoş geldin', 'ust', 'kay'], ['sarkac', 5, 'daire', '{ad}', 'ust', 'zipla'], ['yarim', 5, 'daire'], ['kapak', 5, 'daire', 'İyi ki geldin', 'ust', 'kay']],
  },
  {
    id: 'buyuk-harf', hook: ['carpma', 'OKUMADAN GEÇMEYİN'], label: 'Büyük Harf', seconds: 13, music: 'we-used-to-dance', font: 'archivo-black', bg: ['duz', '#FFC51B', '#F26A1B', true], ink: '#121214', accent: '#CF3128', fx: 'z', power: 0.9, sfx: true,
    rows: [['basamak', 4, 'kaydir', 'SİZİN', 'dev', 'buyu'], ['rampa', 4, 'kaydir', 'YAZINIZ', 'dev', 'buyu'], ['adim', 4, 'kaydir', 'SİZİN', 'dev', 'buyu'], ['dans', 5, 'kaydir', 'KUPANIZ', 'dev', 'buyu']],
  },
  {
    id: 'vitrin-turu', hook: ['detay', 'Bir de buradan bakın'], label: 'Vitrin Turu', seconds: 16, music: 'city-lights', font: 'duz', bg: ['isik', '#FFFFFF', '#DEDED9'], ink: '#121214', accent: '#CF3128', power: 0.3, textSize: 0.85,
    rows: [['yorunge', 6, 'kesme', '{ad}', 'ust', 'kay'], ['rampa', 5, 'kesme'], ['tepeden', 4, 'kesme'], ['yorunge', 6, 'daire', 'Kendi tasarımınız', 'alt', 'kay']],
  },
  {
    id: 'sonsuz-donus', sign: false, label: 'Sonsuz Dönüş', seconds: 8, music: 'dancing', font: 'duz', bg: ['halka', '#F26A1B', '#F58540'], ink: '#FFFFFF', accent: '#121214', power: 0.6,
    rows: [['donus', 8, 'kesme', '{ad}', 'ust', 'sabit']],
  },
  // ── Sesi oynayan şablonlar: hangi ses eklenirse onu çalar, çizer, konuşur ──
  {
    id: 'orkestra', hook: ['siluet', 'Sesi açın, konser başlıyor'], label: 'Kupa Orkestrası', seconds: 15, music: 'swingin-richards', font: 'limelight', bg: ['spot', '#3A0F1C', '#CF3128'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'nota', light: 'sicak', fx: 'z', power: 1,
    rows: [['orkestra', 6, 'daire', 'Bu gece sahnede', 'ust', 'ses'], ['davul', 4, 'silme', '{ad}', 'ust', 'ses'], ['orkestra', 6, 'zoom', 'Her kupa bir çalgı', 'ust', 'ses'], ['plak', 4, 'daire']],
  },
  {
    id: 'ses-tablosu', hook: ['carpma', 'Bu resmi ses çizdi'], label: 'Sesin Tablosu', seconds: 15, music: 'make-funk', font: 'archivo-black', bg: ['tablo', '#FFFFFF', '#1D47C4'], ink: '#121214', accent: '#FFC51B', textStyle: 'kutu', power: 1,
    rows: [['davul', 5, 'kesme', 'Her vuruş bir leke', 'ust', 'ses'], ['yorunge', 5, 'kesme'], ['yanki', 5, 'kesme', '{ad}', 'ust', 'ses'], ['nabiz', 4, 'kesme', 'Bir daha aynısı olmaz', 'ust', 'ses']],
  },
  {
    id: 'dj-gecesi', hook: ['firil', 'DJ kabininde bir kupa'], label: 'DJ Gecesi', seconds: 14, music: 'we-used-to-dance', font: 'bungee', bg: ['pist', '#14102E', '#E83E8C'], ink: '#FFFFFF', accent: '#9ED0E6', light: 'gece', textStyle: 'kutu', fx: 'z', power: 1, textSize: 0.8,
    rows: [['plak', 6, 'zoom', 'Plak dönüyor', 'ust', 'ses'], ['sutun', 5, 'flas', '{ad}', 'ust', 'ses'], ['plak', 4, 'zoom'], ['yanki', 5, 'flas', 'Bir tur daha', 'ust', 'ses']],
  },
  {
    id: 'konusan-kupa', hook: ['detay', 'Bu kupa konuşuyor'], label: 'Konuşan Kupa', seconds: 14, music: 'ragtime-getdown', font: 'baloo-2', bg: ['ses', '#F5A9B8', '#FFFFFF'], ink: '#1B2257', accent: '#CF3128', power: 1,
    rows: [['konusan', 6, 'daire', 'Bir sözüm var', 'ust', 'daktilo'], ['detay', 3, 'kesme'], ['konusan', 6, 'kaydir', '{ad}', 'ust', 'ses'], ['salinim', 3, 'daire', 'Dinlediniz mi?', 'ust', 'ses']],
  },
  {
    id: 'davulcu', hook: ['carpma', 'Ritmi kupa tutuyor'], label: 'Davulcu', seconds: 13, music: 'never-giving-up', font: 'anton', bg: ['sok', '#CF3128', '#8E1B22'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'kivilcim', fx: 'zs', power: 1, textStyle: 'golge',
    rows: [['davul', 6, 'flas', 'Dinleyin', 'ust', 'ses'], ['yanki', 4, 'zoom', '{ad}', 'ust', 'ses'], ['davul', 6, 'flas', 'Bas, vur, dön', 'ust', 'ses']],
  },
  {
    id: 'canli-ekolayzer', hook: ['yagmur', 'Müziği gözünüzle görün'], label: 'Kupa Ekolayzeri', seconds: 14, music: 'retro-synths', font: 'audiowide', bg: ['ekolayzer', '#0E1230', '#2B58DA'], ink: '#FFFFFF', accent: '#55AE58', light: 'gece', fx: 'z', power: 1, textSize: 0.8,
    rows: [['sutun', 7, 'zoom', 'Pes solda, tiz sağda', 'ust', 'ses'], ['davul', 4, 'silme', '{ad}', 'ust', 'ses'], ['sutun', 6, 'zoom', 'Hepsi bu şarkı', 'ust', 'ses']],
  },
  {
    id: 'sesin-izi', hook: ['siluet', 'Bu halka bir ses'], label: 'Sesin İzi', seconds: 16, music: 'drifting-piano', font: 'montserrat', bg: ['iz', '#17493C', '#55AE58'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'nota', light: 'sicak', power: 0.9, textSize: 0.85,
    rows: [['havada', 6, 'karart', 'Her sesin izi başka', 'ust', 'kay'], ['donus', 5, 'kesme'], ['plak', 5, 'kesme', '{ad}', 'ust', 'ses'], ['kapak', 5, 'karart', 'Bu da sizinki', 'ust', 'kay']],
  },
  {
    id: 'yanki-vadisi', hook: ['dolly', 'Bir ses, dört kupa'], label: 'Yankı', seconds: 14, music: 'day-dreams', font: 'righteous', bg: ['halka', '#26307A', '#1B2257'], ink: '#FFFFFF', accent: '#F26A1B', particles: 'sim', fx: 'z', power: 1,
    rows: [['yanki', 6, 'zoom', 'Merhaba', 'ust', 'ses'], ['ayna', 5, 'daire', 'merhaba, merhaba', 'ust', 'ses'], ['yanki', 6, 'zoom', '{ad}', 'ust', 'ses']],
  },
  {
    id: 'dans-pisti', hook: ['patlama', 'Pist sizin'], label: 'Işıklı Pist', seconds: 14, music: 'love-love-love', font: 'bungee', bg: ['pist', '#5B2A86', '#FFC51B'], ink: '#FFFFFF', accent: '#1D8C7E', particles: 'konfeti', textStyle: 'kutu', fx: 'z', power: 1, textSize: 0.8,
    rows: [['dans', 5, 'kaydir', 'Herkes sahneye', 'ust', 'ses'], ['orkestra', 5, 'zoom'], ['dalgalan', 5, 'kaydir', '{ad}', 'ust', 'ses'], ['davul', 4, 'flas', 'Durmak yok', 'ust', 'ses']],
  },
  {
    id: 'nota-yagmuru', hook: ['yagmur', 'Hava bugün müzikli'], label: 'Nota Yağmuru', seconds: 15, music: 'good-vibes', font: 'grandstander', bg: ['dalga', '#9ED0E6', '#1D47C4'], ink: '#1B2257', accent: '#CF3128', particles: 'nota', power: 0.95,
    rows: [['sarkac', 5, 'daire', 'Şemsiye gerekmez', 'ust', 'ses'], ['orkestra', 6, 'daire', '{ad}', 'ust', 'ses'], ['havada', 5, 'daire', 'Mırıldanmak serbest', 'ust', 'ses']],
  },
  {
    id: 'kalp-atisi', hook: ['siluet', 'Duyuyor musun?'], label: 'Kalp Atışı', seconds: 15, music: 'spring-at-last', font: 'pacifico', bg: ['sok', '#7A1330', '#A3203F'], ink: '#FFFFFF', accent: '#F5A9B8', particles: 'kalp', light: 'sicak', power: 0.95,
    rows: [['nabiz', 6, 'karart', 'Senin için atıyor', 'ust', 'kay'], ['davul', 5, 'daire', '{ad}', 'ust', 'kay'], ['detay', 4, 'karart'], ['nabiz', 5, 'karart', 'Hep aynı ritimde', 'ust', 'kay']],
  },
  {
    id: 'muzik-kutusu', hook: ['tepeden', 'Kapağı açın'], label: 'Müzik Kutusu', seconds: 16, music: 'first-snow', font: 'dancing-script', bg: ['bokeh', '#1B4D5C', '#9ED0E6'], ink: '#FFFFFF', accent: '#F5A9B8', particles: 'nota', light: 'sicak', power: 0.85, textSize: 1.15,
    rows: [['donus', 7, 'karart', 'Bir hatıra çalıyor', 'ust', 'kay'], ['plak', 5, 'daire', '{ad}', 'ust', 'kay'], ['halka', 6, 'karart', 'Hiç susmasın', 'ust', 'kay']],
  },
  {
    id: 'kivilcim', hook: ['carpma', 'Dikkat, elektrikli'], label: 'Kıvılcım', seconds: 13, music: 'dancing', font: 'bebas-neue', bg: ['isik', '#121214', '#7B2A0E'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'kivilcim', light: 'gece', fx: 'zs', power: 1, textSize: 1.1,
    rows: [['davul', 5, 'flas', 'HER VURUŞTA', 'ust', 'ses'], ['firil', 3, 'kesme'], ['yanki', 5, 'zoom', '{ad}', 'ust', 'ses'], ['basamak', 4, 'flas', 'BİR KIVILCIM', 'ust', 'ses']],
  },
  {
    id: 'sesli-mesaj', hook: ['firil', 'Yeni sesli mesaj'], label: 'Sesli Mesaj', seconds: 15, music: 'unwind', font: 'duz', bg: ['ses', '#0F5C4C', '#CFEBDD'], ink: '#FFFFFF', accent: '#FFC51B', power: 1, textSize: 0.85,
    rows: [['konusan', 6, 'kaydir', 'Dinlemek için dokunun', 'ust', 'daktilo'], ['konusan', 6, 'kesme', '{ad}', 'ust', 'ses'], ['kapak', 4, 'daire', 'Cevabı bu kupada', 'ust', 'kay']],
  },
  {
    id: 'stadyum', hook: ['patlama', 'Işıklar, ses, KUPA'], label: 'Stadyum Konseri', seconds: 15, music: 'never-giving-up', font: 'alfa-slab-one', bg: ['uzay', '#1C1040', '#F26A1B'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'kivilcim', light: 'gece', fx: 'zf', power: 1, textSize: 0.9,
    rows: [['orkestra', 5, 'flas', 'Sahne sizin', 'ust', 'ses'], ['dalgalan', 5, 'silme', '{ad}', 'ust', 'ses'], ['sutun', 5, 'flas'], ['davul', 4, 'zoom', 'Son şarkı değil', 'ust', 'ses']],
  },
  {
    id: 'mutfak-orkestrasi', hook: ['yuvarlan', 'Tık, şangır, fokur'], label: 'Mutfak Orkestrası', seconds: 14, music: 'sunny-afternoon', font: 'luckiest-guy', bg: ['tablo', '#FFE9A8', '#F26A1B'], ink: '#121214', accent: '#55AE58', particles: 'cekirdek', textStyle: 'kutu', light: 'sicak', power: 1,
    rows: [['davul', 5, 'kaydir', 'Kaşık davulda', 'ust', 'ses'], ['orkestra', 6, 'kaydir', 'Fincan solist', 'ust', 'ses'], ['zipla', 4, 'daire', '{ad}', 'ust', 'ses']],
  },
];

/** Şablon panelindeki süzgeç. */
export const TEMPLATE_GROUPS = { sesli: 'Sesle oynayan', hareketli: 'Hareketli', eglenceli: 'Eğlenceli', duygusal: 'Duygusal', ozel: 'Özel gün', sinema: 'Sinema', sade: 'Sade ve iş', dini: 'Dini' } as const;
export type TemplateGroup = keyof typeof TEMPLATE_GROUPS;
const GROUP_IDS: Record<TemplateGroup, string[]> = {
  sesli: ['orkestra', 'ses-tablosu', 'dj-gecesi', 'konusan-kupa', 'davulcu', 'canli-ekolayzer', 'sesin-izi', 'yanki-vadisi', 'dans-pisti', 'nota-yagmuru', 'kalp-atisi', 'muzik-kutusu', 'kivilcim', 'sesli-mesaj', 'stadyum', 'mutfak-orkestrasi'],
  hareketli: ['orkestra', 'davulcu', 'dj-gecesi', 'dans-pisti', 'stadyum', 'kar-ta', 'ritim-dansi', 'renk-gecidi', 'hizli-kesim', 'taraftar', 'ikiz-dans', 'tribun-dalgasi', 'renk-sarmali', 'geri-sayim', 'disko', 'buyuk-harf'],
  eglenceli: ['konusan-kupa', 'mutfak-orkestrasi', 'ses-tablosu', 'surpriz', 'atari', 'cizgi-roman', 'son-dakika', 'kupa-yagmuru', 'pazartesi', 'dostuma', 'gunaydin'],
  duygusal: ['kalp-atisi', 'muzik-kutusu', 'sesli-mesaj', 'sevgiliye', 'anneme', 'babama', 'yil-donumu', 'ogretmenime', 'hos-geldin-bebek'],
  ozel: ['dogum-gunu', 'mezuniyet', 'yil-donumu', 'hos-geldin-bebek', 'ogretmenime', 'anneme', 'babama', 'sevgiliye', 'kis'],
  sinema: ['buyuk-lansman', 'agir-cekim', 'uzay-yolculugu', 'film-fragmani', 'caz-gecesi', 'seksenler'],
  sade: ['sade-studyo', 'vitrin-turu', 'kurumsal', 'kahve-molasi', 'sonsuz-donus'],
  dini: DINI_IDS,
};
export const inGroup = (id: string, group: TemplateGroup) => GROUP_IDS[group].includes(id);

export interface VideoTemplate { id: string; label: string; plan: Plan; /** Yöneticinin kaydettiği. */ own?: boolean }

const scene = ([move, beats, transition = 'kesme', text = '', place = 'ust', anim = 'kelime']: Row, i: number): Scene => ({ id: `s${i + 1}`, move, beats, transition, text, place, anim });

export const TEMPLATES: VideoTemplate[] = [...LIST.map((r): VideoTemplate => ({
  id: r.id,
  label: r.label,
  plan: {
    v: 1, template: r.id, ratio: '9:16', seconds: r.seconds, name: '', sign: r.sign ?? true,
    scenes: [...(r.hook ? [hookScene(r.hook[0], r.hook[1], 'buyu', 'hook')] : []), ...r.rows.map(scene)],
    background: { kind: r.bg[0], a: r.bg[1], b: r.bg[2], swap: Boolean(r.bg[3]) },
    ink: r.ink, accent: r.accent, font: r.font, textStyle: r.textStyle ?? 'duz', textSize: r.textSize ?? 1,
    particles: r.particles ?? 'yok', light: r.light ?? 'studyo',
    effects: { zoom: Boolean(r.fx?.includes('z')), shake: Boolean(r.fx?.includes('s')), flash: Boolean(r.fx?.includes('f')), vignette: Boolean(r.fx?.includes('k')) },
    power: r.power ?? 0.7,
    music: { id: r.music, start: null, volume: 1, sfx: Boolean(r.sfx) },
    watermark: { on: true, place: 'alt' },
  },
})), ...diniTemplates()];

/** İmzayı kullanıcı mı kapattı? Kendisi imzasız olan şablon (Sonsuz Dönüş, ilahi taslakları) sayılmaz. */
export const signOff = (now: Plan) => !now.sign && !now.tempo && !now.hikaye && TEMPLATES.find((x) => x.id === now.template)?.plan.sign !== false;

/** Şablona geçerken kullanıcının kendi seçimleri (ad, boyut, filigran, istenirse müzik) korunur. */
export function applyTemplate(t: VideoTemplate, now: Plan | null, keepMusic = false): Plan {
  const fresh: Plan = { ...t.plan, scenes: t.plan.scenes.map((s) => ({ ...s, id: newSceneId() })) };
  if (!now) return fresh;
  const plan = carrySoz(fresh, now);
  // İmzayı kullanıcı kapattıysa kapalı kalır; şablonun kendisi imzasızsa sonrakine taşınmaz.
  const turnedOff = signOff(now);
  return { ...plan, name: now.name, ratio: now.ratio, watermark: now.watermark, sign: plan.sign && !turnedOff, music: keepMusic ? now.music : plan.music };
}

/** Tek dokunuşla zemin, yazı ve vurgu rengi. */
export const PALETTES: { a: string; b: string; ink: string; accent: string }[] = [
  { a: '#1D47C4', b: '#2B58DA', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#FFC51B', b: '#F2B300', ink: '#121214', accent: '#CF3128' },
  { a: '#CF3128', b: '#B3261E', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#1B2257', b: '#26307A', ink: '#FFFFFF', accent: '#F26A1B' },
  { a: '#17493C', b: '#1D5A4A', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#F5A9B8', b: '#F9C4CF', ink: '#1B2257', accent: '#CF3128' },
  { a: '#F26A1B', b: '#F58540', ink: '#FFFFFF', accent: '#1B2257' },
  { a: '#55AE58', b: '#4A9E4D', ink: '#121214', accent: '#FFFFFF' },
  { a: '#121214', b: '#34343B', ink: '#FFFFFF', accent: '#F26A1B' },
  { a: '#EFEFEC', b: '#DEDED9', ink: '#121214', accent: '#1D47C4' },
  { a: '#FFFFFF', b: '#EFEFEC', ink: '#121214', accent: '#CF3128' },
  { a: '#5B2A86', b: '#7A3FB0', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#7B4A2B', b: '#9A6238', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#9ED0E6', b: '#B9DFF0', ink: '#1B2257', accent: '#CF3128' },
];

export const pick = <T,>(list: T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length];

/** "Sürpriz yap": başka bir şablon, yarı yarıya başka renkler ve aynı türden başka bir müzik. Dini görünümler yalnız kendi aralarında gezilir. */
export function surprise(now: Plan, musicOf: (id: string | null) => string[], random: () => number = Math.random): Plan {
  const plan = applyTemplate(pick(TEMPLATES.filter((t) => t.id !== now.template && isDini(t.plan) === (isDini(now) && !now.hikaye)), random), now);
  if (isDini(plan)) return plan;
  if (random() < 0.5) {
    const p = pick(PALETTES, random);
    plan.background = { ...plan.background, a: p.a, b: p.b };
    plan.ink = p.ink; plan.accent = p.accent;
  }
  const music = musicOf(plan.music.id);
  if (music.length && random() < 0.5) plan.music = { ...plan.music, id: pick(music, random) };
  return plan;
}
