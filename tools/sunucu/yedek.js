// Firestore yedeği: bütün koleksiyonlar (alt koleksiyonlar dahil) tek gzip JSON olarak standart çıktıya.
// Uygulama kapsayıcısında çalışır (anahtarlar kapsayıcının ortamından):
//   sudo docker exec kartabaski node -e "$(cat tools/sunucu/yedek.js)" > db.json.gz
// Erişim anahtarı alanları yedeğe yazılmaz; geri yüklemede canlıdaki değer korunur.
'use strict';

const SECRET = /^(token|accessToken|refreshToken|clientSecret|secret|password)$/i;

/** Firestore değerini türünü koruyan düz JSON'a çevirir. */
function encode(value, key = '') {
  if (SECRET.test(key) && typeof value === 'string' && value) return { __t: 'gizli' };
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : { __t: 'n', v: String(value) };
  if (Array.isArray(value)) return value.map((v) => encode(v));
  if (value instanceof Uint8Array) return { __t: 'bytes', b64: Buffer.from(value).toString('base64') };
  const kind = value.constructor && value.constructor.name;
  if (kind === 'Timestamp') return { __t: 'ts', s: value.seconds, n: value.nanoseconds };
  if (kind === 'GeoPoint') return { __t: 'geo', lat: value.latitude, lng: value.longitude };
  if (kind === 'DocumentReference') return { __t: 'ref', p: value.path };
  const out = {};
  for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = encode(v, k);
  // Verinin kendisinde `__t` alanı varsa işaretle karışmasın.
  return Object.prototype.hasOwnProperty.call(value, '__t') ? { __t: 'map', v: out } : out;
}

async function collect(db, collection, docs, counts) {
  const refs = await collection.listDocuments();
  for (let i = 0; i < refs.length; i += 100) {
    for (const snap of await db.getAll(...refs.slice(i, i + 100))) {
      if (snap.exists) {
        docs.push({ p: snap.ref.path, d: encode(snap.data()) });
        counts[collection.path] = (counts[collection.path] || 0) + 1;
      }
      // Kendisi olmayan belgenin de alt koleksiyonu olabilir.
      for (const sub of await snap.ref.listCollections()) await collect(db, sub, docs, counts);
    }
  }
}

async function main() {
  const appRequire = require('module').createRequire('/app/package.json');
  const { initializeApp, cert } = appRequire('firebase-admin/app');
  const { getFirestore } = appRequire('firebase-admin/firestore');
  const env = process.env;
  const db = getFirestore(initializeApp({ credential: cert({
    projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: (env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  }) }));
  const docs = [];
  const counts = {};
  for (const collection of await db.listCollections()) await collect(db, collection, docs, counts);
  if (!docs.length) throw new Error('hiç belge okunamadı');
  const body = JSON.stringify({ v: 1, at: new Date().toISOString(), counts, docs });
  const packed = require('zlib').gzipSync(body, { level: 9 });
  await new Promise((resolve, reject) => process.stdout.write(packed, (e) => (e ? reject(e) : resolve())));
  process.exit(0);
}

if (process.env.YEDEK_TEST) module.exports = { encode, SECRET };
else main().catch((e) => { console.error(`yedek: ${e.message}`); process.exit(1); });
