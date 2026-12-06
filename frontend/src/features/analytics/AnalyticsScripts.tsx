'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useAnalyticsSettings } from './useAnalyticsSettings';
import { analyticsReadyEvent, subscribeToAnalyticsConsent } from './consent';

type FacebookQueue = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: FacebookQueue;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: FacebookQueue;
    _fbq?: FacebookQueue;
    __analyticsConsentGranted?: boolean;
    __analyticsReady?: boolean;
  }
}

function loadScript(id: string, url: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = url;
  document.head.appendChild(script);
}

function startFacebookPixel(pixelId: string) {
  if (window.fbq) return;
  const pixel = ((...args: unknown[]) => {
    if (pixel.callMethod) pixel.callMethod(...args);
    else pixel.queue.push(args);
  }) as FacebookQueue;
  Object.assign(pixel, { queue: [], push: pixel, loaded: true, version: '2.0' });
  window.fbq = window._fbq = pixel;
  pixel('init', pixelId);
  loadScript('fb-pixel', 'https://connect.facebook.net/en_US/fbevents.js');
}

const advertisingDenied = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;
const analyticsConsent = () => window.__analyticsConsentGranted === true;
const serverConsent = () => false;

export default function AnalyticsScripts() {
  const { gtmId, ga4Id, facebookPixelId, isLoading } = useAnalyticsSettings();
  const allowed = useSyncExternalStore(subscribeToAnalyticsConsent, analyticsConsent, serverConsent);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || isLoading) return;

    if (!allowed) {
      window.__analyticsReady = false;
      window.gtag?.('consent', 'update', { ...advertisingDenied, analytics_storage: 'denied' });
      window.fbq?.('consent', 'revoke');
      return;
    }

    if (!gtmId && !ga4Id && !facebookPixelId) return;

    if (gtmId || ga4Id) {
      window.dataLayer ??= [];
      if (!window.gtag) {
        window.gtag = function () { window.dataLayer!.push(arguments); };
        window.gtag('consent', 'default', { ...advertisingDenied, analytics_storage: 'denied' });
        window.gtag('js', new Date());
      }
      window.gtag('consent', 'update', { ...advertisingDenied, analytics_storage: 'granted' });
      if (!gtmId && ga4Id && !document.getElementById('ga-src')) {
        window.gtag('config', ga4Id, { send_page_view: false });
        loadScript('ga-src', 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4Id));
      }
      if (gtmId && !document.getElementById('gtm-src')) {
        window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        loadScript('gtm-src', 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtmId));
      }
      window.dataLayer.push({ event: 'konigsmassage_consent_update', analytics_storage: 'granted' });
    }
    if (facebookPixelId) {
      startFacebookPixel(facebookPixelId);
      window.fbq?.('consent', 'grant');
    }

    window.__analyticsReady = true;
    window.dispatchEvent(new Event(analyticsReadyEvent));
  }, [allowed, facebookPixelId, ga4Id, gtmId, isLoading]);

  return null;
}
