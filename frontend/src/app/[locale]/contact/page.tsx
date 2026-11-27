import type { Metadata } from 'next';

import Banner from '@/layout/banner/Breadcrum';
import ContactPage from '@/components/containers/contact/ContactPage';
import { buildMetadataFromSeo, fetchSeoObject, fetchUiSectionObject, readUiText } from '@/seo/server';

type Props = { params: Promise<{ locale: string }> };

const defaults: Record<string, { title: string; description: string }> = {
  de: { title: 'Kontakt', description: 'Kontaktieren Sie Anastasia König für Fragen und Terminanfragen zur energetischen Massage in Bonn.' },
  en: { title: 'Contact', description: 'Contact Anastasia König with questions or to request an energetic massage appointment in Bonn.' },
  tr: { title: 'İletişim', description: 'Bonn’da enerjetik masajla ilgili sorularınız ve randevu talepleriniz için Anastasia König ile iletişime geçin.' },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const fallback = defaults[locale] ?? defaults.de;
  const [seo, ui] = await Promise.all([fetchSeoObject(locale), fetchUiSectionObject('ui_contact', locale)]);
  const base = await buildMetadataFromSeo(seo, { locale, pathname: '/contact' });
  const title = readUiText(ui, 'ui_contact_meta_title') || fallback.title;
  const description = readUiText(ui, 'ui_contact_meta_description') || fallback.description;

  return {
    ...base,
    title,
    description,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}

export default async function ContactRoutePage({ params }: Props) {
  const { locale } = await params;
  const ui = await fetchUiSectionObject('ui_contact', locale);
  const title = readUiText(ui, 'ui_contact_page_title') || (defaults[locale] ?? defaults.de).title;
  return (
    <>
      <Banner title={title} />
      <ContactPage />
    </>
  );
}
