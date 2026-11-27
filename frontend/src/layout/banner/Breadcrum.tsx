'use client';

import React from 'react';
import Link from 'next/link';
import { useResolvedLocale, useUiSection } from '@/i18n';
import { localizePath } from '@/integrations/shared';

type Props = { title: string; showHeading?: boolean };

const Banner: React.FC<Props> = ({ title, showHeading = true }) => {
  const locale = useResolvedLocale();
  const { ui } = useUiSection('ui_banner', locale);
  const homeHref = localizePath(locale, '/');

  return (
    <section
      className={`relative bg-bg-secondary overflow-hidden pt-24 md:pt-28 ${showHeading ? 'pb-8 md:pb-14' : 'pb-5'}`}
    >
      {/* Grain texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Gold line top */}
      <div className="absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-brand-primary to-transparent opacity-20" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Section label */}
          <div className="section-label justify-center text-center">
            <Link
              href={homeHref}
              className="text-text-muted hover:text-brand-primary transition-colors no-underline"
            >
              {ui('ui_breadcrumb_home', locale === 'de' ? 'Startseite' : locale === 'tr' ? 'Ana sayfa' : 'Home')}
            </Link>
            <span className="text-text-muted/50">/</span>
            <span className="text-brand-primary">{title}</span>
          </div>

          {showHeading && (
            <h1 className="mt-3 font-serif text-[clamp(2.15rem,5vw,3.75rem)] font-light leading-[1.1] tracking-[-0.01em] text-text-primary">
              {title}
            </h1>
          )}
        </div>
      </div>

      {/* Gold line bottom */}
      <div className="absolute bottom-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-brand-primary to-transparent opacity-15" />
    </section>
  );
};

export default Banner;
