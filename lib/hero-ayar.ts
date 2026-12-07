import 'server-only';

import { unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';
import { DEFAULT_HERO, parseHero, type HeroId } from './hero';

const heroDoc = () => adminDb.collection('settings').doc('hero');

export async function readHero(): Promise<HeroId> {
  return parseHero((await heroDoc().get()).data()?.active);
}

const cached = unstable_cache(readHero, ['hero-secimi'], { tags: ['hero'], revalidate: 3600 });

/** Ana sayfa için: okunamazsa varsayılan gösterilir. */
export const getHero = (): Promise<HeroId> => cached().catch(() => DEFAULT_HERO);

export async function writeHero(active: HeroId): Promise<void> {
  await heroDoc().set({ active, updatedAt: Date.now() });
}
