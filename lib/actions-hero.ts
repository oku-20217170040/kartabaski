'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from './require-admin';
import { readHero, writeHero } from './hero-ayar';
import { isHeroId, type HeroId } from './hero';

export async function getHeroAction(): Promise<HeroId> {
  await requireAdmin();
  return readHero();
}

export async function saveHeroAction(id: string): Promise<void> {
  await requireAdmin();
  if (!isHeroId(id)) throw new Error('Böyle bir açılış ekranı yok.');
  await writeHero(id);
  revalidateTag('hero');
  revalidatePath('/');
}
