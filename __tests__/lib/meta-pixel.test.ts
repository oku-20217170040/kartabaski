/** @jest-environment node */
import vm from 'vm';
import { metaPixelScript } from '@/lib/meta-pixel';

/** Kodu sahte bir tarayıcıda çalıştırır; yüklenen betik adreslerini ve fbq kuyruğunu döndürür. */
function run({ cookie = '', path = '/', notrack = null as string | null, storageThrows = false, search = '' } = {}) {
  const loaded: string[] = [];
  const script = { parentNode: { insertBefore: (t: { src: string }) => loaded.push(t.src) } };
  const window: { fbq?: { queue: IArguments[] } } = {};
  vm.runInNewContext(metaPixelScript('123'), {
    window,
    get fbq() { return window.fbq; },
    location: { pathname: path, search },
    document: { cookie, createElement: () => ({}), getElementsByTagName: () => [script] },
    localStorage: { getItem: () => { if (storageThrows) throw new Error('kapalı'); return notrack; } },
  });
  return { loaded, events: (window.fbq?.queue ?? []).map((a) => Array.from(a).join(' ')) };
}

describe('Meta Pixel kodu', () => {
  it('ziyaretçide yüklenir ve sayfa görüntülemeyi gönderir', () => {
    const r = run({ cookie: 'a=1' });
    expect(r.loaded).toEqual(['https://connect.facebook.net/en_US/fbevents.js']);
    expect(r.events).toEqual(['init 123', 'track PageView']);
  });

  it('sipariş takip sayfası gizli adres taşımaz, yüklenir', () => {
    expect(run({ path: '/siparis-takip' }).loaded).toHaveLength(1);
  });

  it('tarayıcı deposu kapalıysa ziyaretçi sayılır', () => {
    expect(run({ storageThrows: true }).loaded).toHaveLength(1);
  });

  it.each([
    ['hariç çerezi', { cookie: 'a=1; karta-haric=1' }],
    ['tarayıcı deposu işareti', { notrack: '1' }],
    ['yönetim sayfası', { path: '/admin/login' }],
    ['sipariş sayfası', { path: '/siparis/abc123' }],
    ['yorum sayfası', { path: '/yorum/abc123' }],
    ['müşteriye gönderilen video', { path: '/video/abc123' }],
    ['paylaşım bağlantısı', { path: '/tasarla/luks-kupa', search: '?paylasim=abc123' }],
  ])('yüklenmez: %s', (_ad, secenek) => {
    expect(run(secenek)).toEqual({ loaded: [], events: [] });
  });
});
