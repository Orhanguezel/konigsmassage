import { permanentRedirect } from 'next/navigation';
import { getDefaultLocale } from '@/i18n/server';

export default async function RootPage() {
  permanentRedirect(`/${await getDefaultLocale()}`);
}
