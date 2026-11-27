import type { Metadata } from 'next';

import Banner from '@/layout/banner/Breadcrum';
import GutscheinPageContent from '@/components/containers/gutschein/GutscheinPageContent';
import { buildMetadataFromSeo, fetchSeoObject } from '@/seo/server';

const META: Record<string, { title: string; description: string; banner: string }> = {
  de: {
    banner: 'Gutscheine',
    title: 'Gutscheine | Energetische Massage',
    description: 'Verschenken Sie Entspannung mit einem Gutschein für unsere Massagen und Wellnessbehandlungen. Festbeträge oder Wunschbetrag wählbar.',
  },
  tr: {
    banner: 'Hediye Çekleri',
    title: 'Hediye Çekleri | Energetische Massage',
    description: 'Masaj ve wellness hizmetlerimiz için hediye çeki alın. Sabit tutarlar veya özel tutar seçeneği.',
  },
  en: {
    banner: 'Gift Vouchers',
    title: 'Gift Vouchers | Energetische Massage',
    description: 'Give the gift of relaxation with a voucher for our massage and wellness treatments. Choose a fixed amount or enter your own.',
  },
};

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { title, description } = META[locale] ?? META.de;
  const base = await buildMetadataFromSeo(await fetchSeoObject(locale), { locale, pathname: '/gutschein' });

  return {
    ...base,
    title,
    description,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}

export default async function GutscheinPage({ params }: Props) {
  const { locale } = await params;
  const { banner } = META[locale] ?? META.de;
  return (
    <>
      <Banner title={banner} />
      <GutscheinPageContent />
    </>
  );
}
