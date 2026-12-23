'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import LogoSVG from '@/components/LogoSVG';
import { ToastProvider } from '@/components/admin/Toast';
import { TRIAL_MARK } from '@/lib/hediyelik-deneme';
import { countNewOrderRequestsAction } from '@/lib/actions-siparis';
import { setNoTrack } from '@/lib/analytics-client';
import {
  adminGroupsFor, SOCIAL_LINKS, adminPageTitle, filterAdminLinks, inSocial as isSocialPath, isLinkActive,
  type AdminIconKey, type AdminLink,
} from '@/lib/admin-nav';
import {
  IconDashboard, IconGift, IconBox, IconPalette, IconLogout, IconClose, IconChart, IconWallet, IconCog, IconSparkles,
  IconCart, IconMessage, IconMegaphone, IconPen, IconGlobe, IconInstagram, IconFacebook, IconThreads,
  IconTelegram, IconPinterest, IconTikTok, IconSearch, IconExternal, IconMenu, IconVideo,
} from '@/components/admin/icons';
import './admin.css';
import './mobile.css';

const ICONS: Record<AdminIconKey, (p: { size?: number }) => JSX.Element> = {
  dashboard: IconDashboard, chart: IconChart, wallet: IconWallet, box: IconBox, palette: IconPalette, cog: IconCog,
  sparkles: IconSparkles, gift: IconGift, cart: IconCart, message: IconMessage, megaphone: IconMegaphone, pen: IconPen, globe: IconGlobe,
  instagram: IconInstagram, facebook: IconFacebook, threads: IconThreads, telegram: IconTelegram,
  pinterest: IconPinterest, tiktok: IconTikTok, video: IconVideo,
};

const SOCIAL_SUB_LINKS = SOCIAL_LINKS.filter((l) => l.href !== '/admin/sosyal-medya');

/** Telefonda alt çubukta duran sık kullanılan sayfalar. */
const TABS = [
  { href: '/admin', label: 'Özet', Icon: IconDashboard, exact: true },
  { href: '/admin/siparisler', label: 'Sipariş', Icon: IconCart },
  { href: '/admin/products', label: 'Ürünler', Icon: IconBox },
  { href: '/admin/makine', label: 'Üretim', Icon: IconCog },
];

// Firebase istemci SDK'sı yalnızca admin tarafında yüklensin diye AuthProvider burada.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AdminShell>{children}</AdminShell>
    </AuthProvider>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const [newOrderCount, setNewOrderCount] = useState(0);
  // Yalnız gizli bağlantıyı açan tarayıcıda menüde Hediyelik görünür (yetki vermez; sayfa sunucuda ayrıca denetler).
  const [trial, setTrial] = useState(false);
  useEffect(() => { setTrial(document.cookie.includes(`${TRIAL_MARK}=1`)); }, []);

  useEffect(() => {
    if (!loading && !isAdmin && pathname !== '/admin/login') router.replace('/admin/login');
  }, [loading, isAdmin, pathname, router]);

  useEffect(() => { setSidebarOpen(false); setNavQuery(''); }, [pathname]);

  // Admin girişi yapılmış cihaz kendi ziyaretlerini istatistiğe katmasın
  useEffect(() => { if (isAdmin) setNoTrack(true); }, [isAdmin]);

  // Yeni sipariş rozeti: dakikada bir; sekme başlığına da yansır
  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    const tick = () => {
      countNewOrderRequestsAction().then((n) => { if (alive) setNewOrderCount(n); }).catch(() => {});
    };
    tick();
    const t = window.setInterval(tick, 60000);
    return () => { alive = false; window.clearInterval(t); };
  }, [isAdmin, pathname]);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s/, '');
    document.title = newOrderCount > 0 ? `(${newOrderCount}) ${base}` : base;
  }, [newOrderCount, pathname]);

  const filteredLinks = useMemo(() => filterAdminLinks(navQuery, trial), [navQuery, trial]);
  const groups = useMemo(() => adminGroupsFor(trial), [trial]);
  const socialNav = useRef<HTMLElement>(null);

  // Dar ekranda sosyal medya şeridi etkin sayfayı gösterecek kadar kayar.
  useEffect(() => {
    const nav = socialNav.current;
    const on = nav?.querySelector<HTMLElement>('a.on');
    if (nav && on) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - 16;
  }, [pathname, loading]);

  if (loading) {
    return <div className="adm-fullscreen-center"><div className="spinner" /></div>;
  }
  if (!isAdmin && pathname !== '/admin/login') return null;
  if (pathname === '/admin/login') return <ToastProvider>{children}</ToastProvider>;

  const inSocial = isSocialPath(pathname);
  const isActive = (l: AdminLink) => (l.socialGroup ? inSocial : isLinkActive(pathname, l));
  const searching = navQuery.trim().length > 0;

  const renderLink = (l: AdminLink, showDesc = false) => {
    const active = isActive(l);
    const Icon = ICONS[l.icon];
    return (
      <Link
        key={l.href}
        href={l.href}
        className={`admin-sidebar-link ${active ? 'active' : ''}`}
        aria-current={active ? 'page' : undefined}
        title={l.desc ?? l.label}
      >
        <Icon size={17} />
        <span className="adm-nav-text">
          <span>{l.label}</span>
          {showDesc && l.desc && <span className="adm-nav-desc">{l.desc}</span>}
        </span>
        {l.href === '/admin/siparisler' && newOrderCount > 0 && (
          <span className="adm-badge" aria-label={`${newOrderCount} yeni sipariş`}>{newOrderCount}</span>
        )}
      </Link>
    );
  };

  const sidebarContent = (
    <>
      <div className="admin-sidebar-logo">
        <Link href="/admin" aria-label="Genel Bakış"><LogoSVG height={34} /></Link>
        <div className="adm-sidebar-sub">Yönetim Paneli</div>
      </div>

      <div className="adm-nav-search">
        <IconSearch size={15} />
        <input
          type="search"
          value={navQuery}
          onChange={(e) => setNavQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') setNavQuery(''); }}
          placeholder="Menüde ara"
          aria-label="Menüde ara"
          autoComplete="off"
        />
      </div>

      <nav className="adm-nav-scroll" aria-label="Yönetim menüsü">
        {searching ? (
          <div className="adm-nav-group">
            <div className="adm-nav-group-title">Sonuçlar ({filteredLinks.length})</div>
            {filteredLinks.length > 0 ? filteredLinks.map((l) => renderLink(l, true)) : <div className="adm-nav-empty">Eşleşen sayfa yok</div>}
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.id} className="adm-nav-group">
              <div className="adm-nav-group-title">{g.title}</div>
              {g.items.map((l) => (
                <div key={l.href}>
                  {renderLink(l)}
                  {l.socialGroup && inSocial && (
                    <div className="adm-nav-sub" role="group" aria-label="Sosyal medya platformları">
                      {SOCIAL_SUB_LINKS.map((s) => {
                        const Icon = ICONS[s.icon];
                        const on = isLinkActive(pathname, s);
                        return (
                          <Link key={s.href} href={s.href} className={`adm-nav-sublink ${on ? 'active' : ''}`} aria-current={on ? 'page' : undefined}>
                            <Icon size={14} /> {s.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
      </nav>

      <div className="adm-sidebar-footer">
        <Link href="/" target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm btn-full adm-btn-icon-label adm-mb-8">
          Siteyi Gör <IconExternal size={14} />
        </Link>
        <div className="adm-sidebar-email">{user?.email}</div>
        <button type="button" className="btn btn-secondary btn-sm btn-full adm-btn-icon-label" onClick={logout}>
          <IconLogout size={16} /> Çıkış Yap
        </button>
      </div>
    </>
  );

  return (
    <ToastProvider>
      <div className="admin-layout">
        <aside className="admin-sidebar">{sidebarContent}</aside>

        {sidebarOpen && <div className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

        <aside className={`admin-sidebar-mobile ${sidebarOpen ? 'open' : ''}`}>
          <button type="button" className="admin-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Menüyü kapat">
            <IconClose size={16} />
          </button>
          {sidebarContent}
        </aside>

        <div className="admin-content">
          <div className="admin-mobile-topbar">
            <button type="button" className="admin-hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Menüyü aç">
              <IconMenu size={22} />
              {newOrderCount > 0 && <span className="adm-badge adm-badge-dot" aria-hidden="true" />}
            </button>
            <div className="adm-mtop-title">{adminPageTitle(pathname)}</div>
            <Link href="/admin" className="adm-mtop-logo" aria-label="Genel Bakış"><LogoSVG height={28} /></Link>
          </div>

          {inSocial && (
            <nav ref={socialNav} className="adm-socialnav" aria-label="Sosyal medya">
              {SOCIAL_LINKS.map((l) => {
                const Icon = ICONS[l.icon];
                const on = isLinkActive(pathname, l);
                return (
                  <Link key={l.href} href={l.href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
                    <Icon size={15} /> <span>{l.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {children}
        </div>

        <nav className="adm-tabbar" aria-label="Hızlı erişim">
          {TABS.map(({ href, label, Icon, exact }) => {
            const on = isLinkActive(pathname, { href, exact });
            return (
              <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
                <Icon size={21} />
                <span>{label}</span>
                {href === '/admin/siparisler' && newOrderCount > 0 && <span className="adm-badge" aria-label={`${newOrderCount} yeni sipariş`}>{newOrderCount}</span>}
              </Link>
            );
          })}
          <button type="button" onClick={() => setSidebarOpen(true)} aria-expanded={sidebarOpen}>
            <IconMenu size={21} />
            <span>Menü</span>
          </button>
        </nav>
      </div>
    </ToastProvider>
  );
}
