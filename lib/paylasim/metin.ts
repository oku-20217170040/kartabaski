// Paylaşım açıklamaları (testli, saf).
import { PHONE_DISPLAY } from '../constants';
import { clip, hashtagsFor, productUrl } from '../social-content-utils';
import type { PaylasimUrun } from './types';

const baslik = (u: PaylasimUrun, color: string) => `☕ ${clip(u.title, 90)}${color ? ` (${color} renk)` : ''}`;
const fiyat = (u: PaylasimUrun) => (u.price > 0 ? `Adet fiyatı: ${u.price.toLocaleString('tr-TR')} ₺` : 'Fiyat için yazın');
const satirlar = (u: PaylasimUrun) => [`💰 ${fiyat(u)}`, ...(u.indirim ? ['Çoklu alımda adet fiyatı düşer.'] : [])];
/** Karışık paylaşımda stoktaki renkler yazılır. */
const renkler = (u: PaylasimUrun, color: string) =>
  !color && u.colors.length > 1 ? [`🎨 Renkler: ${u.colors.map((c) => c.name.toLocaleLowerCase('tr-TR')).join(', ')}`] : [];

export function uzunMetin(u: PaylasimUrun, color: string): string {
  const ozet = clip(u.shortDesc, 200);
  return [
    baslik(u, color), '',
    ...(ozet ? [ozet, ''] : []),
    ...satirlar(u),
    ...renkler(u, color), '',
    `📦 Teslimat: yaklaşık ${u.deliveryDays} iş günü`,
    `📲 Sipariş için WhatsApp: ${PHONE_DISPLAY}`,
    `👉 ${productUrl(u.slug)}`, '',
    hashtagsFor(u.category).join(' '),
  ].join('\n');
}

/** Sınırlı alanlar (Threads, Pinterest, TikTok): sığana kadar son satırlar düşer, bağlantı kalır. */
export function kisaMetin(u: PaylasimUrun, color: string, max: number): string {
  const rows = satirlar(u);
  const build = (n: number) => [baslik(u, color), ...rows.slice(0, n), `👉 ${productUrl(u.slug)}`].join('\n');
  let n = rows.length;
  while (n > 0 && build(n).length > max) n--;
  const text = build(n);
  return text.length <= max ? text : text.slice(0, max);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function telegramMetni(u: PaylasimUrun, color: string): string {
  const rows = satirlar(u).map(esc);
  const build = (ozet: string) =>
    [`<b>${esc(baslik(u, color))}</b>`, ...(ozet ? ['', ozet] : []), '', ...rows, ...renkler(u, color).map(esc), '', `👉 ${productUrl(u.slug)}`].join('\n');
  const full = build(esc(clip(u.shortDesc, 200)));
  return full.length <= 1024 ? full : build('');
}
