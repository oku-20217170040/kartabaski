import 'server-only';

import { randomUUID } from 'crypto';
import { mkdir, readFile, rename, writeFile } from 'fs/promises';
import path from 'path';
import type { Product } from '@/types';

// Son başarılı okumadaki ürün listesi. Firestore cevap vermediğinde (günlük kota dolduğunda) mağaza bununla açık kalır.
// Docker'da ayrı birimdedir: yeni yayında silinmez (docker-compose.yml, `son-urunler`).
const DIR = path.join(process.cwd(), '.next', 'cache', 'son-urunler');
const FILE = path.join(DIR, 'urunler.json');

let written = '';

/** Boş liste yazılmaz: eldeki iyi kopyayı ezmesin. Yazılamazsa sayfa etkilenmez. */
export async function saveLastGood(products: Product[]): Promise<void> {
  if (!products.length) return;
  const body = JSON.stringify(products);
  if (body === written) return;
  try {
    await mkdir(DIR, { recursive: true });
    const temp = path.join(DIR, `${randomUUID()}.tmp`);
    await writeFile(temp, body);
    await rename(temp, FILE);
    written = body;
  } catch (err) {
    console.warn('[son-urunler] kopya yazılamadı:', err);
  }
}

/** Kopya yoksa ya da bozuksa null. */
export async function readLastGood(): Promise<Product[] | null> {
  try {
    const list = JSON.parse(await readFile(FILE, 'utf8')) as Product[];
    return Array.isArray(list) && list.length ? list : null;
  } catch {
    return null;
  }
}
