import type { BroadcastVideo } from '../social-broadcast-types';
import type { SocialPlatform } from '../social-types';

export type PaylasimTur = 'karusel' | 'hikaye' | 'sablon' | 'video';
export type HedefDurum = 'bekliyor' | 'gonderiliyor' | 'tamam' | 'hata' | 'atlandi' | 'belirsiz';
export interface Hedef { status: HedefDurum; attempts: number; remoteId?: string; error?: string; at?: number }
export type PaylasimDurum = 'bekliyor' | 'yayinlandi' | 'kismi' | 'hata' | 'iptal';

export interface Paylasim {
  key: string;
  kind: PaylasimTur;
  productId: string; // 'sablon' türünde şablon kimliği
  color: string; // '' = karışık karusel ya da hikâye
  imageIds: string[];
  at: number;
  status: PaylasimDurum;
  caption: string; // '' = yayın anında otomatik
  targets: Partial<Record<SocialPlatform, Hedef>>;
  createdAt: number;
  video?: BroadcastVideo; // 'video' türü: havuzdaki videonun kopyası
  hook?: string;
  elle?: boolean; // saati elle seçildi: günlük sayıma ve saat ayarı yenilemesine girmez
}

export interface UrunRenk { name: string; images: string[] }

/** Paylaşıma uygun ürün: aktif, görselli, stokta. `colors` yalnız stoktaki renkleri taşır. */
export interface PaylasimUrun {
  id: string;
  title: string;
  slug: string;
  category: string;
  shortDesc: string;
  deliveryDays: number;
  createdAt: number;
  images: string[];
  colors: UrunRenk[];
  price: number; // tekli adet fiyatı (₺)
  indirim: boolean; // çoklu alımda adet fiyatı düşüyor mu
}

export interface Ayar {
  mode: 'onizleme' | 'canli';
  paused: boolean;
  platforms: Record<SocialPlatform, boolean>;
  kinds: Record<PaylasimTur, boolean>; // içerik türü aç/kapat
  carouselTimes: string[];
  storyTimes: string[];
  templateTimes: string[];
  videoTimes: string[];
  covers: Record<string, string>; // grup anahtarı → görsel kimliği
}

export const VARSAYILAN_AYAR: Ayar = {
  mode: 'onizleme',
  paused: false,
  platforms: { instagram: true, facebook: true, threads: true, telegram: true, pinterest: true, tiktok: true },
  kinds: { karusel: true, hikaye: true, sablon: false, video: true }, // yeni tür panelden açılır
  carouselTimes: ['11:00'],
  storyTimes: ['09:00', '14:00', '20:00'],
  templateTimes: ['16:00'],
  videoTimes: ['19:30'],
  covers: {},
};

export const PLATFORMLAR: Record<PaylasimTur, SocialPlatform[]> = {
  karusel: ['instagram', 'facebook', 'threads', 'telegram', 'pinterest', 'tiktok'],
  hikaye: ['instagram', 'facebook', 'pinterest', 'tiktok'],
  sablon: ['instagram', 'facebook', 'threads', 'telegram', 'pinterest'],
  video: ['instagram', 'facebook', 'threads', 'telegram', 'tiktok'],
};

export const KARUSEL_MAX = 10;
export const MAX_DENEME = 3;
export const UFUK_GUN = 3;
