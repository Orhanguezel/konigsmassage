'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { useTheme } from '@/components/system/ThemeProvider';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

import { SiteLogo } from '@/layout/SiteLogo';
import { useLocaleShort, switchLocale, useActiveLocales } from '@/i18n';
import { normLocaleTag, localizePath, getLanguageLabel, type SupportedLocale } from '@/integrations/shared';
import SocialLinks from '@/components/common/public/SocialLinks';
import { IconGlobe, IconLogIn, IconMail, IconPhone, IconUserPlus } from '@/components/ui/icons';
import { useListMenuItemsQuery, useGetSiteSettingByKeyQuery } from '@/integrations/rtk/hooks';
import type { PublicMenuItemDto } from '@/integrations/shared';
import { useUiSection } from '@/i18n';
import { useAuthStore } from '@/features/auth/auth.store';

export type SimpleBrand = {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  socials?: Record<string, string>;
};

export type HeaderOffcanvasProps = {
  open: boolean;
  onClose: () => void;
  onReturnFocus: () => void;
  brand?: SimpleBrand;
  locale?: string;
};

type MenuItemWithChildren = PublicMenuItemDto & {
  children?: MenuItemWithChildren[];
};

const HeaderOffcanvas: React.FC<HeaderOffcanvasProps> = ({ open, onClose, onReturnFocus, brand, locale: localeProp }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const asPath = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

  const resolvedLocale = useLocaleShort(localeProp);
  const { locales: activeLocales, isLoading: localesLoading } = useActiveLocales();
  const { ui } = useUiSection('ui_header', resolvedLocale);
  const { theme, toggleTheme } = useTheme();
  const labels = resolvedLocale === 'de'
    ? { menu: 'Navigation', close: 'Schließen', contact: 'Kontakt', gift: 'Gutscheine', light: 'Helles Design', dark: 'Dunkles Design', language: 'Sprache', login: 'Anmelden', register: 'Registrieren', profile: 'Profil', logout: 'Abmelden', request: 'Termin anfragen' }
    : resolvedLocale === 'tr'
      ? { menu: 'Gezinme', close: 'Kapat', contact: 'İletişim', gift: 'Hediye çekleri', light: 'Açık tema', dark: 'Koyu tema', language: 'Dil', login: 'Giriş yap', register: 'Kayıt ol', profile: 'Profil', logout: 'Çıkış yap', request: 'Randevu talep et' }
      : { menu: 'Navigation', close: 'Close', contact: 'Contact', gift: 'Gift vouchers', light: 'Light mode', dark: 'Dark mode', language: 'Language', login: 'Sign in', register: 'Register', profile: 'Profile', logout: 'Sign out', request: 'Request an appointment' };

  const { data: contactInfoSetting } = useGetSiteSettingByKeyQuery({ key: 'contact_info', locale: resolvedLocale });
  const { data: socialsSetting } = useGetSiteSettingByKeyQuery({ key: 'socials', locale: resolvedLocale });
  const { data: companyBrandSetting } = useGetSiteSettingByKeyQuery({ key: 'company_brand', locale: resolvedLocale });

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
    return { name, website, phone, email, socials: mergedSocials };
  }, [contactInfoSetting?.value, socialsSetting?.value, companyBrandSetting?.value]);

  const effectiveBrand = useMemo(() => ({
    ...brandFromSettings, ...(brand ?? {}),
    socials: { ...(brandFromSettings.socials ?? {}), ...(brand?.socials ?? {}) },
  }), [brandFromSettings, brand]);

  const webHost = useMemo(() => (effectiveBrand.website || '').replace(/^https?:\/\//, ''), [effectiveBrand.website]);
  const safePhone = (effectiveBrand.phone || '').replace(/\s+/g, '');

  const onLangChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = normLocaleTag(e.target.value);
    if (!next) return;
    await switchLocale(router, asPath, next as SupportedLocale, activeLocales);
    onClose();
  };

  const { data: menuData, isLoading: isMenuLoading } = useListMenuItemsQuery({
    location: 'header', is_active: true, locale: resolvedLocale, nested: true,
  });

  const headerMenuItems: MenuItemWithChildren[] = useMemo(() => {
    const raw = menuData as any;
    const list: MenuItemWithChildren[] = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    const sortRecursive = (items: MenuItemWithChildren[]): MenuItemWithChildren[] =>
      items.slice().sort((a, b) => ((a as any)?.order_num ?? 0) - ((b as any)?.order_num ?? 0))
        .map((it) => ({ ...it, children: it.children ? sortRecursive(it.children as MenuItemWithChildren[]) : undefined }));
    return sortRecursive(list);
  }, [menuData]);

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});
  const toggleSubmenu = (id: string) => setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderMenuItem = (item: MenuItemWithChildren, depth = 0) => {
    const rawUrl = item.url || (item as any).href || '#';
    const href = localizePath(resolvedLocale, rawUrl);
    const label = href === localizePath(resolvedLocale, '/appointment') ? labels.request : item.title;
    const hasChildren = !!item.children && item.children.length > 0;
    const id = String(item.id ?? rawUrl ?? `menu-${depth}-${href}`);
    const isOpen = !!openSubmenus[id];

    if (!hasChildren) {
      return (
        <li key={id} className="border-b border-border-light last:border-0">
          <Link href={href} onClick={onClose}
            className="block py-3.5 text-text-primary hover:text-brand-primary font-normal text-[0.95rem] transition-colors">
            {label || rawUrl}
          </Link>
        </li>
      );
    }

    return (
      <li key={id} className="border-b border-border-light last:border-0">
        <button type="button" onClick={() => toggleSubmenu(id)} aria-expanded={isOpen}
          className={`flex items-center justify-between w-full py-3.5 text-left font-normal text-[0.95rem] transition-colors ${isOpen ? 'text-brand-primary' : 'text-text-primary hover:text-brand-primary'}`}>
          <span>{label || rawUrl}</span>
          <svg className={`w-3 h-3 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {isOpen && (
          <ul className="pl-4 border-l border-border-light mb-2">
            {item.children!.map((child) => renderMenuItem(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const loginHref = localizePath(resolvedLocale, '/login');
  const registerHref = localizePath(resolvedLocale, '/register');
  const profileHref = localizePath(resolvedLocale, '/profile');
  const logoutHref = localizePath(resolvedLocale, '/logout');
  const { isAuthenticated } = useAuthStore();

  return (
    <Dialog.Root open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[10000] bg-black/70" />
        <Dialog.Content
          className="fixed right-0 top-0 z-[10001] h-dvh w-full max-w-md overflow-y-auto border-l border-border-light bg-bg-primary shadow-medium"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onReturnFocus();
          }}
        >
          <Dialog.Title className="sr-only">{labels.menu}</Dialog.Title>
        <div className="min-h-full p-5 sm:p-8">
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex justify-between items-center mb-5">
              <SiteLogo variant="light" alt={effectiveBrand.name}
                wrapperClassName="w-16! h-16! max-w-16!" className="w-16! h-16! max-w-16! rounded-full object-cover border border-brand-primary/60" />
              <Dialog.Close aria-label={labels.close}
                className="w-10 h-10 flex items-center justify-center rounded-full border border-border-light text-text-muted hover:text-brand-primary hover:border-brand-primary transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Dialog.Close>
            </div>

            {/* Language */}
            <div className="flex flex-col gap-2 mb-8">
              <label htmlFor="lang-offcanvas" className="flex items-center gap-2 text-[0.72rem] tracking-[0.15em] uppercase text-brand-primary font-normal">
                <IconGlobe size={14} />
                <span>{ui('ui_header_language', labels.language)}</span>
              </label>
              <div className="relative">
                <select id="lang-offcanvas" value={resolvedLocale} onChange={onLangChange} disabled={localesLoading}
                  className="w-full p-3 border border-border-light bg-bg-card text-text-primary text-sm focus:outline-none focus:border-brand-primary appearance-none cursor-pointer transition-colors">
                  {activeLocales.map((loc) => (
                    <option key={loc} value={loc}>{getLanguageLabel(loc, String(loc).toUpperCase())}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Menu */}
            <nav className="mb-8 flex-1">
              <ul className="flex flex-col">
                {headerMenuItems.map((it) => renderMenuItem(it, 0))}
                {([['/gutschein', labels.gift], ['/contact', labels.contact]] as const).map(([path, label]) => {
                  const href = localizePath(resolvedLocale, path);
                  if (headerMenuItems.some((item) => localizePath(resolvedLocale, item.url || '') === href)) return null;
                  return (
                    <li key={path} className="border-b border-border-light">
                      <Link href={href} onClick={onClose} className="block py-3.5 text-text-primary hover:text-brand-primary">
                        {label}
                      </Link>
                    </li>
                  );
                })}
                {isMenuLoading && (
                  <li><span className="text-text-muted text-sm py-2 block">{ui('menu_loading', '...')}</span></li>
                )}
              </ul>
            </nav>

            {/* Auth */}
            <div className="grid grid-cols-2 gap-3 mb-8">
              {isAuthenticated ? (
                <>
                  <Link href={profileHref} onClick={onClose}
                    className="flex items-center justify-center gap-2 px-4 py-3 border border-border-light text-sm font-normal text-text-primary hover:text-brand-primary hover:border-brand-primary transition-all">
                    <IconUserPlus size={16} />
                    <span>{ui('ui_header_profile', labels.profile)}</span>
                  </Link>
                  <Link href={logoutHref} onClick={onClose}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-brand-primary text-bg-primary text-sm font-medium hover:bg-brand-hover transition-all">
                    <IconLogIn size={16} />
                    <span>{ui('ui_header_logout', labels.logout)}</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link href={loginHref} onClick={onClose}
                    className="flex items-center justify-center gap-2 px-4 py-3 border border-border-light text-sm font-normal text-text-primary hover:text-brand-primary hover:border-brand-primary transition-all">
                    <IconLogIn size={16} />
                    <span>{ui('ui_header_login', labels.login)}</span>
                  </Link>
                  <Link href={registerHref} onClick={onClose}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-brand-primary text-bg-primary text-sm font-medium hover:bg-brand-hover transition-all">
                    <IconUserPlus size={16} />
                    <span>{ui('ui_header_register', labels.register)}</span>
                  </Link>
                </>
              )}
            </div>

            <button type="button" onClick={toggleTheme} className="mb-6 self-start rounded-md border border-border-medium px-4 py-2 text-sm text-text-primary hover:bg-brand-light">
              {theme === 'dark' ? labels.light : labels.dark}
            </button>

            {/* Contact */}
            <div className="mt-auto pt-6 border-t border-border-light">
              <p className="text-[0.72rem] tracking-[0.15em] uppercase text-brand-primary mb-4">
                {ui('ui_header_contact_info', 'Kontakt')}
              </p>
              <ul className="space-y-4">
                {effectiveBrand.website && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconGlobe size={16} />
                    </div>
                    <Link target="_blank" href={effectiveBrand.website}
                      className="text-sm text-text-secondary hover:text-brand-primary transition-colors">
                      {webHost}
                    </Link>
                  </li>
                )}
                {effectiveBrand.phone && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconPhone size={16} />
                    </div>
                    <Link href={safePhone ? `tel:${safePhone}` : localizePath(resolvedLocale, '/contact')}
                      className="text-sm text-text-secondary hover:text-brand-primary transition-colors">
                      {effectiveBrand.phone}
                    </Link>
                  </li>
                )}
                {effectiveBrand.email && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconMail size={16} />
                    </div>
                    <Link href={`mailto:${effectiveBrand.email}`}
                      className="text-sm text-text-secondary hover:text-brand-primary transition-colors">
                      {effectiveBrand.email}
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="mt-6">
              <SocialLinks socials={effectiveBrand.socials} size="md" onClickItem={onClose} />
            </div>
          </div>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default HeaderOffcanvas;
