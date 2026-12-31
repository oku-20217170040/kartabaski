'use server';

import { readFolderSongs } from './video/ses-klasoru';
import type { FolderSong } from './video/kurgu/muzik';
import { requireAdmin } from './require-admin';
import { popularTemplates } from './sablon-populer';
import { readyTemplates, type ReadyTemplate } from './hazir-tasarimlar';
import { getProducts } from './hero-veri';
import { heroKupalar } from './hero-kupalar';
import { type MugModelId, mugModelFor } from './mug3d';
import { listOrderPage } from './siparis';
import { type OrderLine, orderNo, uploadsComplete } from './siparis-types';
import { isGiftId } from './hediyelik';
import type { VideoUploadTicket } from './social-video';
import type { SavedVideo, VideoLibrary } from './video/kayitli';
import {
  addTemplate, addTrack, deleteVideo, getVideo, listVideos, musicTicket, readLibrary, removeTemplate, removeTrack, saveVideo,
} from './video-admin';

export interface VideoMug { id?: string; slug: string; title: string; model: MugModelId; colors: string[]; image: string; /** Sitedeki bütün fotoğrafları. */ images?: string[] }
export interface VideoPageData { mugs: VideoMug[]; designs: ReadyTemplate[]; popular: string[]; videos: SavedVideo[] }

/** Video yapılabilecek bir sipariş satırı. */
export interface OrderDesign { token: string; no: string; name: string; phone: string; createdAt: number; line: number; item: OrderLine; /** Fotoğrafı ya da PDF'i artık yok (saklama süresi doldu). */ gone: boolean }

export async function listOrderDesignsAction(before: number | null): Promise<{ designs: OrderDesign[]; next: number | null }> {
  await requireAdmin();
  const { orders, next } = await listOrderPage(typeof before === 'number' ? before : null);
  return {
    next,
    designs: orders.flatMap((o) => o.items.flatMap((item, line): OrderDesign[] => (isGiftId(item.productId) || !mugModelFor(item.title) ? [] : [{
      token: o.token, no: orderNo(o), name: o.name, phone: o.phone, createdAt: o.createdAt, line, item,
      gone: !uploadsComplete(item),
    }]))),
  };
}

export async function getVideoPageAction(): Promise<VideoPageData> {
  await requireAdmin();
  const [products, designs, popular, videos] = await Promise.all([getProducts(), readyTemplates(), popularTemplates(), listVideos()]);
  return {
    mugs: heroKupalar(products, []).map((k) => ({ id: k.product.id, slug: k.slug, title: k.title, model: k.model, colors: k.colors, image: k.product.images?.[0] ?? '', images: k.product.images ?? [] })),
    designs,
    popular,
    videos,
  };
}

export async function listVideosAction(): Promise<SavedVideo[]> {
  await requireAdmin();
  return listVideos();
}
export async function getVideoLibraryAction(): Promise<VideoLibrary> {
  await requireAdmin();
  return readLibrary();
}
/** `data/ilahi-ses` klasöründeki şarkılar; klasöre dosya konunca liste kendiliğinden büyür. */
export async function listFolderSongsAction(): Promise<FolderSong[]> {
  await requireAdmin();
  return readFolderSongs();
}
export async function createMusicUploadAction(): Promise<VideoUploadTicket> {
  await requireAdmin();
  return musicTicket();
}
export async function addTrackAction(input: { ad: string; publicId: string; sure: number }): Promise<{ id: string; library: VideoLibrary }> {
  await requireAdmin();
  return addTrack(input);
}
export async function removeTrackAction(id: string): Promise<VideoLibrary> {
  await requireAdmin();
  return removeTrack(String(id));
}
export async function addVideoTemplateAction(input: { label: string; plan: unknown }): Promise<VideoLibrary> {
  await requireAdmin();
  return addTemplate(input);
}
export async function removeVideoTemplateAction(id: string): Promise<VideoLibrary> {
  await requireAdmin();
  return removeTemplate(String(id));
}
export async function saveVideoAction(input: { title: string; video: unknown; webm?: boolean; order?: string; caption?: string }): Promise<SavedVideo> {
  await requireAdmin();
  return saveVideo(input);
}
export async function getVideoAction(token: string): Promise<SavedVideo | null> {
  await requireAdmin();
  return getVideo(String(token));
}
export async function deleteVideoAction(token: string): Promise<void> {
  await requireAdmin();
  await deleteVideo(String(token));
}
