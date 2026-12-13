// Admin girişi yapılmış cihaz hiçbir istatistikte sayılmaz. Girişte sunucu bu çerezi yazar; tarayıcı deposu
// silinse de (ör. Safari 7 gün kuralı) cihaz tanınır. Çıkış yapmak çerezi silmez. İstemci ve sunucu ortak.
export const HARIC_COOKIE = 'karta-haric';
/** Tarayıcıların izin verdiği en uzun ömür (400 gün); siteye her uğrayışta yenilenir. */
export const HARIC_MAX_AGE_S = 60 * 60 * 24 * 400;

export const haricCookie = {
  name: HARIC_COOKIE,
  value: '1',
  maxAge: HARIC_MAX_AGE_S,
  path: '/',
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
};

type CookieReader = { get: (name: string) => { value: string } | undefined };

/** İstek admin cihazından mı? (hariç çerezi ya da açık admin oturumu) */
export const isExcludedDevice = (cookies: CookieReader) => Boolean(cookies.get(HARIC_COOKIE)?.value || cookies.get('__session')?.value);
