// Bağlantıyla müzik ekleme: hangi adresten ses alınabileceğinin kuralları (saf, testli).
// Sunucu yalnız bu listedeki sitelere gider; yönlendirme olursa her durak yeniden denetlenir.

/** Tam ad ya da `.alan` (alt alan adları). */
const HOSTS = [
  'assets.mixkit.co', 'cdn.pixabay.com', 'upload.wikimedia.org', 'commons.wikimedia.org', 'archive.org', '.archive.org',
  'drive.google.com', 'drive.usercontent.google.com', 'www.dropbox.com', 'dl.dropboxusercontent.com', '.dl.dropboxusercontent.com',
];
/** Telifli yayın ve indirme siteleri: ses alınmaz, nedeni söylenir. */
const CLOSED = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|ssyoutube\.com|savefrom\.net|y2mate\.[a-z]+|spotify\.com|deezer\.com|soundcloud\.com|tiktok\.com|instagram\.com|facebook\.com|music\.apple\.com)$/;

export const allowedHost = (url: URL): boolean => url.protocol === 'https:' && !url.port && !url.username && HOSTS.some((h) => (h.startsWith('.') ? url.hostname.endsWith(h) : url.hostname === h));

/** Paylaşım sayfasının adresini dosyanın kendi adresine çevirir. */
function direct(url: URL): URL {
  const drive = url.hostname === 'drive.google.com' ? url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get('id') : null;
  if (drive) return new URL(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(drive)}`);
  if (url.hostname === 'www.dropbox.com') { const u = new URL(url); u.searchParams.set('dl', '1'); return u; }
  const file = url.hostname === 'commons.wikimedia.org' ? url.pathname.match(/^\/wiki\/File:(.+)$/)?.[1] : null;
  return file ? new URL(`https://commons.wikimedia.org/wiki/Special:FilePath/${file}`) : url;
}

export type SoundLink = { ok: true; url: string; name: string } | { ok: false; error: string };

const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export function soundLink(text: string): SoundLink {
  const found = text.trim().match(/https?:\/\/\S+/)?.[0] ?? (/^[\w-]+(\.[\w-]+)+\//.test(text.trim()) ? `https://${text.trim()}` : '');
  let url: URL;
  try { url = new URL(found.replace(/^http:/, 'https:')); } catch { return { ok: false, error: 'Bu bir bağlantı değil. https:// ile başlayan adresi yapıştırın.' }; }
  if (CLOSED.test(url.hostname)) return { ok: false, error: 'Bu siteden müzik alınmaz: telifli parça, videonuzun sesini kapattırabilir. Şarkıyı videoyu paylaşırken Instagram ya da TikTok’un kendi müzik listesinden ekleyin.' };
  if (!allowedHost(url)) {
    return { ok: false, error: /(^|\.)(mixkit\.co|pixabay\.com)$/.test(url.hostname)
      ? 'Bu, sayfanın adresi. Parçayı indirin, sonra “Ses ya da müzik ekle” ile seçin.'
      : 'Bu siteden doğrudan alınamıyor. Dosyayı indirin, sonra “Ses ya da müzik ekle” ile seçin.' };
  }
  const name = decode(url.pathname.split('/').filter(Boolean).pop() ?? '').replace(/^File:/, '').replace(/\.\w{2,4}$/, '').replace(/[_+-]+/g, ' ').trim();
  return { ok: true, url: direct(url).toString(), name: /^(view|edit|uc|)$/.test(name) || /^\d+$/.test(name) ? 'İnternetten müzik' : name.slice(0, 60) };
}

/** Ses ya da görüntü dosyası mı? Web sayfası dönerse alınmaz. */
export const isSoundType = (type: string | null) => /^(audio|video)\/|^application\/(ogg|octet-stream|binary)\b/.test((type ?? '').toLowerCase());
