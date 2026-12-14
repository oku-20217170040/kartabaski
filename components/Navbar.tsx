'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { WHATSAPP_BASE, DEFAULT_WA_TEXT, PHONE, PHONE_DISPLAY } from '@/lib/constants';
import CartLink from '@/components/cart/CartLink';
import { useHediyelikAcik } from '@/components/hediyelik/HediyelikDurumu';
import AceleSeridi from '@/components/AceleSeridi';
import { WhatsAppIcon, MenuIcon, CloseIcon, PhoneIcon, ArrowRightIcon } from '@/components/icons';

const NAV_LINKS = [
  { href: '/', label: 'Ürünler' },
  { href: '/kategoriler', label: 'Kategoriler' },
  { href: '/sablonlar', label: 'Şablonlar' },
  { href: '/kurumsal', label: 'Kurumsal' },
  { href: '/nasil-siparis-verilir', label: 'Nasıl Çalışır' },
  { href: '/siparis-takip', label: 'Sipariş Takibi' },
  { href: '/blog', label: 'Blog' },
];

const WA_HREF = `${WHATSAPP_BASE}?text=${encodeURIComponent(DEFAULT_WA_TEXT)}`;

function isActive(path: string, href: string) {
  if (href === '/') return path === '/' || path.startsWith('/urun/');
  return path === href || path.startsWith(`${href}/`);
}

export default function Navbar() {
  const path = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const gifts = useHediyelikAcik();
  const links = gifts ? [NAV_LINKS[0], { href: '/hediyelik', label: 'Hediyelik' }, ...NAV_LINKS.slice(1)] : NAV_LINKS;

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const toggle = toggleRef.current;
    const drawer = drawerRef.current;
    drawer?.querySelector<HTMLElement>('a, button')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab' || !drawer) return;
      const items = drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      toggle?.focus();
    };
  }, [open]);

  return (
    <>
      <AceleSeridi />
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="brand" aria-label="KAR-TA BASKI ana sayfa">
            <Image src="/logo.png" alt="" width={40} height={40} priority />
            <span className="brand-name">Kar-Ta Baskı</span>
          </Link>

          <nav className="main-nav" aria-label="Ana menü">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link href="/kurumsal" className="btn btn-outline btn-sm hide-md">Teklif isteyin</Link>
            <CartLink />
            <a
              href={WA_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              aria-label="WhatsApp üzerinden yazın"
            >
              <WhatsAppIcon />
              <span className="wa-label">WhatsApp</span>
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="icon-btn menu-toggle"
              aria-label="Menüyü aç"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen(true)}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <>
          <div className="drawer-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            ref={drawerRef}
            id="mobile-menu"
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menü"
          >
            <div className="drawer-head">
              <span className="brand-name">Kar-Ta Baskı</span>
              <button type="button" className="icon-btn" aria-label="Menüyü kapat" onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <nav className="drawer-nav" aria-label="Mobil menü">
              {links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? 'page' : undefined}>
                  {l.label}
                  <ArrowRightIcon size={18} />
                </Link>
              ))}
              <Link href="/hakkimizda" aria-current={isActive(path, '/hakkimizda') ? 'page' : undefined}>
                Hakkımızda
                <ArrowRightIcon size={18} />
              </Link>
            </nav>
            <div className="drawer-foot">
              <a href={WA_HREF} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-block">
                <WhatsAppIcon /> WhatsApp&apos;tan yazın
              </a>
              <a className="contact-line" href={`tel:+${PHONE}`}><PhoneIcon size={18} /> {PHONE_DISPLAY}</a>
            </div>
          </div>
        </>
      )}
    </>
  );
}
