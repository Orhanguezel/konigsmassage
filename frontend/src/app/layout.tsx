import './globals.css';
import React from 'react';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { headers } from 'next/headers';
import { fetchSetting } from '@/i18n/server';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0C0B09',
};

function extractUrl(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') {
    const s = val.trim();
    if (s.startsWith('{')) {
      try { return (JSON.parse(s) as { url?: string }).url || ''; } catch { return s; }
    }
    return s;
  }
  if (typeof val === 'object') return String((val as { url?: string }).url || '');
  return '';
}

const SUPPORTED_LOCALES = ['de', 'en', 'tr'];

async function resolveHtmlLang(): Promise<string> {
  const locale = (await headers()).get('x-site-locale');
  return locale && SUPPORTED_LOCALES.includes(locale) ? locale : 'de';
}

export async function generateMetadata(): Promise<Metadata> {
  const [favicon, gscVerification] = await Promise.all([
    fetchSetting('site_favicon', '*'),
    fetchSetting('google_site_verification', '*'),
  ]);
  const faviconUrl = extractUrl(favicon?.value) || '/favicon.svg';
  const gscCode = String(gscVerification?.value || '').trim();

  const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://energetische-massage-bonn.de'),
    title: {
      default: 'Energetische Massage Bonn',
      template: '%s | Energetische Massage Bonn',
    },
    manifest: '/manifest.webmanifest',
    icons: {
      icon: faviconUrl,
      shortcut: faviconUrl,
      apple: faviconUrl,
    },
  };

  if (gscCode) {
    metadata.verification = {
      google: gscCode,
    };
  }

  return metadata;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await resolveHtmlLang();
  return (
    <html lang={lang} data-theme="dark" suppressHydrationWarning>
      <head>
        <Script id="initial-theme" strategy="beforeInteractive">
          {"try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch{}"}
        </Script>
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
