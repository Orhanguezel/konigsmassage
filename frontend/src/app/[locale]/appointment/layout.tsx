import type { Metadata } from 'next';
import type React from 'react';
import { appointmentCopy } from '@/features/appointments/publicCopy';

import { normPath, absUrlJoin } from '@/integrations/shared';
import { buildMetadataFromSeo, fetchSeoObject, fetchUiSectionObject, readUiText } from '@/seo/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  const [seo, ui] = await Promise.all([
    fetchSeoObject(locale),
    fetchUiSectionObject('ui_appointment', locale),
  ]);

  const base = await buildMetadataFromSeo(seo, { locale, pathname: normPath('/appointment') });

  const appointment = appointmentCopy(locale);
  const pageTitle = appointment.request;
  const pageDescription = `${appointment.location} · ${appointment.duration}. ${appointment.confirmation}`;

  const ogRaw = readUiText(ui, 'ui_appointment_og_image', '');
  const baseUrl = base.metadataBase?.toString() || '';
  const ogAbs = ogRaw ? absUrlJoin(baseUrl, ogRaw) : '';

  return {
    ...base,
    title: pageTitle,
    ...(pageDescription ? { description: pageDescription } : {}),
    openGraph: {
      ...(base.openGraph || {}),
      title: pageTitle,
      ...(pageDescription ? { description: pageDescription } : {}),
      ...(ogAbs ? { images: [{ url: ogAbs }] } : {}),
    },
    twitter: {
      ...(base.twitter || {}),
      ...(ogAbs ? { images: [ogAbs] } : {}),
    },
  };
}

export default function AppointmentLayout({ children }: { children: React.ReactNode }) {
  return children;
}

