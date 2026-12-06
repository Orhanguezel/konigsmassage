export const analyticsConsentEvent = 'konigsmassage:analytics-consent';
export const analyticsReadyEvent = 'konigsmassage:analytics-ready';

export function subscribeToAnalyticsConsent(notify: () => void) {
  window.addEventListener(analyticsConsentEvent, notify);
  return () => window.removeEventListener(analyticsConsentEvent, notify);
}
