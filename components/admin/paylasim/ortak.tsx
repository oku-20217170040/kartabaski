import { IconFacebook, IconInstagram, IconPinterest, IconTelegram, IconThreads, IconTikTok } from '@/components/admin/icons';
import type { PaylasimTur } from '@/lib/paylasim/types';
import type { SocialPlatform } from '@/lib/social-types';
import type { PanelData } from '@/lib/actions-paylasim';

export type Calistir = (job: () => Promise<{ error?: string }>, ok: string) => Promise<void>;
export interface PanelProps { data: PanelData; busy: boolean; run: Calistir }

export const KANAL: Record<SocialPlatform, { ad: string; Icon: (p: { size?: number }) => JSX.Element }> = {
  instagram: { ad: 'Instagram', Icon: IconInstagram },
  facebook: { ad: 'Facebook', Icon: IconFacebook },
  threads: { ad: 'Threads', Icon: IconThreads },
  telegram: { ad: 'Telegram', Icon: IconTelegram },
  pinterest: { ad: 'Pinterest', Icon: IconPinterest },
  tiktok: { ad: 'TikTok', Icon: IconTikTok },
};
export const TUR: Record<PaylasimTur, string> = { karusel: 'Karusel', hikaye: 'Hikâye', sablon: 'Şablon', video: 'Video' };
export const DURUM: Record<string, string> = {
  bekliyor: 'Sırada', gonderiliyor: 'Gönderiliyor', tamam: 'Yayınlandı', hata: 'Hata', atlandi: 'Atlandı',
  belirsiz: 'Belirsiz, kontrol edin', yayinlandi: 'Yayınlandı', kismi: 'Kısmen yayınlandı', iptal: 'Atlandı',
};

export const CANLI_UYARISI = 'Zamanı gelen paylaşımlar yayınlanır; eski ürün, hikâye ve kampanya otomasyonu kapanır. Saati geçmiş bekleyenler gönderilmez.';

const tz = { timeZone: 'Europe/Istanbul' } as const;
export const saat = (at: number) => new Date(at).toLocaleTimeString('tr-TR', { ...tz, hour: '2-digit', minute: '2-digit' });
export const gunAdi = (at: number) => new Date(at).toLocaleDateString('tr-TR', { ...tz, day: 'numeric', month: 'long', weekday: 'long' });
