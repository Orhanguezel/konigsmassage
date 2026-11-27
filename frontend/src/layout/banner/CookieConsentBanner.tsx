// =============================================================
// FILE: src/components/layout/banner/CookieConsentBanner.tsx
// konigsmassage – Cookie Consent Banner (DB-driven + localized) + Analytics Consent bridge
// - Reads site_settings key: cookie_consent (localized: tr/en/de)
// - Persists consent to cookie + localStorage (versioned key)
// - Calls window.__setAnalyticsConsent(boolean) OR queues until analytics-consent-init loads
// =============================================================
'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';

import CookieSettingsModal, { type ConsentState } from './CookieSettingsModal';

// i18n + UI (STANDARD)
import { useLocaleShort, useUiSection } from '@/i18n';
import { localizePath } from '@/integrations/shared';

// DB
import { useGetSiteSettingByKeyQuery } from '@/integrations/rtk/hooks';

type CookieConsentDb = {
  consent_version?: number;
  defaults?: {
    necessary?: boolean;
    analytics?: boolean;
    marketing?: boolean;
  };
  ui?: {
    enabled?: boolean;
    position?: 'bottom' | 'top';
    show_reject_all?: boolean;
  };
  texts?: {
    title?: string;
    description?: string;
  };
};

const COOKIE_DAYS = 180;

function setCookie(name: string, value: string, days: number) {
  try {
    const maxAge = days * 24 * 60 * 60;
    const isHttps =
      typeof window !== 'undefined' && window.location && window.location.protocol === 'https:';
    const secure = isHttps ? '; secure' : '';
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
      value,
    )}; path=/; max-age=${maxAge}; samesite=lax${secure}`;
  } catch {}
}

function getCookie(name: string): string | null {
  try {
    const pattern = new RegExp(`(?:^|; )${encodeURIComponent(name)}=([^;]*)`);
    const m = document.cookie.match(pattern);
    return m ? decodeURIComponent(m[1]) : null;
  } catch {
    return null;
  }
}

function safeJsonParse<T = any>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? (obj as T) : null;
  } catch {
    return null;
  }
}

function makeKeys(version: number) {
  const v = Number.isFinite(version) && version > 0 ? version : 1;
  const base = `konigsmassage_cookie_consent_v${v}`;
  return {
    cookieKey: base,
    lsKey: base,
    version: v,
  };
}

function normalizeConsent(input: any): ConsentState | null {
  if (!input || typeof input !== 'object') return null;
  const analytics = !!(input as any).analytics;
  return { necessary: true, analytics };
}

function persistConsent(keys: { cookieKey: string; lsKey: string }, consent: ConsentState) {
  const raw = JSON.stringify({ analytics: !!consent.analytics });
  try {
    localStorage.setItem(keys.lsKey, raw);
  } catch {}
  setCookie(keys.cookieKey, raw, COOKIE_DAYS);
}

function loadConsent(keys: { cookieKey: string; lsKey: string }): ConsentState | null {
  const fromCookie = normalizeConsent(safeJsonParse(getCookie(keys.cookieKey)));
  if (fromCookie) return fromCookie;

  try {
    const fromLs = normalizeConsent(safeJsonParse(localStorage.getItem(keys.lsKey)));
    if (fromLs) return fromLs;
  } catch {}

  return null;
}

function queueConsent(next: boolean) {
  try {
    (window as any).__pendingAnalyticsConsent = (window as any).__pendingAnalyticsConsent || [];
    const q = (window as any).__pendingAnalyticsConsent as any[];

    const last = q.length ? q[q.length - 1] : null;
    if (typeof last === 'boolean' && last === next) return;

    q.push(next);
  } catch {}
}

function applyAnalyticsConsent(next: boolean) {
  try {
    (window as any).__analyticsConsentGranted = next === true;

    if (typeof (window as any).__setAnalyticsConsent === 'function') {
      (window as any).__setAnalyticsConsent(next);
    } else {
      queueConsent(next);
    }
  } catch {}
}

function parseCookieConsentSetting(value: unknown): CookieConsentDb | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return value as CookieConsentDb;
  if (typeof value === 'string') return safeJsonParse<CookieConsentDb>(value);
  return null;
}

export default function CookieConsentBanner() {
  const locale = useLocaleShort();
  const { ui } = useUiSection('ui_cookie', locale as any);

  const { data: consentSettingRaw, isLoading: isConsentLoading } = useGetSiteSettingByKeyQuery({
    key: 'cookie_consent',
    locale,
  } as any);

  const consentSetting: CookieConsentDb | null = useMemo(() => {
    const v = (consentSettingRaw as any)?.value ?? consentSettingRaw;
    return parseCookieConsentSetting(v);
  }, [consentSettingRaw]);

  const consentVersion = useMemo(() => {
    const v = Number(consentSetting?.consent_version);
    return Number.isFinite(v) && v > 0 ? v : 1;
  }, [consentSetting]);

  const keys = useMemo(() => makeKeys(consentVersion), [consentVersion]);

  const enabled = consentSetting?.ui?.enabled !== false;
  const showRejectAll = consentSetting?.ui?.show_reject_all !== false;
  const position = consentSetting?.ui?.position === 'top' ? 'top' : 'bottom';

  const defaultAnalytics = !!consentSetting?.defaults?.analytics;

  const [ready, setReady] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);
  const [consent, setConsent] = useState<ConsentState>({ necessary: true, analytics: false });
  const [hasChoice, setHasChoice] = useState<boolean>(false);

  useEffect(() => {
    if (isConsentLoading) return;

    if (!enabled) {
      applyAnalyticsConsent(false);
      setReady(true);
      setHasChoice(true);
      return;
    }

    const existing = loadConsent(keys);

    if (existing) {
      setConsent(existing);
      setHasChoice(true);
      applyAnalyticsConsent(existing.analytics);
    } else {
      const initial: ConsentState = { necessary: true, analytics: !!defaultAnalytics };
      setConsent(initial);
      setHasChoice(false);
      applyAnalyticsConsent(!!initial.analytics);
    }

    setReady(true);
  }, [isConsentLoading, enabled, keys, defaultAnalytics]);

  const policyHref = useMemo(() => localizePath(locale as any, '/cookie-policy'), [locale]);

  const onRejectAll = useCallback(() => {
    const next: ConsentState = { necessary: true, analytics: false };
    setConsent(next);
    persistConsent(keys, next);
    applyAnalyticsConsent(false);
    setHasChoice(true);
    setOpenSettings(false);
  }, [keys]);

  const onAcceptAll = useCallback(() => {
    const next: ConsentState = { necessary: true, analytics: true };
    setConsent(next);
    persistConsent(keys, next);
    applyAnalyticsConsent(true);
    setHasChoice(true);
    setOpenSettings(false);
  }, [keys]);

  const onSaveSettings = useCallback(
    (next: ConsentState) => {
      const normalized: ConsentState = { necessary: true, analytics: !!next.analytics };
      setConsent(normalized);
      persistConsent(keys, normalized);
      applyAnalyticsConsent(!!normalized.analytics);
      setHasChoice(true);
      setOpenSettings(false);
    },
    [keys],
  );

  if (!ready) return null;
  if (!enabled) return null;

  if (hasChoice) {
    return (
      <CookieSettingsModal
        open={openSettings}
        consent={consent}
        onClose={() => setOpenSettings(false)}
        onSave={onSaveSettings}
      />
    );
  }

  const titleText =
    (consentSetting?.texts?.title ?? '').trim() || ui('cc_banner_title', 'Cookie Preferences');

  const descText =
    (consentSetting?.texts?.description ?? '').trim() ||
    ui(
      'cc_banner_desc',
      'We use cookies to ensure the site works properly and to optionally analyze traffic. You can manage your preferences.',
    );

  const policyLabel = ui('cc_banner_link_policy', 'Cookie Policy');

  const btnSettings = ui('cc_banner_btn_settings', 'Cookie Settings');
  const btnReject = ui('cc_banner_btn_reject', 'Reject All');
  const btnAccept = ui('cc_banner_btn_accept', 'Accept All');

  const ariaClose = ui('cc_banner_aria_close', 'Close');

  return (
    <>
      <div
        className={`cookie-consent fixed pointer-events-none ${position === 'top' ? 'top-0' : 'bottom-0'} left-0 right-0 z-[10040] p-2 sm:p-4`}
        role="region"
        aria-label={ui('cc_banner_aria_region', 'Cookie consent')}
      >
        <div className="pointer-events-auto relative mx-auto max-w-5xl rounded-xl border border-border-light bg-bg-card/98 p-3 shadow-medium backdrop-blur-md sm:p-5">
          <button
            type="button"
            className="absolute right-2 top-2 w-9 h-9 rounded-full border border-border-light text-text-secondary hover:text-text-primary hover:bg-bg-card transition-colors"
            onClick={showRejectAll ? onRejectAll : () => setOpenSettings(true)}
            aria-label={ariaClose}
            title={ariaClose}
          >
            <span aria-hidden="true">×</span>
          </button>

          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="pr-10 text-base font-serif text-text-primary leading-snug">
                {titleText}
              </p>
              <p className="mt-1 pr-8 text-xs leading-snug text-text-secondary sm:text-sm">
                {descText}{' '}
                <Link className="text-brand-primary font-bold hover:underline" href={policyHref}>
                  {policyLabel}
                </Link>
              </p>
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-1.5 sm:flex sm:items-center xl:mr-9">
              <button
                type="button"
                className="inline-flex items-center justify-center min-h-10 px-2 py-1.5 rounded-md border border-border-light text-[0.72rem] leading-tight font-semibold sm:text-sm text-text-primary hover:bg-bg-card transition-colors"
                onClick={() => setOpenSettings(true)}
              >
                {btnSettings}
              </button>

              {showRejectAll ? (
                <button
                  type="button"
                  className="inline-flex items-center justify-center min-h-10 px-2 py-1.5 rounded-md border border-brand-primary/30 text-[0.72rem] leading-tight font-semibold sm:text-sm text-brand-primary hover:bg-brand-primary/5 transition-colors"
                  onClick={onRejectAll}
                >
                  {btnReject}
                </button>
              ) : null}

              <button
                type="button"
                className="inline-flex items-center justify-center min-h-10 px-2 py-1.5 rounded-md bg-brand-primary text-bg-primary text-[0.72rem] leading-tight font-semibold sm:text-sm hover:bg-brand-hover transition-colors shadow-sm"
                onClick={onAcceptAll}
              >
                {btnAccept}
              </button>
            </div>
          </div>
        </div>
      </div>

      <CookieSettingsModal
        open={openSettings}
        consent={consent}
        onClose={() => setOpenSettings(false)}
        onSave={onSaveSettings}
      />
    </>
  );
}
