'use server';

import { requireAdmin } from './require-admin';
import { readyTemplates, type ReadyTemplate } from './hazir-tasarimlar';
import { getProducts } from './hero-veri';
import { heroKupalar } from './hero-kupalar';
import type { MugModelId } from './mug3d';
import type { VideoUploadTicket } from './social-video';
import type { SavedVideo, VideoLibrary } from './video/kayitli';
import {
  addTemplate, addTrack, deleteVideo, getVideo, listVideos, musicTicket, readLibrary, removeTemplate, removeTrack, saveVideo,
} from './video-admin';

export interface VideoMug { slug: string; title: string; model: MugModelId; colors: string[]; image: string }
export interface VideoPageData { mugs: VideoMug[]; designs: ReadyTemplate[]; videos: SavedVideo[] }

export async function getVideoPageAction(): Promise<VideoPageData> {
  await requireAdmin();
  const [products, designs, videos] = await Promise.all([getProducts(), readyTemplates(), listVideos()]);
  return {
    mugs: heroKupalar(products, []).map((k) => ({ slug: k.slug, title: k.title, model: k.model, colors: k.colors, image: k.product.images?.[0] ?? '' })),
    designs,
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
export async function saveVideoAction(input: { title: string; video: unknown; webm?: boolean; order?: string }): Promise<SavedVideo> {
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
