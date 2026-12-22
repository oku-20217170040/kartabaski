import { HARIC_COOKIE } from './admin-device';

/**
 * Meta Pixel'in sayfaya gömülen kodu. Admin cihazında (hariç çerezi ya da tarayıcı deposu), yönetim
 * sayfalarında ve adresi gizli olan sipariş / yorum / video sayfaları ile tasarım paylaşım bağlantılarında hiç yüklenmez: fbevents.js indirilmez,
 * Meta'ya istek gitmez. Bu sayfalara uygulama içinden `router.push` ile gidilmez (Pixel adres değişimini
 * kendisi izler); tam sayfa yüklemesiyle gidilir.
 */
export const metaPixelScript = (id: string) => `
  if(!(/(?:^|; )${HARIC_COOKIE}=1/.test(document.cookie)||/^\\/(admin|siparis|yorum|video)(\\/|$)/.test(location.pathname)||/[?&]paylasim=/.test(location.search)||(function(){try{return localStorage.getItem('karta-notrack')==='1'}catch(e){return false}})())){
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '${id}');
    fbq('track', 'PageView');
  }
`;
