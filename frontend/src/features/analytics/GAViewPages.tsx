'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAnalyticsSettings } from './useAnalyticsSettings';
import { analyticsReadyEvent } from './consent';

export default function GAViewPages() {
  const path = usePathname() || '/';
  const { locale, ga4Id, gtmId, facebookPixelId } = useAnalyticsSettings();
  const lastPath = useRef('');

  useEffect(() => {
    if (!ga4Id && !gtmId && !facebookPixelId) return;

    const send = () => {
      if (!window.__analyticsReady || !window.__analyticsConsentGranted || lastPath.current === path) return;
      lastPath.current = path;
      const payload = {
        page_title: document.title,
        page_location: window.location.origin + path,
        page_path: path,
        language: locale,
      };

      if (ga4Id) window.gtag?.('event', 'page_view', { ...payload, send_to: ga4Id });
      else if (gtmId) window.dataLayer?.push({ event: 'konigsmassage_page_view', ...payload });
      if (facebookPixelId) window.fbq?.('track', 'PageView');
    };

    window.addEventListener(analyticsReadyEvent, send);
    send();
    return () => window.removeEventListener(analyticsReadyEvent, send);
  }, [path, locale, ga4Id, gtmId, facebookPixelId]);

  return null;
}
