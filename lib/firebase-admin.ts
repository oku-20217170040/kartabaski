import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { Firestore, getFirestore, Query, Transaction } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { countFirestoreReads, createMeter } from './okuma-sayaci';

function getPrivateKey(): string {
  const raw = process.env.FIREBASE_ADMIN_PRIVATE_KEY || '';
  // Vercel stores multiline values with literal \n — convert to real newlines
  return raw.replace(/\\n/g, '\n');
}

const adminApp =
  getApps().find((a) => a.name === 'admin') ||
  initializeApp(
    {
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: getPrivateKey(),
      }),
    },
    'admin'
  );

export { adminApp };
export const adminDb = getFirestore(adminApp);
export const adminAuth = getAuth(adminApp);

// Okuma sayacı: günlük kotayı neyin tükettiği günlükten görülsün (`[okuma]` satırları).
const meter = createMeter((line) => console.log(line));
// Sayım sorgusunun sınıfı dışa açılmıyor; örneğinden alınır (ağa çıkmaz).
const sample = adminDb.collection?.('_').count?.();
const AggregateQuery = sample ? { prototype: Object.getPrototypeOf(sample) as object } : undefined;
countFirestoreReads({ AggregateQuery, Firestore, Query, Transaction }, meter);
if (process.env.NODE_ENV !== 'test') {
  setInterval(meter.tick, 60_000).unref?.();
  process.once('beforeExit', meter.flush);
}
