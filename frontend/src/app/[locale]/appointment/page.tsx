'use client';

import Banner from '@/layout/banner/Breadcrum';
import AppointmentPageContent from '@/components/containers/appointment/AppointmentPageContent';
import GutscheinHomeCta from '@/components/containers/gutschein/GutscheinHomeCta';
import { appointmentCopy } from '@/features/appointments/publicCopy';

export default async function AppointmentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <Banner title={appointmentCopy(locale).request} />
      <AppointmentPageContent />
      <section className="bg-brand-light py-12">
        <div className="container mx-auto px-4">
          <GutscheinHomeCta locale={locale} />
        </div>
      </section>
    </>
  );
}
