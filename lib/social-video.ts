import 'server-only';
import crypto from 'crypto';
import { logActivity } from './social-settings';
import {
  isConnected as isInstagramConnected,
  refreshTokenIfNeeded as refreshInstagramTokenIfNeeded,
  publishReel,
  publishVideoStory,
} from './instagram';
import { getFacebookConfig, publishFacebookVideo } from './facebook-page';
import { threadsConfigured, refreshThreadsTokenIfNeeded, publishThreadsVideo } from './threads';
import { channelConfigured, sendChannelVideo } from './telegram-channel';
import { pinterestConfigured } from './pinterest';
import { tiktokConfigured, getTikTokState, sendVideoDraft } from './tiktok';
import { limitHashtags } from './tiktok-utils';
import { sendTelegramText } from './notify';
import {
  MAX_STORY_SECONDS,
  TELEGRAM_VIDEO_BYTES,
  TIKTOK_VIDEO_BYTES,
  VIDEO_EAGER,
  VIDEO_FOLDER,
  VIDEO_FORMATS,
  VIDEO_LIGHT,
  VIDEO_MAIN,
  defaultCoverAt,
  videoPosterUrl,
  videoUrl,
} from './social-video-utils';
import type { BroadcastTargetResult, BroadcastVideo, SocialBroadcast } from './social-broadcast-types';
import type { SocialPlatform } from './social-types';

/**
 * Hızlı Paylaşım'da video: tarayıcı dosyayı imzalı biletle doğrudan Cloudinary'ye yükler (sunucudan geçmez),
 * platformlar hazırlanan MP4 sürümünü kullanır.
 */

// ── Yükleme bileti ───────────────────────────────────────────────────────────

export interface VideoUploadTicket {
  url: string;
  fields: Record<string, string>;
}

/** Yalnız video klasörüne ve izinli biçimlere yazabilen, Cloudinary'nin 1 saat kabul ettiği imza. */
export function createVideoUploadTicket(now = Date.now()): VideoUploadTicket {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new Error('Cloudinary bilgileri eksik.');

  const params: Record<string, string> = {
    allowed_formats: VIDEO_FORMATS,
    eager: VIDEO_EAGER,
    eager_async: 'true',
    folder: VIDEO_FOLDER,
    timestamp: String(Math.round(now / 1000)),
  };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const signature = crypto.createHash('sha256').update(toSign + secret).digest('hex');
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud}/video/upload`,
    fields: { ...params, api_key: key, signature },
  };
}

// ── Hazır video ──────────────────────────────────────────────────────────────

const READY_ATTEMPTS = 36;
const READY_DELAY_MS = 5000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ReadyVideo {
  url: string;
  bytes: number;
}

/** Cloudinary sürümü arka planda üretirken 423 döner; hazır olana kadar bekler. */
export async function waitForVideo(url: string, attempts = READY_ATTEMPTS, delayMs = READY_DELAY_MS): Promise<ReadyVideo> {
  let last = 'ağ hatası';
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await wait(delayMs);
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (!res) continue;
    if (res.status === 200 && (res.headers.get('content-type') ?? '').startsWith('video/')) {
      return { url, bytes: Number(res.headers.get('content-length')) || 0 };
    }
    last = `${res.status}${res.headers.get('x-cld-error') ? `: ${res.headers.get('x-cld-error')}` : ''}`;
  }
  throw new Error(`Video hazırlanamadı (${last}). Biraz sonra “Hatalıları Yeniden Dene” ile tekrar deneyin.`);
}

export interface VideoSource {
  main: () => Promise<ReadyVideo>;
  /** Dosyayı kendisi alan platformlar için: sınıra sığan sürümün baytları. */
  file: (limit: number) => Promise<Buffer>;
}

/** Aynı sürüm platformlar arasında bir kez beklenir. */
export function createVideoSource(video: BroadcastVideo): VideoSource {
  const cache = new Map<string, Promise<ReadyVideo>>();
  const ready = (transformation: string) => {
    let p = cache.get(transformation);
    if (!p) {
      p = waitForVideo(videoUrl(video.publicId, transformation));
      cache.set(transformation, p);
    }
    return p;
  };
  const download = async (url: string) => {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(120_000) });
    if (!res.ok) throw new Error(`Video indirilemedi (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  };
  return {
    main: () => ready(VIDEO_MAIN),
    file: async (limit) => {
      const main = await ready(VIDEO_MAIN);
      // Cloudinary boyutu her zaman bildirmez (0): o zaman indirip ölçülür
      if (main.bytes <= limit) {
        const data = await download(main.url);
        if (data.length <= limit) return data;
      }
      const data = await download((await ready(VIDEO_LIGHT)).url);
      if (data.length > limit) throw new Error(`Video bu platform için çok büyük (en çok ${Math.round(limit / 1024 / 1024)} MB)`);
      return data;
    },
  };
}

// ── Platformlara gönderim ────────────────────────────────────────────────────

const shortError = (err: unknown, max = 250): string =>
  (err instanceof Error ? err.message : String(err || 'Bilinmeyen hata')).replace(/\s+/g, ' ').trim().slice(0, max);

export interface PlatformOutcome {
  target: BroadcastTargetResult;
  storyStatus?: BroadcastTargetResult;
}

/**
 * TikTok video taslağı metin kabul etmez: metin yöneticiye ayrı bir Telegram mesajı olarak gider,
 * basılı tutup kopyalanır ve uygulamada açıklamaya yapıştırılır.
 */
async function sendTikTokCaption(caption: string): Promise<boolean> {
  try {
    const intro = await sendTelegramText('TikTok video taslağı gelen kutunuzda. Aşağıdaki metni kopyalayıp uygulamada açıklamaya yapıştırın.');
    return intro && (await sendTelegramText(limitHashtags(caption)));
  } catch {
    return false;
  }
}

/** Videolu yayını tek platforma gönderir; hata fırlatmaz. */
export async function publishVideoToPlatform(
  platform: SocialPlatform,
  item: SocialBroadcast,
  video: BroadcastVideo,
  source: VideoSource,
  now: number,
): Promise<PlatformOutcome> {
  const skipped = (error: string): PlatformOutcome => ({ target: { status: 'skipped', error, updatedAt: now } });
  const coverAt = video.coverAt ?? defaultCoverAt(video.duration);
  const coverUrl = videoPosterUrl(video.publicId, coverAt, 1080);
  const posted = async (out: { id: string; permalink?: string; note?: string }): Promise<PlatformOutcome> => {
    await logActivity(platform, { posted: [item.id], errors: [] }, Date.now()).catch(() => null);
    return {
      target: {
        status: 'posted',
        ...(out.id ? { remoteId: out.id } : {}),
        ...(out.permalink ? { permalink: out.permalink } : {}),
        ...(out.note ? { note: out.note } : {}),
        updatedAt: now,
      },
    };
  };

  try {
    switch (platform) {
      case 'instagram': {
        if (!(await isInstagramConnected())) return skipped('Bağlı değil');
        await refreshInstagramTokenIfNeeded();
        const { url } = await source.main();
        const outcome = await posted(await publishReel(url, item.captions.mainCaption, coverAt * 1000));
        if (!item.instagramStory) return outcome;
        if (video.duration > MAX_STORY_SECONDS) {
          return { ...outcome, storyStatus: { status: 'skipped', error: 'Hikâye için video 60 saniyeyi geçemez', updatedAt: now } };
        }
        try {
          const remoteId = await publishVideoStory(url);
          return { ...outcome, storyStatus: { status: 'posted', remoteId, updatedAt: now } };
        } catch (storyErr) {
          return { ...outcome, storyStatus: { status: 'failed', error: shortError(storyErr), updatedAt: now } };
        }
      }

      case 'facebook': {
        const cfg = getFacebookConfig();
        if (!cfg) return skipped('Bağlı değil');
        const { url } = await source.main();
        const out = await publishFacebookVideo(url, item.captions.mainCaption, cfg, coverUrl);
        return await posted({ ...out, ...(out.coverRejected ? { note: 'Yayınlandı; Facebook seçilen kapağı kabul etmedi, kapağı sayfadan değiştirebilirsiniz.' } : {}) });
      }

      case 'threads': {
        if (!threadsConfigured()) return skipped('Bağlı değil');
        await refreshThreadsTokenIfNeeded(now);
        const { url } = await source.main();
        return await posted(await publishThreadsVideo(url, item.captions.shortCaption));
      }

      case 'telegram': {
        if (!channelConfigured()) return skipped('Bağlı değil');
        const res = await sendChannelVideo(await source.file(TELEGRAM_VIDEO_BYTES), item.captions.mainCaption.slice(0, 1024), coverUrl);
        if (!res.ok) throw new Error(res.error || 'Telegram gönderimi başarısız');
        return await posted({ id: res.messageId !== undefined ? String(res.messageId) : '' });
      }

      case 'pinterest': {
        if (!(await pinterestConfigured())) return skipped('Bağlı değil');
        return skipped('Pinterest’e video henüz gönderilemiyor');
      }

      case 'tiktok': {
        if (!tiktokConfigured() || !(await getTikTokState()).accessToken) return skipped('Bağlı değil');
        const id = await sendVideoDraft(await source.file(TIKTOK_VIDEO_BYTES));
        const sent = await sendTikTokCaption(item.captions.mainCaption);
        return await posted({
          id,
          note: `Taslak olarak gönderildi. TikTok videoda metin kabul etmiyor: ${sent ? 'metin Telegram’dan size gönderildi' : '“Metni kopyala” ile alın'}; uygulamada yapıştırıp kapağı seçin ve yayınlayın.`,
        });
      }
    }
  } catch (err) {
    return { target: { status: 'failed', error: shortError(err), updatedAt: now } };
  }
}
