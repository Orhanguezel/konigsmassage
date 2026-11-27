'use client';

import React, { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import HeaderOffcanvas from './HeaderOffcanvas';
import { SiteLogo } from '@/layout/SiteLogo';

import { useListMenuItemsQuery, useGetSiteSettingByKeyQuery } from '@/integrations/rtk/hooks';
import type { PublicMenuItemDto } from '@/integrations/shared';

import { localizePath } from '@/integrations/shared';
import { useLocaleShort } from '@/i18n';
import { useAuthStore } from '@/features/auth/auth.store';
import { useTheme } from '@/components/system/ThemeProvider';
import { appointmentCopy } from '@/features/appointments/publicCopy';
import { IconUser } from '@/components/ui/icons';

type SimpleBrand = {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  socials?: Record<string, string>;
};

type Props = { brand?: SimpleBrand; locale?: string };

type MenuItemWithChildren = PublicMenuItemDto & {
  children?: MenuItemWithChildren[];
};

const isExternalHref = (href: string) =>
  /^https?:\/\//i.test(href) || /^mailto:/i.test(href) || /^tel:/i.test(href) || /^#/i.test(href);

const HeaderClient: React.FC<Props> = ({ brand, locale: localeProp }) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStore();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => { setMounted(true); }, []);

  const locale = useLocaleShort(localeProp);

  const { data: contactInfoSetting } = useGetSiteSettingByKeyQuery({ key: 'contact_info', locale });
  const { data: socialsSetting } = useGetSiteSettingByKeyQuery({ key: 'socials', locale });
  const { data: companyBrandSetting } = useGetSiteSettingByKeyQuery({ key: 'company_brand', locale });

  const brandFromSettings = useMemo(() => {
    const contact = (contactInfoSetting?.value ?? {}) as any;
    const socials = (socialsSetting?.value ?? {}) as Record<string, string>;
    const brandVal = (companyBrandSetting?.value ?? {}) as any;
    const name = (brandVal?.name as string) || (contact?.companyName as string) || 'Energetische Massage';
    const website = (brandVal?.website as string) || (contact?.website as string) || '';
    const phones = Array.isArray(contact?.phones) ? contact.phones : [];
    const phone = (phones[0] as string | undefined) || (contact?.whatsappNumber as string | undefined) || (brandVal?.phone as string | undefined) || '';
    const email = (contact?.email as string) || (brandVal?.email as string) || '';
    const mergedSocials: Record<string, string> = { ...(brandVal?.socials as Record<string, string> | undefined), ...(socials ?? {}) };
    const logo = (brandVal?.logo || (Array.isArray(brandVal?.images) ? brandVal.images[0] : null) || {}) as { url?: string; width?: number; height?: number };
    return { name, website, phone, email, socials: mergedSocials, logo };
  }, [contactInfoSetting?.value, socialsSetting?.value, companyBrandSetting?.value]);

  const resolvedBrand = useMemo(() => ({
    ...brandFromSettings,
    ...(brand ?? {}),
    socials: { ...(brandFromSettings.socials ?? {}), ...(brand?.socials ?? {}) },
  }), [brandFromSettings, brand]);

  const { data: menuData } = useListMenuItemsQuery({
    location: 'header', is_active: true, locale, nested: true,
  });

  const headerMenuItems: MenuItemWithChildren[] = useMemo(() => {
    const raw = menuData as any;
    const list: MenuItemWithChildren[] = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    const sortRecursive = (items: MenuItemWithChildren[]): MenuItemWithChildren[] =>
      items.slice().sort((a, b) => ((a as any)?.order_num ?? 0) - ((b as any)?.order_num ?? 0))
        .map((it) => ({ ...it, children: it.children ? sortRecursive(it.children as MenuItemWithChildren[]) : undefined }));
    return sortRecursive(list);
  }, [menuData]);

  // Scroll detection
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 60);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); };
  }, [pathname]);

  const homeHref = localizePath(locale, '/');
  const appointmentHref = localizePath(locale, '/appointment');
  const overHero = pathname === homeHref && !scrolled;
  const requestLabel = appointmentCopy(locale).request;
  const menuLabel = locale === 'de' ? 'Menü öffnen' : locale === 'tr' ? 'Menüyü aç' : 'Open menu';
  const themeLabel = theme === 'dark'
    ? locale === 'de' ? 'Helles Design' : locale === 'tr' ? 'Açık tema' : 'Light mode'
    : locale === 'de' ? 'Dunkles Design' : locale === 'tr' ? 'Koyu tema' : 'Dark mode';

  const primaryLinks = headerMenuItems.filter((item) => {
    const href = item.url || (item as { href?: string }).href || '';
    return isExternalHref(href) || localizePath(locale, href) !== appointmentHref;
  });

  const linkClass = `relative text-[0.82rem] font-normal tracking-[0.12em] uppercase ${overHero ? 'text-sand-50 hover:text-gold-300' : 'text-text-secondary hover:text-brand-primary'} transition-colors
    after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-px after:bg-brand-primary after:transition-all after:duration-400 hover:after:w-full`;

  return (
    <Fragment>
      {open && (
        <HeaderOffcanvas
          open={open}
          onClose={() => setOpen(false)}
          onReturnFocus={() => menuButton.current?.focus()}
          brand={resolvedBrand}
          locale={locale}
        />
      )}

      <header>
        <nav
          id="header-sticky"
          className={`fixed top-0 left-0 right-0 z-[1000] flex items-center justify-between transition-all duration-500
            ${scrolled ? 'py-3' : 'py-4'}
            ${overHero ? 'bg-deep/75' : 'bg-bg-primary/95'} backdrop-blur-md border-b border-border-light`}
          style={{ paddingLeft: '4%', paddingRight: '4%' }}
        >
          {/* Brand */}
          <Link href={homeHref} className="flex items-center gap-3 no-underline">
            <SiteLogo
              variant="light"
              alt={resolvedBrand.name}
              wrapperClassName="w-10! h-10! max-w-10!"
              className="w-10! h-10! max-w-10! rounded-full object-cover border border-brand-primary/60 transition-transform duration-300 hover:scale-[1.08]"
            />
            <span className={`font-serif text-[0.7rem] sm:text-[1.1rem] lg:text-[1.35rem] font-normal tracking-[0.1em] sm:tracking-[0.15em] uppercase ${overHero ? 'text-gold-300' : 'text-brand-primary'}`}>
              {resolvedBrand.name}
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <ul className="hidden lg:flex gap-10 list-none m-0 p-0 items-center">
            {primaryLinks.map((item) => {
              const rawUrl = (item.url || (item as any).href || '#') as string;
              const label = (item.title || rawUrl) as string;
              const external = isExternalHref(rawUrl);
              const href = external ? rawUrl : localizePath(locale, rawUrl);

              return (
                <li key={String(item.id ?? rawUrl)}>
                  {external ? (
                    <a href={href} target={/^https?:\/\//i.test(rawUrl) ? '_blank' : undefined}
                       rel={/^https?:\/\//i.test(rawUrl) ? 'noopener noreferrer' : undefined}
                       className={linkClass}>
                      {label}
                    </a>
                  ) : (
                    <Link href={href} className={linkClass}>
                      {label}
                    </Link>
                  )}
                </li>
              );
            })}

            {/* CTA Button */}
            <li>
              <Link
                href={appointmentHref}
                className={`py-2.5 px-5 border text-[0.75rem] tracking-[0.12em] uppercase transition-colors no-underline ${overHero ? 'border-gold-300 text-gold-300 hover:bg-gold-300 hover:text-deep' : 'border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-bg-primary'}`}
              >
                {requestLabel}
              </Link>
            </li>

            {/* Theme Toggle */}
            {mounted && (
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`w-9 h-9 flex items-center justify-center rounded-full border border-border-medium transition-colors ${overHero ? 'text-sand-50 hover:text-gold-300' : 'text-text-secondary hover:text-brand-primary'}`}
                  aria-label={themeLabel}
                >
                  {theme === 'dark' ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                  )}
                </button>
              </li>
            )}
          </ul>

          {/* Right: Profile + Hamburger */}
          <div className="flex items-center gap-4">
            {mounted && isAuthenticated && (
              <Link
                href={localizePath(locale, '/profile')}
                aria-label="Profile"
                className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-brand-light transition-colors"
              >
                <IconUser className="w-5 h-5 text-text-secondary" />
              </Link>
            )}

            <button
              ref={menuButton}
              type="button"
              className={`flex h-11 w-11 flex-col items-center justify-center gap-[5px] bg-transparent ${overHero ? 'text-gold-300' : 'text-brand-primary'}`}
              aria-label={menuLabel}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <span className="h-px w-6 bg-current" />
              <span className="h-px w-6 bg-current" />
              <span className="h-px w-6 bg-current" />
            </button>
          </div>
        </nav>
      </header>
    </Fragment>
  );
};

export default HeaderClient;
