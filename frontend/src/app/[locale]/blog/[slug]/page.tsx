import React from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import BlogDetails from '@/components/containers/blog/BlogDetails';
import Banner from '@/layout/banner/Breadcrum';
import { safeStr, titleFromSlug, localizePath, excerpt } from '@/integrations/shared';
import { normPath, absUrlJoin } from '@/integrations/shared';
import { buildMetadataFromSeo, fetchSeoObject, fetchCustomPagePublicBySlug, fetchLocalizedContentPaths, findTranslatedContentPath } from '@/seo/server';

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

async function resolveContent(slug: string, locale: string) {
  const page = await fetchCustomPagePublicBySlug(slug, locale);
  if (!page?.is_published || page.module_key !== 'blog') {
    const path = await findTranslatedContentPath('custom-pages', slug, locale);
    if (path && path !== `/blog/${slug}`) permanentRedirect(localizePath(locale, path));
    notFound();
  }
  return page;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const p = (await params) as { locale: string; slug: string };
  const locale = safeStr(p?.locale) || 'de';
  const slug = safeStr(p?.slug);

  const pathname = normPath(`/blog/${slug || ''}`);

  const [seo, page] = await Promise.all([
    fetchSeoObject(locale),
    resolveContent(slug, locale),
  ]);

  const localizedPaths = await fetchLocalizedContentPaths('custom-pages', page.id, locale, pathname);
  const base = await buildMetadataFromSeo(seo, { locale, pathname, localizedPaths });

  const pageTitle =
    safeStr(page?.meta_title) || safeStr(page?.title) || titleFromSlug(slug, 'Blog Detail');

  const rawDesc =
    safeStr(page?.meta_description) ||
    safeStr(page?.summary) ||
    safeStr(page?.content_html) ||
    safeStr((page as any)?.content) ||
    '';
  const pageDescription = rawDesc ? excerpt(rawDesc, 180) : '';

  const imageRaw =
    safeStr(page?.featured_image) ||
    (Array.isArray((page as any)?.images) ? safeStr((page as any).images[0]) : '');

  const baseUrl = base.metadataBase?.toString() || '';
  const imageAbs = imageRaw ? absUrlJoin(baseUrl, imageRaw) : '';

  return {
    ...base,
    title: pageTitle,
    ...(pageDescription ? { description: pageDescription } : {}),
    openGraph: {
      ...(base.openGraph || {}),
      title: pageTitle,
      ...(pageDescription ? { description: pageDescription } : {}),
      ...(imageAbs ? { images: [{ url: imageAbs }] } : {}),
    },
    twitter: {
      ...(base.twitter || {}),
      ...(imageAbs ? { images: [imageAbs] } : {}),
    },
  };
}

export default async function BlogDetailsPage({ params }: PageProps) {
  const p = (await params) as { locale: string; slug: string };
  const slug = safeStr(p?.slug);

  const locale = safeStr(p?.locale) || 'de';
  const page = await resolveContent(slug, locale);

  return (
    <>
      <Banner title={safeStr(page.title) || titleFromSlug(slug, 'Blog')} />
      <BlogDetails initialPost={page} />
    </>
  );
}
