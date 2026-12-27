import 'server-only';
import type { HavuzVideo } from './havuz';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../firebase-admin';
import type { SocialPlatform } from '../social-types';
import { durumHesapla, yenilenecekler, type PlanSonuc } from './plan';
import { MAX_DENEME, VARSAYILAN_AYAR, type Ayar, type Hedef, type Paylasim } from './types';
import type { Beyaz } from './sira';

const col = () => adminDb.collection('paylasim');
const ayarRef = () => adminDb.collection('paylasim_ayar').doc('main');
const gorselRef = () => adminDb.collection('paylasim_ayar').doc('gorsel');
const havuzCol = () => adminDb.collection('paylasim_havuz');
const HAVUZ_LISTE = 200;
const STALE_MS = 10 * 60_000;

let cache: { at: number; value: Ayar } | null = null;

export async function getAyar(fresh = false): Promise<Ayar> {
  if (!fresh && cache && Date.now() - cache.at < 30_000) return cache.value;
  const d = ((await ayarRef().get()).data() ?? {}) as Partial<Ayar>;
  const value: Ayar = {
    ...VARSAYILAN_AYAR, ...d,
    platforms: { ...VARSAYILAN_AYAR.platforms, ...(d.platforms ?? {}) },
    covers: d.covers ?? {},
    kinds: { ...VARSAYILAN_AYAR.kinds, ...(d.kinds ?? {}) },
  };
  cache = { at: Date.now(), value };
  return value;
}

export async function saveAyar(patch: Partial<Ayar>): Promise<Ayar> {
  await ayarRef().set(patch, { merge: true });
  cache = null;
  return getAyar(true);
}

/** Eski ürün otomasyonları bunu sorar. Okunamazsa eski düzen sürer. */
export async function yeniSistemAktif(): Promise<boolean> {
  try {
    return (await getAyar()).mode === 'canli';
  } catch (e) {
    console.warn('[paylasim] ayar okunamadı', e);
    return false;
  }
}

/** En yeni videolar (yayınlanmışlar da: ürün ve şablon sırası onlara bakar). */
export async function listHavuz(): Promise<HavuzVideo[]> {
  return (await havuzCol().orderBy('createdAt', 'desc').limit(HAVUZ_LISTE).get()).docs.map((x) => x.data() as HavuzVideo);
}
export const getHavuz = async (id: string) => (await havuzCol().doc(id).get()).data() as HavuzVideo | undefined;
export const saveHavuz = async (v: HavuzVideo) => { await havuzCol().doc(v.id).set(v); };
export const deleteHavuz = async (id: string) => { await havuzCol().doc(id).delete(); };
/** Otomatik seçimden çıkarılan parçalar. Tek tek eklenip çıkarılır: art arda işaretlemede değişiklik kaybolmaz. */
export const getKapaliMuzik = async (): Promise<string[]> => ((await adminDb.collection('paylasim_ayar').doc('muzik').get()).data()?.kapali as string[] | undefined) ?? [];
export const setMuzikKapali = async (id: string, kapali: boolean) => {
  await adminDb.collection('paylasim_ayar').doc('muzik').set({ kapali: kapali ? FieldValue.arrayUnion(id) : FieldValue.arrayRemove(id) }, { merge: true });
};
export const listHavuzByOrder = async (order: string) => (await havuzCol().where('order', '==', order).get()).docs.map((x) => x.data() as HavuzVideo);
/** Havuz kaydı ve sıradaki kopyası. */
export const removeHavuz = async (id: string) => { await col().doc(`v|${id}`).delete(); await havuzCol().doc(id).delete(); };
export const markHavuzYayin = async (id: string, at: number) => { await havuzCol().doc(id).set({ yayinAt: at }, { merge: true }); };
export const putItem = async (it: Paylasim) => { await col().doc(it.key).set(it); };
export const deleteItem = async (key: string) => { await col().doc(key).delete(); };

export async function getGorsel(): Promise<{ white: Beyaz; usedAt: Record<string, number>; karuselAt: Record<string, number>; coverAt: Record<string, number>; ozet: Record<string, string>; sonYayin?: number; uyariGunu?: string }> {
  const d = (await gorselRef().get()).data() ?? {};
  return { white: (d.white ?? {}) as Beyaz, usedAt: (d.usedAt ?? {}) as Record<string, number>, karuselAt: (d.karuselAt ?? {}) as Record<string, number>, coverAt: (d.coverAt ?? {}) as Record<string, number>, ozet: (d.ozet ?? {}) as Record<string, string>, sonYayin: d.sonYayin as number | undefined, uyariGunu: d.uyariGunu as string | undefined };
}

export const saveOlcum = async (white: Beyaz, ozet: Record<string, string>) => { await gorselRef().set({ white, ozet }, { merge: true }); };
export const saveSaglik = async (patch: { sonYayin?: number; uyariGunu?: string }) => { await gorselRef().set(patch, { merge: true }); };
export const markUsed = async (ids: string[], at: number) => {
  await gorselRef().set({ usedAt: Object.fromEntries(ids.map((id) => [id, at])) }, { merge: true });
};
export const markKarusel = async (group: string, cover: string, at: number) => {
  await gorselRef().set({ karuselAt: { [group]: at }, coverAt: { [cover]: at } }, { merge: true });
};

/**
 * Bekleyenler, son `days` günden itibarenkiler ve tüm şablon paylaşımları (yinelenmesin; günde bir).
 * Tur 30 dakikada bir çalışır: okuma sayısı küçük tutulur (Firestore günlük kotası).
 */
export async function listItems(now: number, days = 3): Promise<Paylasim[]> {
  const [b, s, h] = await Promise.all([
    col().where('status', '==', 'bekliyor').get(),
    col().where('kind', '==', 'sablon').get(),
    col().where('at', '>=', now - days * 86400000).get(),
  ]);
  const map = new Map<string, Paylasim>();
  for (const d of [...b.docs, ...s.docs, ...h.docs]) map.set(d.id, d.data() as Paylasim);
  return Array.from(map.values()).sort((a, b) => a.at - b.at);
}

export async function getItem(key: string): Promise<Paylasim | null> {
  return ((await col().doc(key).get()).data() as Paylasim | undefined) ?? null;
}

export async function applyPlan(p: PlanSonuc): Promise<void> {
  const batch = adminDb.batch();
  for (const key of p.remove) batch.delete(col().doc(key));
  for (const u of p.update) batch.update(col().doc(u.key), { imageIds: u.imageIds });
  for (const key of p.cancel) batch.update(col().doc(key), { status: 'iptal' });
  for (const c of p.close) batch.update(col().doc(c.key), { status: c.status });
  for (const it of p.create) batch.set(col().doc(it.key), it);
  if (p.remove.length + p.update.length + p.cancel.length + p.close.length + p.create.length) await batch.commit();
}

/** Henüz gönderilmemiş sırayı (ya da `filter`e uyanları) siler; planlayıcı yeniden doldurur. */
export async function clearPending(filter: (it: Paylasim) => boolean = () => true): Promise<void> {
  const snap = await col().where('status', '==', 'bekliyor').get();
  const keys = yenilenecekler(snap.docs.map((d) => d.data() as Paylasim).filter(filter));
  if (!keys.length) return;
  const batch = adminDb.batch();
  for (const key of keys) batch.delete(col().doc(key));
  await batch.commit();
}

export const patchItem = async (key: string, patch: Partial<Paylasim>) => { await col().doc(key).update(patch as Record<string, unknown>); };
export const clearTarget = async (key: string, platform: SocialPlatform) => {
  await col().doc(key).update({ [`targets.${platform}`]: FieldValue.delete(), status: 'bekliyor' });
};

/** Hedefi kilitler. Yarım kalmış eski bir gönderim "belirsiz" sayılır ve kendiliğinden yeniden denenmez. */
export async function claimTarget(key: string, platform: SocialPlatform, now: number, platforms: SocialPlatform[]): Promise<boolean> {
  const ref = col().doc(key);
  return adminDb.runTransaction(async (tx) => {
    const it = (await tx.get(ref)).data() as Paylasim | undefined;
    if (!it || it.status === 'iptal') return false;
    const t = it.targets[platform];
    if (t?.status === 'gonderiliyor') {
      if (now - (t.at ?? 0) > STALE_MS) {
        const targets = { ...it.targets, [platform]: { ...t, status: 'belirsiz' as const } };
        tx.update(ref, { targets, status: durumHesapla(targets, platforms) });
      }
      return false;
    }
    if (t && (t.status !== 'hata' && t.status !== 'bekliyor')) return false;
    if ((t?.attempts ?? 0) >= MAX_DENEME) return false;
    tx.update(ref, { [`targets.${platform}`]: { status: 'gonderiliyor', attempts: (t?.attempts ?? 0) + 1, at: now } satisfies Hedef });
    return true;
  });
}

export async function finishTarget(
  key: string, platform: SocialPlatform, result: Pick<Hedef, 'status' | 'remoteId' | 'error'>, platforms: SocialPlatform[]
): Promise<Hedef | null> {
  const ref = col().doc(key);
  return adminDb.runTransaction(async (tx) => {
    const it = (await tx.get(ref)).data() as Paylasim | undefined;
    if (!it) return null;
    const prev = it.targets[platform] ?? { status: 'bekliyor', attempts: 0 };
    const next: Hedef = { status: result.status, attempts: prev.attempts, at: Date.now(),
      ...(result.remoteId ? { remoteId: result.remoteId } : {}), ...(result.error ? { error: result.error.slice(0, 200) } : {}) };
    const targets = { ...it.targets, [platform]: next };
    tx.update(ref, { targets, status: it.status === 'iptal' ? 'iptal' : durumHesapla(targets, platforms) });
    return next;
  });
}
