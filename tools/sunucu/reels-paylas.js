/**
 * Hazır bir videoyu kendi kapak görseliyle Instagram'da Reels olarak paylaşır. Konteynerin içinde çalışır;
 * anahtarları oradan okur, hiçbirini yazdırmaz. İki adımlıdır, ilk adım hiçbir şey yayınlamaz:
 *   node reels-paylas.js hazirla <ad> <video.mp4> <kapak.jpg> <aciklama.txt>   → yükler, Instagram'a işletir, taslak kimliği yazar
 *   node reels-paylas.js yayinla <taslak kimliği> <aciklama.txt>               → yayınlar (aynı açıklama zaten yayındaysa durur)
 *   node reels-paylas.js son                                                  → son gönderileri listeler (yalnız okur)
 */
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { cert, getApps, initializeApp } = createRequire('/app/')('firebase-admin/app');
const { getFirestore } = createRequire('/app/')('firebase-admin/firestore');

const API = 'https://graph.facebook.com/v26.0';
const E = process.env;
const [adim, ...a] = process.argv.slice(2);
const oku = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').trim();

async function hesap() {
  if (!getApps().length) initializeApp({ credential: cert({ projectId: E.FIREBASE_ADMIN_PROJECT_ID, clientEmail: E.FIREBASE_ADMIN_CLIENT_EMAIL, privateKey: E.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n') }) });
  const d = (await getFirestore().collection('instagram_settings').doc('main').get()).data() ?? {};
  const jeton = d.token || E.INSTAGRAM_ACCESS_TOKEN;
  const uid = d.userId || E.INSTAGRAM_USER_ID;
  if (!jeton || !uid) throw new Error('Instagram bağlı değil');
  const istek = async (yol, govde) => {
    const r = await fetch(`${API}/${yol}`, { method: govde ? 'POST' : 'GET', headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' }, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(60_000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Instagram ${r.status}: ${j.error?.error_user_msg ?? j.error?.message ?? 'hata'}`);
    return j;
  };
  return { uid, istek, son: async () => (await istek(`${uid}/media?fields=id,caption,media_type,permalink,timestamp&limit=8`)).data };
}

async function yukle(dosya, tur, ad) {
  const p = { overwrite: 'true', public_id: `karta-baski/dizi/${ad}`, timestamp: String(Math.floor(Date.now() / 1000)) };
  const imza = createHash('sha1').update(Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join('&') + E.CLOUDINARY_API_SECRET).digest('hex');
  const f = new FormData();
  for (const [k, v] of Object.entries({ ...p, api_key: E.CLOUDINARY_API_KEY, signature: imza })) f.append(k, v);
  f.append('file', new Blob([readFileSync(dosya)]), ad);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${E.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/${tur}/upload`, { method: 'POST', body: f, signal: AbortSignal.timeout(180_000) });
  const j = await r.json();
  if (!r.ok) throw new Error(`Cloudinary: ${j.error?.message ?? r.status}`);
  return j.secure_url;
}

(async () => {
  const h = await hesap();
  if (adim === 'son') {
    for (const m of await h.son()) console.log(m.timestamp, m.media_type, m.permalink, (m.caption ?? '').slice(0, 50).replace(/\n/g, ' '));
  } else if (adim === 'hazirla') {
    const [ad, video, kapak, metin] = a;
    const [video_url, cover_url] = await Promise.all([yukle(video, 'video', ad), yukle(kapak, 'image', `${ad}-kapak`)]);
    console.log(video_url, cover_url);
    const { id } = await h.istek(`${h.uid}/media`, { media_type: 'REELS', video_url, cover_url, caption: oku(metin), share_to_feed: 'true' });
    for (let i = 0; i < 60; i++) {
      const { status_code, status } = await h.istek(`${id}?fields=status_code,status`);
      if (status_code === 'FINISHED') return console.log('HAZIR', id);
      if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`Instagram videoyu işleyemedi: ${status}`);
      await new Promise((r) => setTimeout(r, 5000));
    }
    throw new Error(`Zamanında işlenmedi: ${id}`);
  } else if (adim === 'yayinla') {
    const metin = oku(a[1]);
    const ayni = (await h.son()).find((m) => (m.caption ?? '').trim() === metin);
    if (ayni) throw new Error(`Bu açıklama zaten yayında: ${ayni.permalink}`);
    // Yanıt belirsiz kalırsa yeniden deneme: önce "son" ile bak.
    const { id } = await h.istek(`${h.uid}/media_publish`, { creation_id: a[0] });
    console.log('YAYINDA', id, (await h.istek(`${id}?fields=permalink`)).permalink);
  } else throw new Error('Adım: hazirla | yayinla | son');
})().catch((e) => { console.error('HATA', e.message); process.exit(1); });
