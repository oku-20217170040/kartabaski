// Hızlı Paylaşım videosu — saf yardımcılar (istemci ve sunucu; server-only YOK).
import { CLOUD_NAME } from './format';
import type { BroadcastVideo } from './social-broadcast-types';

export const VIDEO_FOLDER = 'karta-baski/video';
/** Cloudinary ücretsiz planında tek videonun üst sınırı. */
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MIN_VIDEO_SECONDS = 3; // Instagram Reels alt sınırı
export const MAX_VIDEO_SECONDS = 300; // Threads üst sınırı
export const MAX_STORY_SECONDS = 60; // Instagram Hikâye üst sınırı
export const TELEGRAM_VIDEO_BYTES = 50 * 1024 * 1024; // bot ile dosya gönderimi
export const TIKTOK_VIDEO_BYTES = 64 * 1024 * 1024; // tek parçada yükleme

export const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm';
export const VIDEO_FORMATS = 'mp4,mov,m4v,webm';

/** Platformlara verilen sürüm (H.264/AAC). */
export const VIDEO_MAIN = 'c_limit,w_1080,h_1920,q_auto:good,vc_h264,ac_aac';
/** Boyut sınırı olan platformlar için küçük sürüm: 5 dakikada yaklaşık 43 MB. */
export const VIDEO_LIGHT = 'c_limit,w_720,h_1280,br_1000k,vc_h264,ac_aac';
/** Yükleme sırasında arka planda hazırlatılan sürümler. */
export const VIDEO_EAGER = `${VIDEO_MAIN}/mp4|${VIDEO_LIGHT}/mp4`;

const VIDEO_ID_RE = /^karta-baski\/video\/[A-Za-z0-9_-]{1,160}$/;
const VIDEO_NAME_RE = /\.(mp4|mov|m4v|webm)$/i;
const VIDEO_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v']);

const base = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload`;

export function videoUrl(publicId: string, transformation: string = VIDEO_MAIN): string {
  return `${base}/${transformation}/${publicId}.mp4`;
}

const tenth = (n: number) => Math.round(n * 10) / 10;

/** Videonun `at` saniyesindeki karesi (kapak görseli). */
export function videoPosterUrl(publicId: string, at = 0, width = 600): string {
  return `${base}/so_${tenth(Math.max(0, at))},c_limit,w_${width},f_jpg,q_auto/${publicId}.jpg`;
}

/** Seçim yapılmazsa kapak: 3. saniye (kısa videoda ortası). */
export function defaultCoverAt(duration: number): number {
  return tenth(Math.min(3, Math.max(0, duration / 2)));
}

/** Kapak saniyesini videonun içinde tutar. */
export function clampCoverAt(at: number, duration: number): number {
  return Math.max(0, Math.min(tenth(at), tenth(duration - 0.1)));
}

export function isVideoFile(file: { name: string; type: string }): boolean {
  return file.type.startsWith('video/') || VIDEO_NAME_RE.test(file.name);
}

/** Yüklemeden önce dosya denetimi; sorun yoksa null. */
export function videoFileProblem(file: { name: string; type: string; size: number }): string | null {
  if (!VIDEO_TYPES.has(file.type) && !VIDEO_NAME_RE.test(file.name)) return 'Video MP4, MOV ya da WEBM olmalı.';
  if (file.size > MAX_VIDEO_BYTES) return 'Video 100 MB’dan büyük olamaz.';
  return null;
}

export function videoDurationProblem(seconds: number): string | null {
  if (seconds < MIN_VIDEO_SECONDS) return 'Video en az 3 saniye olmalı.';
  if (seconds > MAX_VIDEO_SECONDS + 0.5) return 'Video en çok 5 dakika olabilir.';
  return null;
}

/** İstemciden gelen video bilgisini doğrular; geçersizse undefined. */
export function sanitizeBroadcastVideo(raw: unknown): BroadcastVideo | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const publicId = typeof r.publicId === 'string' ? r.publicId : '';
  const duration = Number(r.duration);
  if (!VIDEO_ID_RE.test(publicId) || !Number.isFinite(duration) || videoDurationProblem(duration)) return undefined;
  const size = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  const cover = typeof r.coverAt === 'number' && Number.isFinite(r.coverAt) ? clampCoverAt(r.coverAt, duration) : undefined;
  return {
    publicId, duration, width: size(r.width), height: size(r.height), bytes: size(r.bytes),
    ...(cover !== undefined ? { coverAt: cover } : {}),
  };
}

/** 75.4 → "1:15". */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
