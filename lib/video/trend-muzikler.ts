// Sosyal medyada (Instagram Reels & TikTok) en çok kullanılan trend şarkılar ve her birine özel yaratıcı video taslakları.
// Yalnız yönetici panelinde görünür. Telifli ses dosyası barındırılmaz ve şarkı sözü alıntılanmaz; tüm ekran metinleri özgündür.
// Taslaklar şarkının BPM hızına göre ölçü başlarına oturur; yönetici şarkıyı Instagram/TikTok’ta ya da kendi kaydından ekler (saf, testli).
import { hookBeats } from './zaman';
import { ilahiAudioUrl, ilahiTrackId } from './ilahiler';
import { SIGN_SECONDS } from './imza';
import {
  BackgroundId, LightId, MAX_SECONDS, MoveId, ParticleId, Plan, Scene, TextAnimId, TextStyleId, TransitionId,
} from './model';
import type { Track } from './muzikler';
import type { VideoTemplate } from './sablonlar';

export const TREND_STILLER = { viral: 'Viral akım', estetik: 'Estetik lansman' } as const;
export type TrendStil = keyof typeof TREND_STILLER;

export const TREND_KATEGORILER = {
  hepsi: 'Tümü',
  yerli: 'Yerli viral',
  global: 'Global viral',
  hype: 'Yüksek enerji',
  akim: 'Reels akımı',
  estetik: 'Estetik',
  duygusal: 'Duygusal & hediye',
} as const;
export type TrendKategori = keyof typeof TREND_KATEGORILER;

export interface TrendSarki {
  id: string;
  ad: string;
  kim: string;
  bolge: 'yerli' | 'global';
  kategori: 'hype' | 'akim' | 'estetik' | 'duygusal';
  /** Şarkının dakikadaki vuruş sayısı (BPM). */
  bpm: number;
  /** Yönetici MP3 kaydının süresi (saniye); varsa taslak bu sesle açılır. */
  sure?: number;
  /** Reels / TikTok’ta önerilen başlangıç (nakarat / beat drop) saniyesi. */
  nakarat: number;
  /** Şarkının doğal havasına en yakın varsayılan kurgu stili. */
  stil: TrendStil;
  bg: [BackgroundId, string, string, boolean?];
  ink: string;
  accent: string;
  font: string;
  light?: LightId;
  particles?: ParticleId;
  textStyle?: TextStyleId;
  /** İlk 2 saniyede kaydırmayı durduran özgün kanca. */
  hook: string;
  /** Şarkının temposuna ve akımına göre yazılmış 3 özgün sahne cümlesi. */
  satir: [string, string, string];
  /** Açılış ve kapanış hareketleri. */
  ac?: MoveId;
  son?: MoveId;
  /** Yöneticiye özel akım ve kurgu ipucu. */
  ipucu: string;
  /** Paylaşımda tek tıkla kullanılabilecek hazır açıklama ve etiketler. */
  aciklama: string;
}

const W = '#FFFFFF';
const D = '#121214';

/** Instagram Reels ve TikTok’ta en çok kullanılan güncel trend şarkılar (önce Türkiye, sonra global). */
export const TREND_SARKILAR: TrendSarki[] = [
  {
    id: 'tralala', ad: 'TRALALA', kim: 'Manifest', bolge: 'yerli', kategori: 'akim',
    bpm: 128, sure: 229, nakarat: 34, stil: 'viral',
    bg: ['pist', '#1A0B24', '#E83E8C', true], ink: W, accent: '#FFC51B', font: 'bungee', light: 'gece', particles: 'sim', textStyle: 'kutu',
    ac: 'carpma', son: 'patlama',
    hook: 'Sıradan kupayı bırakın',
    satir: ['Masaya koyun, herkes baksın', 'Tavır da tasarım da sizin', '{ad} sahneye çıktı'],
    ipucu: 'İlk 2 saniyede sert kesme ve drop’ta renk patlamasıyla özgüvenli geçiş akımına tam oturur.',
    aciklama: 'Sıradan kupalara veda. Masaya koyduğunuz an bakışları toplayan tasarım burada.',
  },
  {
    id: 'sebebi-yar', ad: 'Sebebi Yar', kim: 'BLOK3', bolge: 'yerli', kategori: 'estetik',
    bpm: 102, sure: 198, nakarat: 42, stil: 'estetik',
    bg: ['spot', '#0E1230', '#1D47C4'], ink: W, accent: '#FFC51B', font: 'anton', light: 'gece',
    ac: 'siluet', son: 'rampa',
    hook: 'Gece kahvesinin hakkı bu',
    satir: ['Karanlıkta parlayan tek detay', 'İsminiz, tarzınız, kupanız', '{ad} için özel üretildi'],
    ipucu: 'Koyu stüdyo ışığı ve ağır çekim geçişlerle lüks gece moduna uyum sağlar.',
    aciklama: 'Gece kahvesi de tarz ister. İsminize özel baskılı kupa ile detay farkını yaşayın.',
  },
  {
    id: 'napiyosun-mesela', ad: 'Napıyosun Mesela?', kim: 'BLOK3', bolge: 'yerli', kategori: 'akim',
    bpm: 118, sure: 188, nakarat: 36, stil: 'viral',
    bg: ['pist', '#121214', '#CF3128', true], ink: W, accent: '#FFC51B', font: 'anton', light: 'gece', particles: 'kivilcim',
    ac: 'carpma', son: 'davul',
    hook: 'Hâlâ düz kupa mı alıyorsunuz?',
    satir: ['Bir adım öne geçin artık', 'İsminiz net, duruşunuz farklı', 'Masanın yıldızı hazır'],
    ipucu: 'Soru kancasıyla merak uyandırır; hızlı kesimlerle güçlü Reels girişi sağlar.',
    aciklama: 'Hâlâ sıradan kupalarla mı devam? Kendi tasarımınızla masanın havasını değiştirin.',
  },
  {
    id: 'cok-guzel-guluyorsun', ad: 'Çok Güzel Gülüyorsun', kim: 'BLOK3, Poizi', bolge: 'yerli', kategori: 'duygusal',
    bpm: 98, nakarat: 38, stil: 'estetik',
    bg: ['bokeh', '#7A1330', '#E5384F'], ink: W, accent: '#F5A9B8', font: 'pacifico', light: 'sicak', particles: 'kalp',
    ac: 'belir', son: 'salinim',
    hook: 'Gülüşünü kupaya bastırdık',
    satir: ['Her sabah ilk bunu görsün', 'O fotoğraf telefonda kalmasın', 'İyi ki varsın {ad}'],
    ipucu: 'Fotoğraflı kupalarda nakarat girişine denk getirildiğinde yüksek kaydetme alır.',
    aciklama: 'En sevdiğiniz fotoğraf telefonda kalmasın; her sabah gülümseten bir kupaya dönüşsün.',
  },
  {
    id: 'duser-aklima', ad: 'Düşer Aklıma', kim: 'Semicenk', bolge: 'yerli', kategori: 'duygusal',
    bpm: 96, sure: 157, nakarat: 48, stil: 'estetik',
    bg: ['film', '#121214', '#34343B'], ink: W, accent: '#F26A1B', font: 'cinzel', light: 'gece',
    ac: 'siluet', son: 'kapak',
    hook: 'Aklınıza düşen ilk isim kim?',
    satir: ['Bazı anılar rafta kalmaz', 'Her yudumda aynı sıcaklık', 'Ona küçük bir hatıra'],
    ipucu: 'Yorumlara isim etiketleten soru kancasıyla keşfet etkileşimini hızla yükseltir.',
    aciklama: 'Aklınıza ilk gelen kişiyi yoruma etiketleyin. Bazı anılar her yudumda yeniden yaşanır.',
  },
  {
    id: 'yin-yang', ad: 'Yin Yang', kim: 'Motive', bolge: 'yerli', kategori: 'hype',
    bpm: 132, nakarat: 30, stil: 'viral',
    bg: ['serit', '#121214', '#26307A', true], ink: W, accent: '#FFC51B', font: 'bebas-neue', light: 'gece', particles: 'kivilcim',
    ac: 'carpma', son: 'ayna',
    hook: 'Siyah mı, beyaz mı, ikisi mi?',
    satir: ['Zıt renkler aynı masada', 'Biri size, biri en yakınınıza', 'Denge bu kupada'],
    ipucu: '132 BPM hızlı vuruşlarda ikiz dans ve sert açılarla yüksek tempolu vitrin oluşturur.',
    aciklama: 'Zıtlıklar birbirini tamamlar. Biri size, biri en yakınınıza özel çift tasarım.',
  },
  {
    id: 'dvd', ad: 'DVD', kim: 'Motive', bolge: 'yerli', kategori: 'hype',
    bpm: 130, sure: 233, nakarat: 32, stil: 'viral',
    bg: ['izgara', '#0E1230', '#5B2A86', true], ink: W, accent: '#FFC51B', font: 'bebas-neue', light: 'gece', particles: 'sim',
    ac: 'firil', son: 'basamak',
    hook: 'Eski tarz değil, yeni klasik',
    satir: ['Her açıdan kusursuz baskı', 'Parlak yüzey, canlı renkler', 'Koleksiyonluk tek parça'],
    ipucu: 'Retro-modern ızgara zeminde yüksek tempolu hızlı geçişlerle öne çıkar.',
    aciklama: 'Yeni nesil klasik: parlak yüzey, canlı renkler ve tamamen size özel tasarım.',
  },
  {
    id: 'hileli', ad: 'Hileli', kim: 'Manifest, Ajda Pekkan', bolge: 'yerli', kategori: 'hype',
    bpm: 124, sure: 224, nakarat: 44, stil: 'viral',
    bg: ['spot', '#1B2257', '#F26A1B'], ink: W, accent: '#FFC51B', font: 'abril-fatface', light: 'sicak', particles: 'sim',
    ac: 'patlama', son: 'donus',
    hook: 'Bu kadar şık olmak hileli',
    satir: ['Ofiste gözler bu kupada', 'Standart değil, size özel', 'Sahne şimdi {ad}’ın'],
    ipucu: 'Spot ışığı ve ışıltı parçacıklarıyla ürün lansmanı havası verir.',
    aciklama: 'Ofis masasında bu kadar dikkat çekmek biraz hileli olabilir. Tasarımı tamamen size ait.',
  },
  {
    id: 'ara-beni', ad: 'Ara Beni', kim: 'Hadise', bolge: 'yerli', kategori: 'akim',
    bpm: 120, sure: 144, nakarat: 36, stil: 'viral',
    bg: ['gunes', '#CF3128', '#F26A1B'], ink: W, accent: '#FFC51B', font: 'paytone-one', textStyle: 'golge',
    ac: 'firil', son: 'dans',
    hook: 'Mesaj atma, kupa gönder',
    satir: ['Anlatamadığını üstüne yaz', 'Her baktığında seni hatırlasın', 'Sürpriz kapıda'],
    ipucu: 'Eğlenceli ve flörtöz hediye videolarında ilk cümleyle izleyiciyi tutar.',
    aciklama: 'Bazen uzun mesajlara gerek kalmaz; tek bir kupa her şeyi anlatır.',
  },
  {
    id: 'ha-leylim', ad: 'Ha Leylim', kim: 'Mabel Matiz', bolge: 'yerli', kategori: 'estetik',
    bpm: 112, sure: 294, nakarat: 45, stil: 'estetik',
    bg: ['tablo', '#EFEFEC', '#1D47C4'], ink: D, accent: '#CF3128', font: 'righteous', textStyle: 'kutu',
    ac: 'dolly', son: 'yorunge',
    hook: 'Sanat galerisi değil, masanız',
    satir: ['Renkler kupada hayat bulur', 'Kendi çizginizi siz seçin', 'Her yudumda başka bir his'],
    ipucu: 'Sanatsal ve özgün tasarımlı kupalarda renkli zeminle dikkat çeker.',
    aciklama: 'Masanıza karakter katan özgün tasarımlar. Rengini, yazısını ve tarzını siz belirleyin.',
  },
  {
    id: 'eller-uzer', ad: 'Eller Üzer', kim: 'Serkan Nişancı', bolge: 'yerli', kategori: 'akim',
    bpm: 126, sure: 195, nakarat: 32, stil: 'viral',
    bg: ['ekolayzer', '#FFC51B', '#F26A1B'], ink: D, accent: '#1D47C4', font: 'luckiest-guy', particles: 'konfeti', textStyle: 'golge',
    ac: 'patlama', son: 'dalgalan',
    hook: 'Ekip toplandıysa kupalar havaya',
    satir: ['Herkesin adı kendi kupasında', 'Kahve molası şölene dönsün', 'En neşeli hediye burada'],
    ipucu: 'Toplu ofis, arkadaş grubu ve kutlama kupalarında yüksek paylaşım getirir.',
    aciklama: 'Arkadaş grubu ya da ofis ekibi için herkesin adına özel kupalar! Kahve molası şölene dönsün.',
  },
  {
    id: 'havhavhav', ad: 'Havhavhav', kim: 'Lvbel C5', bolge: 'yerli', kategori: 'hype',
    bpm: 136, sure: 126, nakarat: 26, stil: 'viral',
    bg: ['sok', '#CF3128', '#121214', true], ink: W, accent: '#FFC51B', font: 'anton', light: 'gece', particles: 'kivilcim',
    ac: 'carpma', son: 'davul',
    hook: 'Konuşan çok, bu kupa tek',
    satir: ['Kimsede yok, sadece sizde', 'Hızlı baskı, keskin renkler', 'Masada kurallar değişti'],
    ipucu: '136 BPM sert vuruşlarda flaş ve hızlı açı kesimleriyle tam bir gençlik trendi.',
    aciklama: 'Herkeste olanı değil, kimsede olmayanı seçin. Kişiye özel baskı, keskin renkler.',
  },
  {
    id: 'atese-dustum', ad: 'Ateşe Düştüm', kim: 'Mert Demir', bolge: 'yerli', kategori: 'duygusal',
    bpm: 104, nakarat: 52, stil: 'estetik',
    bg: ['isik', '#3A0F1C', '#7B2A0E'], ink: W, accent: '#FFC51B', font: 'dancing-script', light: 'sicak', particles: 'kivilcim',
    ac: 'siluet', son: 'nabiz',
    hook: 'Sıcak kahve, daha sıcak hediye',
    satir: ['İçini ısıtan o tek detay', 'Adını yazdık, ömürlük oldu', 'Sevdiğinize en zarif jest'],
    ipucu: 'Sıcak ışık ve yavaş yakınlaşmayla hediye sezonu ve sevgili kupalarında çok etkilidir.',
    aciklama: 'İçini ısıtan bir kahve ve onu her gün hatırlatan özel bir dokunuş.',
  },
  {
    id: 'askin-olayim', ad: 'Aşkın Olayım', kim: 'Simge', bolge: 'yerli', kategori: 'duygusal',
    bpm: 118, sure: 236, nakarat: 41, stil: 'viral',
    bg: ['bokeh', '#8E1B22', '#CF3128'], ink: W, accent: '#FFC51B', font: 'alfa-slab-one', light: 'sicak', particles: 'kalp',
    ac: 'belir', son: 'ikili',
    hook: 'Kalbini kazanan o hediye',
    satir: ['Çiçek solar, bu kupa kalır', 'Her sabah aynı heyecan', '{ad}’a özel tasarlandı'],
    ipucu: 'Hem sevgili hem taraftar kupalarında güçlü nakarat girişiyle viral etki yaratır.',
    aciklama: 'Çiçek solar ama bu hatıra her sabah masada kalır. Sevdiğinizin adına özel tasarım.',
  },
  {
    id: 'belki', ad: 'Belki', kim: 'Dedublüman', bolge: 'yerli', kategori: 'estetik',
    bpm: 94, sure: 180, nakarat: 54, stil: 'estetik',
    bg: ['dalga', '#1B4D5C', '#0E1230'], ink: W, accent: '#9ED0E6', font: 'montserrat', light: 'gece',
    ac: 'dolly', son: 'havada',
    hook: 'Belki de aradığınız hediye bu',
    satir: ['Sessiz bir akşam, sıcak bir kupa', 'Sözler kısa, anlamı büyük', 'Kendinize de bir tane ayırın'],
    ipucu: 'Sakin, sade ve minimal kupalarda huzurlu bir izleme deneyimi sunar.',
    aciklama: 'Bazen en güzel hediye en sade olanıdır. Kendinize ya da sevdiğinize küçük bir mola.',
  },
  {
    id: 'bi-tek-ben-anlarim', ad: 'Bi’ Tek Ben Anlarım', kim: 'KÖFN', bolge: 'yerli', kategori: 'akim',
    bpm: 122, nakarat: 35, stil: 'viral',
    bg: ['nokta', '#55AE58', '#17493C'], ink: W, accent: '#FFC51B', font: 'baloo-2', textStyle: 'golge',
    ac: 'firil', son: 'ayna',
    hook: 'Onu bir tek siz anlarsınız',
    satir: ['Aranızdaki espriyi kupaya basın', 'Gördüğü an kahkahayı patlatsın', 'En iyi dostun kupası'],
    ipucu: 'Yakın arkadaş etiketleme akımı için ideal; esprili yazılı kupalarla harika gider.',
    aciklama: 'Sadece ikinizin anladığı o espriyi kupaya basıp gönderin. En iyi arkadaşınızı etiketleyin!',
  },
  {
    id: 'renklensin', ad: 'Renklensin', kim: 'Reynmen', bolge: 'yerli', kategori: 'akim',
    bpm: 116, sure: 198, nakarat: 39, stil: 'viral',
    bg: ['serit', '#1D47C4', '#2B58DA', true], ink: W, accent: '#FFC51B', font: 'grandstander', particles: 'konfeti',
    ac: 'patlama', son: 'gecit',
    hook: 'Masanız biraz renklensin',
    satir: ['Düz beyaz kupalara elveda', 'Rengini seç, yazını ekle', 'Günün modu hemen değişsin'],
    ipucu: 'Renkli kulp seçeneklerini renk geçidi hareketiyle tek tek sergiler.',
    aciklama: 'Masanızın havası bir kupayla değişsin. Favori renginizi seçin, kendi tasarımınızı oluşturun.',
  },
  {
    id: 'mystical-magical', ad: 'Mystical Magical', kim: 'Benson Boone', bolge: 'global', kategori: 'estetik',
    bpm: 114, sure: 166, nakarat: 43, stil: 'estetik',
    bg: ['uzay', '#1C1040', '#F26A1B'], ink: W, accent: '#FFC51B', font: 'abril-fatface', light: 'sicak', particles: 'sim',
    ac: 'siluet', son: 'sarmal',
    hook: 'Günün başrolü bu kupa',
    satir: ['Sıradan bir sabahı filme çevirin', 'Işık, renk ve sizin imzanız', 'Her detayında ayrı bir büyü'],
    ipucu: 'Global Reels "main character" estetiği: sinematik ışıltı ve yumuşak kamera turu.',
    aciklama: 'Sıradan bir kahve molasını günün en güzel sahnesine çevirin. Kişiye özel tasarım.',
  },
  {
    id: 'man-i-need', ad: 'Man I Need', kim: 'Olivia Dean', bolge: 'global', kategori: 'estetik',
    bpm: 100, nakarat: 37, stil: 'estetik',
    bg: ['duz', '#EFEFEC', '#DEDED9'], ink: D, accent: '#7B4A2B', font: 'cinzel', light: 'sicak',
    ac: 'tepeden', son: 'kapak',
    hook: 'İhtiyacınız olan tek mola',
    satir: ['Sade, zarif ve tamamen size ait', 'İyi kahve iyi kupayı hak eder', 'Kendi ritminizi yakalayın'],
    ipucu: 'Minimalist ve temiz arka planla yüksek kaliteli yaşam tarzı (lifestyle) hissi verir.',
    aciklama: 'Sade, zarif ve tamamen size ait. İyi kahve, iyi bir kupayı hak eder.',
  },
  {
    id: 'nokia', ad: 'NOKIA', kim: 'Drake', bolge: 'global', kategori: 'hype',
    bpm: 128, sure: 265, nakarat: 28, stil: 'viral',
    bg: ['isik', '#0E1230', '#34343B', true], ink: W, accent: '#F26A1B', font: 'archivo-black', light: 'gece', particles: 'kivilcim',
    ac: 'carpma', son: 'basamak',
    hook: 'Herkes soracak: nereden aldın?',
    satir: ['Standart değil, tek parça', 'Net baskı, kusursuz parlaklık', 'Masanın seviyesi yükseldi'],
    ipucu: 'Global flex/hype geçiş akımı: 128 BPM vuruşta sert yakınlaşma ve flaş.',
    aciklama: 'Gören herkesin soracağı o kupa. Yüksek kaliteli baskı, net detaylar, tam sizin tarzınız.',
  },
  {
    id: 'shake-it-to-the-max', ad: 'Shake It To The Max', kim: 'MOLIY, Silent Addy', bolge: 'global', kategori: 'hype',
    bpm: 116, sure: 185, nakarat: 24, stil: 'viral',
    bg: ['ekolayzer', '#5B2A86', '#F26A1B'], ink: W, accent: '#FFC51B', font: 'bungee', particles: 'nota', textStyle: 'kutu',
    ac: 'patlama', son: 'sutun',
    hook: 'Ritim başladı, kupalar sahnede',
    satir: ['Her vuruşta yeni bir açı', 'Enerjisi bitmeyen tasarımlar', 'Sıradaki sizin kupanız'],
    ipucu: 'Afrobeats ritminde kupa ekolayzeri ve dans hareketleriyle göz alıcı tempo.',
    aciklama: 'Enerjisi hiç düşmeyen tasarımlar sahnede. Kendi kupanızı dakikalar içinde tasarlayın.',
  },
  {
    id: 'die-with-a-smile', ad: 'Die With A Smile', kim: 'Lady Gaga, Bruno Mars', bolge: 'global', kategori: 'duygusal',
    bpm: 79, sure: 252, nakarat: 50, stil: 'estetik',
    bg: ['film', '#4A1022', '#7A1330'], ink: W, accent: '#F5A9B8', font: 'great-vibes', light: 'sicak', particles: 'sim',
    ac: 'ikili', son: 'ikili',
    hook: 'İki kupa, tek hikâye',
    satir: ['Yan yana en çok yakışan çift', 'Yıllar geçse de solmayan baskı', 'Birlikte içilen her kahveye'],
    ipucu: '79 BPM yavaş romantik tempo; çift kupası ve yıl dönümü paylaşımlarında çok etkilidir.',
    aciklama: 'İki kupa, tek hikâye. Birlikte içilen her kahveye anlam katan özel çift tasarımı.',
  },
  {
    id: 'espresso', ad: 'Espresso', kim: 'Sabrina Carpenter', bolge: 'global', kategori: 'akim',
    bpm: 104, sure: 201, nakarat: 33, stil: 'viral',
    bg: ['dalga', '#D9A36A', '#7B4A2B'], ink: '#2E170D', accent: W, font: 'caveat-brush', light: 'sicak', particles: 'cekirdek',
    ac: 'tepeden', son: 'nabiz',
    hook: 'Uykuyu açan o meşhur kupa',
    satir: ['Sabahın ilk yudumu buna yakışır', 'Kahvesiz konuşamayanlara özel', 'İsminizi yazın, hazır olsun'],
    ipucu: 'Kahve çekirdeği parçacıklarıyla sabah rutini ve kahve Reels’lerinin yıldızı.',
    aciklama: 'Kahve içmeden güne başlayamayanlar burada mı? Kendi kupanızı şimdi tasarlayın.',
  },
  {
    id: 'birds-of-a-feather', ad: 'Birds of a Feather', kim: 'Billie Eilish', bolge: 'global', kategori: 'duygusal',
    bpm: 105, sure: 231, nakarat: 46, stil: 'estetik',
    bg: ['bokeh', '#2E5E8C', '#9ED0E6'], ink: W, accent: '#FFC51B', font: 'grandstander', light: 'sicak', particles: 'yildiz',
    ac: 'havada', son: 'ayna',
    hook: 'Hep yan yana olmak isteyenlere',
    satir: ['Aynı anda iki ayrı tasarım', 'Biri elinizde, biri aklınızda', 'Ayrılmaz ikilinin kupaları'],
    ipucu: 'Pastel mavi gökyüzü ve havada süzülme hareketiyle arkadaş/sevgili ikili setleri için.',
    aciklama: 'Ayrılmaz ikililer için iki ayrı tasarım, tek bir anlam. Yan yana en çok size yakışır.',
  },
  {
    id: 'timeless', ad: 'Timeless', kim: 'The Weeknd, Playboi Carti', bolge: 'global', kategori: 'hype',
    bpm: 120, sure: 256, nakarat: 34, stil: 'viral',
    bg: ['izgara', '#1C1040', '#E83E8C'], ink: W, accent: '#9ED0E6', font: 'audiowide', light: 'gece',
    ac: 'siluet', son: 'sarmal',
    hook: 'Modası geçmeyen tek tasarım',
    satir: ['Yıkanır, kullanılır, ilk günkü gibi', 'Zamansız çizgi, net detay', 'Kendi imzanızı bırakın'],
    ipucu: 'Synthwave ufuk ve gece ışığıyla modern, zamansız bir ürün vitrini kurar.',
    aciklama: 'Modası geçmeyen, ilk günkü canlılığını koruyan baskı kalitesi. Kendi imzanızı bırakın.',
  },
  {
    id: 'gata-only', ad: 'Gata Only', kim: 'FloyyMenor, Cris MJ', bolge: 'global', kategori: 'akim',
    bpm: 100, nakarat: 29, stil: 'viral',
    bg: ['pist', '#2A1440', '#7A3FB0', true], ink: W, accent: '#FFC51B', font: 'bangers', light: 'gece', particles: 'sim',
    ac: 'firil', son: 'yanki',
    hook: 'Tek bakışta akılda kalır',
    satir: ['Ortamın havasını anında değiştirir', 'Fotoğrafınızı ekleyin, biz basalım', 'Sadece kartabaski.com’da'],
    ipucu: '100 BPM hipnotik ritimde yankı ve fırıldak hareketleriyle yüksek izlenme süresi sağlar.',
    aciklama: 'Tek bakışta akılda kalan tasarım. Fotoğrafınızı veya yazınızı ekleyin, özenle basalım.',
  },
  {
    id: 'ez-derketim-sere-ciya', ad: 'Ez Derketim Sere Çiya', kim: 'Serbang Emrah', bolge: 'yerli', kategori: 'akim',
    bpm: 108, sure: 217, nakarat: 28, stil: 'viral',
    bg: ['dalga', '#1E3A5F', '#D97706'], ink: W, accent: '#FFC51B', font: 'righteous', light: 'sicak', particles: 'sim',
    ac: 'siluet', son: 'donus',
    hook: 'Bunu görenler iki kez bakıyor',
    satir: ['Anadolu ritmi, modern baskı', 'Her açıdan göz alıcı renkler', 'Masanızda fark oluşturun'],
    ipucu: '108 BPM Anadolu-elektronik ritminde 0:28 girişiyle güçlü keşfet etkileşimi alır.',
    aciklama: 'Görenlerin iki kez baktığı özel tasarım kupalar. Kendi tarzınızı dakikalar içinde oluşturun.',
  },
  {
    id: 'madimadi', ad: 'MADİMADİ', kim: 'Viral Remix', bolge: 'yerli', kategori: 'hype',
    bpm: 134, sure: 304, nakarat: 22, stil: 'viral',
    bg: ['pist', '#121214', '#E83E8C', true], ink: W, accent: '#FFC51B', font: 'bungee', light: 'gece', particles: 'konfeti', textStyle: 'kutu',
    ac: 'patlama', son: 'davul',
    hook: '3 saniyede fikriniz değişecek',
    satir: ['Hızlı kesim, keskin detay', 'Her renkte aynı canlılık', 'Sıradaki favoriniz bu'],
    ipucu: '134 BPM yüksek tempo geçiş akımı: 0:22 drop anına oturan hızlı açı kesimleriyle tam uyum.',
    aciklama: 'Yüksek enerjili, capcanlı renklerde kişiye özel baskılı kupalar. Favori renginizi seçin.',
  },
  {
    id: 'kiskanc', ad: 'Kıskanç', kim: 'Sefo', bolge: 'yerli', kategori: 'akim',
    bpm: 124, sure: 162, nakarat: 34, stil: 'viral',
    bg: ['sok', '#26307A', '#CF3128', true], ink: W, accent: '#FFC51B', font: 'anton', light: 'gece', particles: 'kivilcim',
    ac: 'carpma', son: 'ayna',
    hook: 'Ofiste herkes bunu kıskanacak',
    satir: ['Masada tek, elde benzersiz', 'Adınızı yazın, karışmasın', 'Bakışlar hep sizde olsun'],
    ipucu: 'Ofis ve arkadaş grubu şaka akımlarında 0:34 nakarat girişiyle yüksek paylaşım getirir.',
    aciklama: 'Ofiste kupası kaybolanlara kesin çözüm: adınıza özel, bakışları toplayan tasarım.',
  },
  {
    id: 'firtinadayim', ad: 'Fırtınadayım', kim: 'Mabel Matiz', bolge: 'yerli', kategori: 'duygusal',
    bpm: 88, sure: 277, nakarat: 46, stil: 'estetik',
    bg: ['film', '#0E1230', '#4A1022'], ink: W, accent: '#F5A9B8', font: 'playfair-display', light: 'gece', particles: 'sim',
    ac: 'dolly', son: 'kapak',
    hook: 'Bazı hediyeler hiç unutulmaz',
    satir: ['Bir cümleyle kalbe dokunun', 'Her sabah elinde sizin iziniz', 'Ömürlük bir hatıra bırakın'],
    ipucu: '88 BPM yavaş sinematik tempo; anlamlı sözlü ve duygusal hediye videolarında yüksek kaydetme alır.',
    aciklama: 'Bazı hediyeler bir ömür saklanır. Sevdiğiniz için kendi cümlenizi kupaya taşıyın.',
  },
  {
    id: 'yorgun-yillarim', ad: 'Yorgun Yıllarım (Slowed)', kim: 'Cengiz Kurtoğlu', bolge: 'yerli', kategori: 'duygusal',
    bpm: 82, sure: 90, nakarat: 50, stil: 'estetik',
    bg: ['isik', '#121214', '#5A341B'], ink: W, accent: '#FFD56B', font: 'cinzel', light: 'sicak',
    ac: 'siluet', son: 'havada',
    hook: 'Yorgunluğu alan o sıcak kupa',
    satir: ['Akşam çayına eşlik eden anı', 'Eski günler, taze bir yudum', 'Kendinize hak ettiğiniz mola'],
    ipucu: '82 BPM slowed+reverb nostalji akımı: sıcak akşam ışığı ve ağır kamera dönüşüyle çok izlenir.',
    aciklama: 'Günün yorgunluğunu alan o tek kupa. Akşam çayınıza ve kahvenize özel bir dokunuş.',
  },
  {
    id: 'apt', ad: 'APT.', kim: 'ROSÉ, Bruno Mars', bolge: 'global', kategori: 'hype',
    bpm: 149, sure: 173, nakarat: 24, stil: 'viral',
    bg: ['gunes', '#E83E8C', '#121214'], ink: W, accent: '#FFC51B', font: 'luckiest-guy', particles: 'konfeti', textStyle: 'golge',
    ac: 'patlama', son: 'zipla',
    hook: 'Bu ritme dayanabilen kupa yok',
    satir: ['149 BPM hızında renk şöleni', 'Seç, yaz, tasarla, paylaş', 'Masada parti başlasın'],
    ipucu: '149 BPM süper hızlı global akım: 0:24 nakaratında renk patlaması ve hızlı kesimlerle dikkat çeker.',
    aciklama: 'Enerjisi tavan yapan rengârenk kupalar! Kendi tasarımınızı seçin, hemen hazırlayalım.',
  },
  {
    id: 'luther', ad: 'luther', kim: 'Kendrick Lamar, SZA', bolge: 'global', kategori: 'estetik',
    bpm: 138, sure: 311, nakarat: 32, stil: 'estetik',
    bg: ['spot', '#1B2257', '#2E5E8C'], ink: W, accent: '#FFD56B', font: 'montserrat', light: 'sicak', particles: 'sim',
    ac: 'belir', son: 'yorunge',
    hook: 'Zarif, net ve tamamen sizin',
    satir: ['Sade şıklık her masaya uyar', 'İki yüz baskı, tek kalite', 'Özenle hazırlanır, güvenle gelir'],
    ipucu: 'Global temiz estetik (clean aesthetic) akımı: 0:32 girişiyle lüks ürün vitrini hissi verir.',
    aciklama: 'Sade ama etkileyici: iki yüz baskılı, özenle hazırlanmış kişiye özel kupa tasarımları.',
  },
  {
    id: 'messy', ad: 'Messy', kim: 'Lola Young', bolge: 'global', kategori: 'akim',
    bpm: 111, sure: 284, nakarat: 38, stil: 'viral',
    bg: ['tablo', '#EFEFEC', '#CF3128'], ink: D, accent: '#1D47C4', font: 'paytone-one', textStyle: 'kutu',
    ac: 'savrul', son: 'nabiz',
    hook: 'Mükemmel değil, tam size göre',
    satir: ['Kuralsız, özgün, karakterli', 'İçinizden geçeni üstüne yazın', 'Tek kopya, başka kimsede yok'],
    ipucu: '111 BPM samimi/dürüst (anti-marketing) Reels akımı: 0:38 girişiyle yüksek yorum etkileşimi alır.',
    aciklama: 'Herkesinki gibi olmak zorunda değil. İçinizden geçeni kupanıza yazın, tek kopya olsun.',
  },
];

/** Önerilen başlangıç yeri (dakika:saniye). */
export const trendNakaratAt = (s: TrendSarki) => `${Math.floor(s.nakarat / 60)}:${String(s.nakarat % 60).padStart(2, '0')}`;

export const trendPlanId = (id: string, stil: TrendStil) => `trend-${id}-${stil}`;

export const trendAlt = (s: TrendSarki) => `${s.kim} · ${s.bpm} BPM · giriş ${trendNakaratAt(s)}`;

/** Stil başına yaratıcı hareket seti: viral = yüksek enerji/drop, estetik = sinematik akış. */
const MOVES_OF: Record<TrendStil, MoveId[]> = {
  viral: ['basamak', 'dans', 'adim', 'kesit', 'davul', 'yanki', 'ayna', 'dalgalan', 'sutun', 'firil'],
  estetik: ['yorunge', 'rampa', 'dolly', 'salinim', 'havada', 'sarkac', 'detay', 'donus'],
};
const OPEN: Record<TrendStil, MoveId> = { viral: 'carpma', estetik: 'siluet' };
const PASS: Record<TrendStil, TransitionId[]> = {
  viral: ['flas', 'zoom', 'silme', 'kaydir'],
  estetik: ['karart', 'daire', 'zoom'],
};
const ANIM: Record<TrendStil, TextAnimId> = { viral: 'buyu', estetik: 'kay' };
const READ: Record<TrendStil, number> = { viral: 2.3, estetik: 3.1 };

/** Şarkının seçilen stildeki BPM kilitli kurgusu: her kesim ölçü başına oturur, sonda KAR-TA imzası yer alır. */
export function trendPlan(s: TrendSarki, stil: TrendStil = s.stil): Plan {
  const tempo = s.bpm;
  const bar = 240 / tempo;
  const fits = (sec: number) => Math.max(1, Math.ceil(sec / bar - 0.05));
  const nth = TREND_SARKILAR.indexOf(s);
  const moves = MOVES_OF[stil];
  let m = nth * 3;
  const next = () => { m += 1; return moves[m % moves.length]; };

  const scenes: Scene[] = [];
  let bars = 0;
  const add = (move: MoveId, n: number, transition: TransitionId, text: string, place: Scene['place'], anim: TextAnimId) => {
    scenes.push({
      id: scenes.length ? `s${scenes.length}` : 'hook',
      move,
      beats: n * 4,
      transition,
      text,
      place,
      anim,
      ...(scenes.length ? {} : { hook: true }),
    });
    bars += n;
  };

  add(s.ac ?? OPEN[stil], hookBeats(s.hook, tempo) / 4, 'kesme', s.hook, 'dev', stil === 'viral' ? 'buyu' : 'kelime');

  s.satir.forEach((text, i) => {
    const n = fits(READ[stil]);
    const last = i === s.satir.length - 1;
    const pass = PASS[stil][(nth + i) % PASS[stil].length];
    if (stil === 'estetik' || n < 2) {
      add(last && s.son ? s.son : next(), n, pass, text, 'ust', ANIM[stil]);
    } else {
      add(next(), n - 1, pass, text, 'ust', ANIM[stil]);
      add(last && s.son ? s.son : next(), 1, 'kesme', text, 'ust', ANIM[stil]);
    }
  });

  // Baskıyı yazısız parlatan kısa final anı + KAR-TA imzası
  add(stil === 'viral' ? 'detay' : 'kapak', 1, PASS[stil][0], '', 'alt', 'sabit');

  const contentSec = bars * bar;
  const seconds = Math.min(MAX_SECONDS, Math.round((contentSec + SIGN_SECONDS) * 100) / 100);
  const energetic = stil === 'viral';

  return {
    v: 1,
    template: trendPlanId(s.id, stil),
    ratio: '9:16',
    name: '',
    tempo,
    trend: trendPlanId(s.id, stil),
    scenes,
    seconds,
    background: { kind: s.bg[0], a: s.bg[1], b: s.bg[2], swap: Boolean(s.bg[3]) },
    ink: s.ink,
    accent: s.accent,
    font: s.font,
    textStyle: s.textStyle ?? (energetic ? 'golge' : 'duz'),
    textSize: energetic ? 1.08 : 0.96,
    particles: s.particles ?? 'yok',
    light: s.light ?? 'studyo',
    effects: {
      zoom: energetic,
      shake: energetic && s.kategori === 'hype',
      flash: energetic && (s.kategori === 'hype' || s.kategori === 'akim'),
      vignette: s.light === 'gece',
    },
    power: energetic ? 0.95 : 0.45,
    music: s.sure
      ? { id: ilahiTrackId(s.id), start: s.nakarat, volume: 1, sfx: energetic }
      : { id: null, start: null, volume: 1, sfx: energetic },
    sign: true,
    watermark: { on: true, place: 'alt' },
  };
}

/** Her trend şarkının kendi varsayılan stilindeki taslağı (Şablonlar paneli için). */
export const TREND_TEMPLATES: VideoTemplate[] = TREND_SARKILAR.map((s) => ({
  id: trendPlanId(s.id, s.stil),
  label: s.ad,
  plan: trendPlan(s),
}));

/** Yönetici video stüdyosunda çalan trend şarkı sesleri (yalnız yönetici oturumuyla erişilir). */
export const TREND_TRACKS: Track[] = TREND_SARKILAR.filter((s): s is TrendSarki & { sure: number } => typeof s.sure === 'number').map((s) => ({
  id: ilahiTrackId(s.id), ad: s.ad, tur: 'ilahi', bpm: s.bpm, sure: s.sure, url: ilahiAudioUrl(s.id),
}));

const byPlan = new Map(
  TREND_SARKILAR.flatMap((s) => (Object.keys(TREND_STILLER) as TrendStil[]).map((stil) => [trendPlanId(s.id, stil), { s, stil }] as const)),
);

/** Kurgu bir trend müzik taslağıysa şarkısı ve stili. */
export const trendOf = (plan: Pick<Plan, 'trend'>) => byPlan.get(plan.trend ?? '') ?? null;

/** Kategoriye göre trend şarkıları süzer. */
export function filterTrend(kategori: TrendKategori): TrendSarki[] {
  if (kategori === 'hepsi') return TREND_SARKILAR;
  if (kategori === 'yerli' || kategori === 'global') return TREND_SARKILAR.filter((s) => s.bolge === kategori);
  return TREND_SARKILAR.filter((s) => s.kategori === kategori);
}

/** Şarkıyı TikTok’ta aramak için bağlantı. */
export const trendTikTokSearch = (s: TrendSarki) =>
  `https://www.tiktok.com/search?q=${encodeURIComponent(`${s.ad} ${s.kim.split(',')[0]}`)}`;

/** Şarkıyı Instagram Reels seslerinde aramak için kopyalanabilir ad. */
export const trendSearchName = (s: TrendSarki) => `${s.ad} ${s.kim.split(',')[0]}`;

/** Sosyal medya paylaşımı için hazır açıklama + etiketler. */
export function trendCaption(s: TrendSarki, siteUrl: string): string {
  const host = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const tags = s.kategori === 'duygusal'
    ? '#kişiyeözelkupa #hediyelikkupa #özelhediye #kartabaski #reels'
    : '#kişiyeözelkupa #kupabaskı #tasarımkupa #kartabaski #reels';
  return `${s.aciklama}\n\nKendi kupanızı dakikalar içinde tasarlayın: ${host}\n\n${tags}`;
}
