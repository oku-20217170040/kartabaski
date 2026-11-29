// Yedekten geri yükleme. Yedek dosyası standart girdiden okunur. `--uygula` yazılmadıkça HİÇBİR ŞEY yazmaz.
//   ... node -e "$(cat tools/sunucu/geri-yukle.js)" -- --dogrula          dosyayı denetler, özet verir
//   ... node -e "$(cat tools/sunucu/geri-yukle.js)" -- products           canlıyla farkı gösterir
//   ... node -e "$(cat tools/sunucu/geri-yukle.js)" -- products/ID --uygula
// Kapsayıcıda: sudo docker exec -i kartabaski node -e "..." -- <seçenek> < db.json.gz
// Yalnız yedekte olan belgeler yazılır; yedekten sonra eklenenler silinmez.
'use strict';

function parseBackup(buffer) {
  const data = JSON.parse(require('zlib').gunzipSync(buffer).toString('utf8'));
  if (data.v !== 1 || !Array.isArray(data.docs) || !data.docs.length) throw new Error('yedek dosyası tanınmadı');
  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);
  if (total !== data.docs.length) throw new Error(`belge sayısı tutmuyor (${data.docs.length}/${total})`);
  return data;
}

/** `prefix` koleksiyon ya da belge yolu; yalnız kendisi ve altındakiler. */
const matches = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * Yedekteki değeri Firestore değerine çevirir. Gizli alanlarda canlıdaki değer korunur;
 * canlıda yoksa alan yazılmaz (undefined).
 */
function decode(value, types, live) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v, i) => decode(v, types, Array.isArray(live) ? live[i] : undefined));
  switch (value.__t) {
    case 'gizli': return live;
    case 'n': return Number(value.v);
    case 'ts': return new types.Timestamp(value.s, value.n);
    case 'geo': return new types.GeoPoint(value.lat, value.lng);
    case 'ref': return types.ref(value.p);
    case 'bytes': return Buffer.from(value.b64, 'base64');
    default: break;
  }
  const source = value.__t === 'map' ? value.v : value;
  const out = {};
  for (const [k, v] of Object.entries(source)) {
    const next = decode(v, types, live && typeof live === 'object' ? live[k] : undefined);
    if (next !== undefined) out[k] = next;
  }
  return out;
}

/** Anahtar sırasından bağımsız karşılaştırma; gizli alanlar sayılmaz. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().filter((k) => !(value[k] && value[k].__t === 'gizli')).map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function main() {
  const args = process.argv.slice(1).filter((a) => a !== '--');
  const apply = args.includes('--uygula');
  const prefix = args.find((a) => !a.startsWith('--'));
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const data = parseBackup(Buffer.concat(chunks));

  if (args.includes('--dogrula')) {
    console.log(`${data.docs.length} belge, ${Object.keys(data.counts).length} koleksiyon, ${data.at}`);
    return;
  }
  if (!prefix) throw new Error('koleksiyon ya da belge yolu yazın (ör. products ya da posts/ID)');
  const chosen = data.docs.filter((d) => matches(d.p, prefix));
  if (!chosen.length) throw new Error(`yedekte yok: ${prefix}`);

  const appRequire = require('module').createRequire('/app/package.json');
  const { initializeApp, cert } = appRequire('firebase-admin/app');
  const firestore = appRequire('firebase-admin/firestore');
  const env = process.env;
  const db = firestore.getFirestore(initializeApp({ credential: cert({
    projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: (env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  }) }));
  const types = { Timestamp: firestore.Timestamp, GeoPoint: firestore.GeoPoint, ref: (p) => db.doc(p) };
  // Karşılaştırma için canlı veri de yedekle aynı biçime çevrilir.
  const encode = (v) => JSON.parse(JSON.stringify(v, function replace(key) {
    const raw = this[key];
    const kind = raw && raw.constructor && raw.constructor.name;
    if (kind === 'Timestamp') return { __t: 'ts', s: raw.seconds, n: raw.nanoseconds };
    if (kind === 'GeoPoint') return { __t: 'geo', lat: raw.latitude, lng: raw.longitude };
    if (kind === 'DocumentReference') return { __t: 'ref', p: raw.path };
    if (raw instanceof Uint8Array) return { __t: 'bytes', b64: Buffer.from(raw).toString('base64') };
    if (/^(token|accessToken|refreshToken|clientSecret|secret|password)$/i.test(key) && typeof raw === 'string' && raw) return { __t: 'gizli' };
    return raw;
  }));

  const result = { eksik: 0, farkli: 0, ayni: 0, yazilan: 0 };
  for (const item of chosen) {
    const ref = db.doc(item.p);
    const snap = await ref.get();
    const state = !snap.exists ? 'eksik' : stable(encode(snap.data())) === stable(item.d) ? 'ayni' : 'farkli';
    result[state] += 1;
    if (state === 'ayni') continue;
    console.log(`${state}: ${item.p}`);
    if (apply) {
      await ref.set(decode(item.d, types, snap.data()));
      result.yazilan += 1;
    }
  }
  console.log(JSON.stringify(result), apply ? '' : '(deneme: hiçbir şey yazılmadı)');
}

if (process.env.YEDEK_TEST) module.exports = { parseBackup, decode, stable, matches };
else main().then(() => process.exit(0)).catch((e) => { console.error(`geri-yukle: ${e.message}`); process.exit(1); });
