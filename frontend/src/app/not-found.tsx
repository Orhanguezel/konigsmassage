import { headers } from 'next/headers';
import { getServerI18nContext } from '@/i18n/server';
import { NotFoundContent } from '@/components/common/public/NotFoundContent';
import { Providers } from './providers';
import ClientLayout from './ClientLayout';

export default async function RootNotFound() {
  const detectedLocale = (await headers()).get('x-site-locale') || (await getServerI18nContext()).detectedLocale;

  return (
    <Providers>
      <ClientLayout locale={detectedLocale}>
        <NotFoundContent
          locale={detectedLocale}
          homePath={`/${detectedLocale}`}
        />
      </ClientLayout>
    </Providers>
  );
}
