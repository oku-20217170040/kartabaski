import { waNumber } from '@/lib/cart';
import { videoPageUrl } from '@/lib/video/kayitli';

/** WhatsApp'ı hazır mesajla açar; göndermek yöneticinin elindedir. */
export const waVideoLink = (token: string, phone?: string) =>
  `https://wa.me/${phone ? waNumber(phone) : ''}?text=${encodeURIComponent(`Merhaba, kupanızın videosu hazır:\n${videoPageUrl(token)}`)}`;
