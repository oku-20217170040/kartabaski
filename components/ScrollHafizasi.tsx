'use client';

// Geri dönünce sayfa, ayrıldığınız yerden açılır. Listeler sonradan yüklenebildiği için sayfa uzayana kadar beklenir.
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { donusIsaretle, geriDonuluyor } from '@/lib/geri';

const ANAHTAR = 'karta:kaydirma';
const yer = () => window.location.pathname + window.location.search;
const tablo = (): Record<string, number> => { try { return JSON.parse(sessionStorage.getItem(ANAHTAR) ?? '{}') as Record<string, number>; } catch { return {}; } };

let simdiki = '';
let onceki = '';
/** Geri yüklenmeyi bekleyen konum; beklerken kaydırma kaydedilmez. */
let hedef: { yol: string; y: number } | null = null;
let zaman: ReturnType<typeof setTimeout> | undefined;

function birak() { hedef = null; clearTimeout(zaman); }

function dene(kalan: number) {
  if (!hedef || yer() !== hedef.yol) { if (kalan <= 0) { birak(); return; } }
  else if (document.documentElement.scrollHeight - window.innerHeight >= hedef.y - 2 || kalan <= 0) {
    window.scrollTo({ top: hedef.y, behavior: 'instant' as ScrollBehavior });
    birak();
    return;
  }
  zaman = setTimeout(() => dene(kalan - 1), 100);
}

function bekle(yol: string) {
  birak();
  // Kayıt yoksa en üst: yoksa önceki sayfanın konumunda kalınır.
  const y = tablo()[yol] ?? 0;
  hedef = { yol, y };
  zaman = setTimeout(() => dene(60), 60);
}

export default function ScrollHafizasi() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (yer() !== simdiki) { onceki = simdiki; simdiki = yer(); }
  }, [pathname]);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    simdiki = yer();
    const giris = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (giris && giris.type !== 'navigate' && tablo()[yer()]) bekle(yer());

    let kare = 0;
    const kaydet = () => {
      if (kare) return;
      kare = requestAnimationFrame(() => {
        kare = 0;
        if (hedef) return;
        const t = tablo();
        t[yer()] = Math.round(window.scrollY);
        try { sessionStorage.setItem(ANAHTAR, JSON.stringify(t)); } catch { /* depolama kapalı */ }
      });
    };
    const geri = () => {
      donusIsaretle(true);
      // Aynı adreste geri (açık pencerenin kapanması): konum zaten yerinde.
      if (yer() === simdiki) return;
      // Geri gelince "önceki" sayfa geçmişte ileride kalır: bağlantılar ona dönmesin.
      onceki = '';
      simdiki = yer();
      bekle(yer());
    };
    // "← Liste" ve sayfa yolu bağlantıları: geldiğiniz sayfaya dönüyorsanız o da geri dönüştür.
    const tik = (e: MouseEvent) => {
      // Süzgeç adresi yol değişmeden değişebilir; son hâli tutulur.
      if (yer().split('?')[0] === simdiki.split('?')[0]) simdiki = yer();
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      const donuyor = Boolean(a && a.matches('.adm-back-link, .breadcrumb a, [data-geri]') && onceki && new URL(a.href).pathname === onceki.split('?')[0]);
      if (geriDonuluyor() || donuyor) donusIsaretle(donuyor);
      if (!donuyor) return;
      // Geldiğiniz adresin süzgeci de korunur.
      if (onceki.includes('?')) { e.preventDefault(); router.push(onceki, { scroll: false }); }
      bekle(onceki);
    };
    // Ziyaretçi kendisi kaydırmaya başladıysa karışmayız.
    const el = () => { if (hedef && yer() === hedef.yol) birak(); };
    window.addEventListener('scroll', kaydet, { passive: true });
    window.addEventListener('popstate', geri);
    document.addEventListener('click', tik, true);
    for (const olay of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(olay, el, { passive: true });
    return () => {
      window.removeEventListener('scroll', kaydet);
      window.removeEventListener('popstate', geri);
      document.removeEventListener('click', tik, true);
      for (const olay of ['wheel', 'touchstart', 'keydown'] as const) window.removeEventListener(olay, el);
    };
  }, [router]);

  return null;
}
