import 'server-only';
import { cloudinaryUrl } from '../format';
import { SITE_URL } from '../site';
import type { SocialPlatform } from '../social-types';
import { feedImageUrl } from '../instagram-utils';
import { isConnected, publishCarousel, publishSinglePost, publishStory } from '../instagram';
import { getFacebookConfig, publishFacebookStory, publishToFacebookPage } from '../facebook-page';
import { publishThreadsMedia, threadsConfigured } from '../threads';
import { channelConfigured, tgChannel } from '../telegram-channel';
import { createPin, listBoards, pinterestConfigured } from '../pinterest';
import { ensureBoard } from '../pinterest-auto';
import { boardNameFor, pinTitle } from '../pinterest-utils';
import { getTikTokState, sendPhotoDraft, tiktokConfigured } from '../tiktok';
import { tiktokPhotoUrls, tiktokStoryUrl } from '../tiktok-utils';
import { clip, productUrl } from '../social-content-utils';
import { hikayeOrnegi, hikayeUrl } from './hikaye';
import { ornekVarMi } from './ornek';
import { kisaMetin, telegramMetni, uzunMetin } from './metin';
import { sablonBaglantisi, sablonGorseli, sablonKisa, sablonMetni, sablonTelegram, type SosyalSablon } from './sablon';
import type { Paylasim, PaylasimUrun } from './types';

export type YayinSonucu = { atlandi: string } | { remoteId: string };

const cloud = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';
const jpg = (id: string) => cloudinaryUrl(id, 'f_jpg,q_auto,w_1080,c_limit');
const square = (id: string) => cloudinaryUrl(id, 'f_jpg,q_auto,w_1000,h_1000,c_pad,b_white');

/** Şablon paylaşımı: tek, hazır kare görsel. */
export async function sablonYayinla(platform: SocialPlatform, item: Paylasim, t: SosyalSablon): Promise<YayinSonucu> {
  const url = sablonGorseli(t.id);
  const caption = item.caption || sablonMetni(t);
  const short = (item.caption || sablonKisa(t, 500)).slice(0, 500);

  switch (platform) {
    case 'instagram': {
      if (!(await isConnected())) return { atlandi: 'bağlı değil' };
      return { remoteId: await publishSinglePost(url, caption) };
    }
    case 'facebook': {
      if (!getFacebookConfig()) return { atlandi: 'bağlı değil' };
      return { remoteId: await publishToFacebookPage([url], caption) };
    }
    case 'threads': {
      if (!threadsConfigured()) return { atlandi: 'bağlı değil' };
      return { remoteId: (await publishThreadsMedia([url], short)).id };
    }
    case 'telegram': {
      if (!channelConfigured()) return { atlandi: 'bağlı değil' };
      // Elle yazılan metin olduğu gibi (düz) gider; otomatik metin HTML biçimlidir.
      const text = item.caption ? { caption: item.caption.slice(0, 1024) } : { caption: sablonTelegram(t), parse_mode: 'HTML' };
      const out = await tgChannel('sendPhoto', { photo: url, ...text });
      if (!out.ok) throw new Error(out.error ?? 'Telegram hatası');
      return { remoteId: String(out.messageId ?? 'gönderi') };
    }
    case 'pinterest': {
      if (!(await pinterestConfigured())) return { atlandi: 'bağlı değil' };
      const board = await ensureBoard(await listBoards(), 'Hazır Şablonlar');
      return {
        remoteId: await createPin({
          boardId: board.id, title: pinTitle(`${t.ad} kupa şablonu`), description: short,
          link: sablonBaglantisi(t), imageUrls: [url],
        }),
      };
    }
    default:
      return { atlandi: 'bu tür paylaşılmıyor' };
  }
}

export async function yayinla(platform: SocialPlatform, item: Paylasim, u: PaylasimUrun): Promise<YayinSonucu> {
  const story = item.kind === 'hikaye';
  const ids = item.imageIds;
  const storyImage = async () => {
    const ornek = hikayeOrnegi(ids[0], u);
    return hikayeUrl(cloud(), ids[0], u, ornek ? await ornekVarMi(cloud(), ornek.kimlik) : false);
  };

  switch (platform) {
    case 'instagram': {
      if (!(await isConnected())) return { atlandi: 'bağlı değil' };
      if (story) return { remoteId: await publishStory(await storyImage()) };
      const urls = ids.map((id) => feedImageUrl(cloud(), id));
      const caption = item.caption || uzunMetin(u, item.color);
      return { remoteId: urls.length === 1 ? await publishSinglePost(urls[0], caption) : await publishCarousel(urls, caption) };
    }
    case 'facebook': {
      if (!getFacebookConfig()) return { atlandi: 'bağlı değil' };
      if (story) return { remoteId: await publishFacebookStory(await storyImage()) };
      return { remoteId: await publishToFacebookPage(ids.map(jpg), item.caption || uzunMetin(u, item.color)) };
    }
    case 'threads': {
      if (!threadsConfigured()) return { atlandi: 'bağlı değil' };
      const out = await publishThreadsMedia(ids.map(jpg), (item.caption || kisaMetin(u, item.color, 500)).slice(0, 500));
      return { remoteId: out.id };
    }
    case 'telegram': {
      if (!channelConfigured()) return { atlandi: 'bağlı değil' };
      const caption = telegramMetni(u, item.color);
      const out = ids.length === 1
        ? await tgChannel('sendPhoto', { photo: jpg(ids[0]), caption, parse_mode: 'HTML' })
        : await tgChannel('sendMediaGroup', {
            media: ids.slice(0, 10).map((id, i) => ({ type: 'photo', media: jpg(id), ...(i === 0 ? { caption, parse_mode: 'HTML' } : {}) })),
          });
      if (!out.ok) throw new Error(out.error ?? 'Telegram hatası');
      return { remoteId: String(out.messageId ?? 'albüm') };
    }
    case 'pinterest': {
      if (!(await pinterestConfigured())) return { atlandi: 'bağlı değil' };
      const board = await ensureBoard(await listBoards(), boardNameFor(u.category));
      return {
        remoteId: await createPin({
          boardId: board.id,
          title: pinTitle(u.title),
          description: item.caption ? clip(item.caption, 500) : kisaMetin(u, item.color, 500),
          link: productUrl(u.slug),
          imageUrls: story ? [await storyImage()] : ids.slice(0, 5).map(square),
        }),
      };
    }
    case 'tiktok': {
      if (!tiktokConfigured() || !(await getTikTokState()).accessToken) return { atlandi: 'bağlı değil' };
      // Hikâye de taslaktır (tek fotoğraf): TikTok'un arayüzünde hikâye gönderimi yok, paylaşan kişi hikâye yapar.
      if (story) {
        return {
          remoteId: await sendPhotoDraft({
            title: clip(`Hikâye: ${u.title}`, 90),
            description: `Hikâye olarak paylaşın. ${productUrl(u.slug)}`,
            photoUrls: [tiktokStoryUrl(SITE_URL, u.id, ids[0])],
          }),
        };
      }
      const photoUrls = tiktokPhotoUrls(SITE_URL, ids);
      if (!photoUrls.length) return { atlandi: 'uygun fotoğraf yok' };
      return {
        remoteId: await sendPhotoDraft({
          title: clip(u.title, 90),
          description: item.caption ? clip(item.caption, 2000) : kisaMetin(u, item.color, 2000),
          photoUrls,
        }),
      };
    }
  }
}
