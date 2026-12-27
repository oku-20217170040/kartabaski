// Planlayıcı: önümüzdeki günlerin boş saatlerini doldurur (testli, saf).
import type { SocialPlatform } from '../social-types';
import { TR_OFFSET_MS, trDayKey } from '../tr-time';
import { colorImages, groupKey, karuselSec, mixImages, productImages, storyPick, type Beyaz } from './sira';
import { sablonDosyasi, sablonSec, type SosyalSablon } from './sablon';
import { slotTimes, isMissed } from './zaman';
import { MAX_DENEME, UFUK_GUN, type Ayar, type Hedef, type Paylasim, type PaylasimDurum, type PaylasimUrun } from './types';

export interface PlanGirdi {
  products: PaylasimUrun[];
  items: Paylasim[];
  ayar: Ayar;
  imageUsedAt: Record<string, number>;
  white: Beyaz;
  now: number;
  templates?: SosyalSablon[];
  karuselUsedAt?: Record<string, number>; // grup anahtarı → son yayın
  coverUsedAt?: Record<string, number>; // görsel → son kapak olduğu an
  ozet?: Record<string, string>; // görsel → içerik özeti (aynı fotoğrafı ayıklamak için)
}
export interface PlanSonuc {
  create: Paylasim[];
  update: { key: string; imageIds: string[] }[]; // tükenen rengin görselleri çıkarılanlar
  cancel: string[];
  close: { key: string; status: 'kismi' | 'hata' }[]; // yarım kalıp günü geçenler
  remove: string[];
}

const stamp = (at: number) => new Date(at + TR_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ');

/** Gün → o güne düşen paylaşım sayısı: saat ayarı değişse de günlük sayı aşılmaz. */
function gunSay(list: Paylasim[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of list.filter((x) => !x.elle)) out[trDayKey(i.at)] = (out[trDayKey(i.at)] ?? 0) + 1;
  return out;
}

export function planla({ products, items, ayar, imageUsedAt, white, now, templates = [], karuselUsedAt = {}, coverUsedAt = {}, ozet = {} }: PlanGirdi): PlanSonuc {
  const out: PlanSonuc = { create: [], update: [], cancel: [], close: [], remove: [] };
  const byId = new Map(products.map((p) => [p.id, p]));
  const templateIds = new Set(templates.map((t) => t.id));
  // Konusu kalmayan paylaşım (ürün ya da rengi tükendi). Şablon listesi boşsa şablon paylaşımlarına dokunulmaz.
  const gone = (it: Paylasim) => {
    if (it.kind === 'sablon') return templates.length > 0 && !templateIds.has(it.productId);
    const u = byId.get(it.productId);
    return !u || (!!it.color && !u.colors.some((c) => c.name === it.color));
  };
  const started = (p: Paylasim) => Object.values(p.targets).some((t) => t && t.attempts > 0);

  // Eski planlayıcıdan kalan, henüz gönderilmemiş kayıtlar: ürün anahtarlı karusel ve düz beyaz fotoğraflı hikâye.
  const legacy = (it: Paylasim) =>
    (it.kind === 'karusel' && /^k\|(?!\d{4}-)/.test(it.key)) || (it.kind === 'hikaye' && it.imageIds.some((id) => white[id] === true));
  for (const it of items) {
    if (it.status !== 'bekliyor') continue;
    if ((gone(it) || legacy(it)) && !started(it)) out.remove.push(it.key);
    else if (isMissed(it.at, now)) {
      if (started(it)) out.close.push({ key: it.key, status: Object.values(it.targets).some((t) => t?.status === 'tamam') ? 'kismi' : 'hata' });
      // Günü geçen karusel taşınmaz: yenisi güncel stoktan seçilir. Video havuza döner.
      else if (it.kind === 'karusel' || it.kind === 'video') out.remove.push(it.key);
      else out.cancel.push(it.key);
    } else if (it.kind !== 'sablon' && it.kind !== 'video' && !started(it)) {
      const available = new Set(productImages(byId.get(it.productId)!));
      const imageIds = it.imageIds.filter((id) => available.has(id));
      if (!imageIds.length) out.remove.push(it.key);
      else if (imageIds.length < it.imageIds.length) out.update.push({ key: it.key, imageIds });
    }
  }

  const removed = new Set(out.remove);
  const karuseller = items.filter((i) => i.kind === 'karusel' && !removed.has(i.key)).sort((a, b) => a.at - b.at);
  const usedGroups = { ...karuselUsedAt };
  const gunluk = gunSay(karuseller);
  for (const k of karuseller) {
    const g = groupKey(k.productId, k.color);
    usedGroups[g] = Math.max(usedGroups[g] ?? 0, k.at);
  }
  const karuselKeys = new Set(karuseller.map((k) => k.key));
  // Sıradakiler de sayılır: art arda gelen iki karusel aynı fotoğraflarla kurulmaz.
  const gecmis = { gorsel: { ...imageUsedAt }, kapak: { ...coverUsedAt }, ozet };
  const isle = (ids: string[], at: number) => {
    for (const id of ids) gecmis.gorsel[id] = Math.max(gecmis.gorsel[id] ?? 0, at);
    if (ids[0]) gecmis.kapak[ids[0]] = Math.max(gecmis.kapak[ids[0]] ?? 0, at);
  };
  for (const k of karuseller) isle(k.imageIds, k.at);
  for (const at of ayar.kinds.karusel ? slotTimes(ayar.carouselTimes, now, UFUK_GUN) : []) {
    const day = trDayKey(at);
    const key = `k|${stamp(at)}`;
    if (karuselKeys.has(key) || (gunluk[day] ?? 0) >= ayar.carouselTimes.length) continue;
    const before = [...karuseller, ...out.create].filter((p) => p.at < at).sort((a, b) => a.at - b.at).pop();
    const pick = karuselSec(products, usedGroups, before);
    if (!pick) break;
    const u = byId.get(pick.productId)!;
    const group = groupKey(pick.productId, pick.color);
    const cover = ayar.covers[group];
    usedGroups[group] = at;
    gunluk[day] = (gunluk[day] ?? 0) + 1;
    const imageIds = pick.color ? colorImages(u, pick.color, cover, white, gecmis) : mixImages(u, cover, white, gecmis);
    isle(imageIds, at);
    out.create.push({
      key, kind: 'karusel', productId: pick.productId, color: pick.color, imageIds,
      at, status: 'bekliyor', caption: '', targets: {}, createdAt: now,
    });
  }

  const stories = items.filter((i) => i.kind === 'hikaye');
  const storyKeys = new Set(stories.map((s) => s.key));
  const gunlukHikaye = gunSay(stories.filter((s) => !removed.has(s.key)));
  const productUsedAt: Record<string, number> = {};
  const usedAt = { ...imageUsedAt };
  for (const s of stories) {
    if (out.remove.includes(s.key)) continue;
    productUsedAt[s.productId] = Math.max(productUsedAt[s.productId] ?? 0, s.at);
    for (const id of s.imageIds) usedAt[id] = Math.max(usedAt[id] ?? 0, s.at);
  }
  for (const at of ayar.kinds.hikaye ? slotTimes(ayar.storyTimes, now, UFUK_GUN) : []) {
    const key = `h|${stamp(at)}`;
    if (storyKeys.has(key) && !removed.has(key)) continue;
    if ((gunlukHikaye[trDayKey(at)] ?? 0) >= ayar.storyTimes.length) continue;
    const pick = storyPick(products, usedAt, productUsedAt, white);
    if (!pick) break;
    gunlukHikaye[trDayKey(at)] = (gunlukHikaye[trDayKey(at)] ?? 0) + 1;
    productUsedAt[pick.productId] = at;
    usedAt[pick.imageId] = at;
    out.create.push({
      key, kind: 'hikaye', productId: pick.productId, color: '', imageIds: [pick.imageId],
      at, status: 'bekliyor', caption: '', targets: {}, createdAt: now,
    });
  }

  const posts = items.filter((i) => i.kind === 'sablon' && !out.remove.includes(i.key)).sort((a, b) => a.at - b.at);
  const postKeys = new Set(posts.map((p) => p.key));
  const gunlukSablon = gunSay(posts);
  const postUsedAt: Record<string, number> = {};
  for (const p of posts) postUsedAt[p.productId] = Math.max(postUsedAt[p.productId] ?? 0, p.at);
  for (const at of ayar.kinds.sablon ? slotTimes(ayar.templateTimes, now, UFUK_GUN) : []) {
    const key = `s|${stamp(at)}`;
    if (postKeys.has(key) || (gunlukSablon[trDayKey(at)] ?? 0) >= ayar.templateTimes.length) continue;
    // Aynı başlık art arda gelmesin diye bir önceki paylaşıma bakılır.
    const before = [...posts, ...out.create.filter((p) => p.kind === 'sablon')]
      .filter((p) => p.at < at).sort((a, b) => a.at - b.at).pop();
    const t = sablonSec(templates, postUsedAt, at, before?.productId);
    if (!t) break;
    postUsedAt[t.id] = at;
    gunlukSablon[trDayKey(at)] = (gunlukSablon[trDayKey(at)] ?? 0) + 1;
    out.create.push({
      key, kind: 'sablon', productId: t.id, color: '', imageIds: [sablonDosyasi(t.id)],
      at, status: 'bekliyor', caption: '', targets: {}, createdAt: now,
    });
  }
  return out;
}

/** Sıra baştan kurulurken silinebilecekler: bekleyen ve hiçbir platforma gönderilmemiş olanlar. */
export const yenilenecekler = (items: Paylasim[]): string[] =>
  items.filter((i) => i.status === 'bekliyor' && !Object.keys(i.targets).length).map((i) => i.key);

export function durumHesapla(targets: Partial<Record<SocialPlatform, Hedef>>, platforms: SocialPlatform[]): PaylasimDurum {
  const list = platforms.map((p) => targets[p]);
  const open = list.some((t) => !t || t.status === 'gonderiliyor' || t.status === 'bekliyor' || (t.status === 'hata' && t.attempts < MAX_DENEME));
  if (open) return 'bekliyor';
  const ok = list.filter((t) => t!.status === 'tamam').length;
  const bad = list.filter((t) => t!.status === 'hata' || t!.status === 'belirsiz').length;
  if (!ok) return 'hata'; // hiçbir platforma gitmedi
  return bad ? 'kismi' : 'yayinlandi';
}
