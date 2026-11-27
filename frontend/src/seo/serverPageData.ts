// =============================================================
// FILE: src/seo/serverPageData.ts
// Server-only page data fetchers (for per-slug SEO in App Router)
// =============================================================
import 'server-only';

import { cache } from 'react';

import type {
  ServiceDto,
  ApiServicePublic,
  CustomPageDto,
  ApiCustomPage,
} from '@/integrations/shared';
import { normalizeArrayResponse, normalizeService, mapApiCustomPageToDto } from '@/integrations/shared';
import { fetchActiveLocales, getDefaultLocale } from '@/i18n/server';
import { getServerApiBase } from '@/i18n/apiBase.server';
import { normLocaleShort } from '@/integrations/shared';

const API = getServerApiBase();

function apiUrl(path: string): string {
  const base = API.replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

async function fetchApiJson<T>(path: string, opts?: { revalidate?: number; requireResponse?: boolean }): Promise<T | null> {
  if (!API) {
    if (opts?.requireResponse) throw new Error('Public content API is not configured');
    return null;
  }

  try {
    const res = await fetch(apiUrl(path), { next: { revalidate: opts?.revalidate ?? 300 } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Public content API returned ${res.status} for ${path}`);
    return (await res.json()) as T;
  } catch (error) {
    if (opts?.requireResponse) throw error;
    return null;
  }
}

export const fetchServicePublicBySlug = cache(
  async (requestedSlug: string, requestedLocale: string): Promise<ServiceDto | null> => {
    const slug = requestedSlug.trim();
    if (!slug) return null;

    const defaultLocale = await getDefaultLocale();
    const locale = normLocaleShort(requestedLocale, defaultLocale);

    const qs = new URLSearchParams({
      locale,
      default_locale: defaultLocale,
    });

    const raw = await fetchApiJson<ApiServicePublic>(
      `/services/by-slug/${encodeURIComponent(slug)}?${qs.toString()}`,
      { revalidate: 300, requireResponse: true },
    );

    return raw ? normalizeService(raw) : null;
  },
);

export const fetchPrimaryServicePublic = cache(
  async (args: { locale: string }): Promise<ServiceDto | null> => {
    const defaultLocale = await getDefaultLocale();
    const locale = normLocaleShort(args.locale, defaultLocale);

    const qs = new URLSearchParams({
      locale,
      default_locale: defaultLocale,
      limit: '1',
      order: 'display_order.asc',
    });

    const raw = await fetchApiJson<unknown>(`/services?${qs.toString()}`, { revalidate: 300 });
    const first = normalizeArrayResponse<ApiServicePublic>(raw)[0];

    return first ? normalizeService(first) : null;
  },
);

export const fetchCustomPagePublicBySlug = cache(
  async (requestedSlug: string, requestedLocale: string): Promise<CustomPageDto | null> => {
    const slug = requestedSlug.trim();
    if (!slug) return null;

    const defaultLocale = await getDefaultLocale();
    const locale = normLocaleShort(requestedLocale, defaultLocale);

    const qs = new URLSearchParams({
      locale,
      default_locale: defaultLocale,
    });

    const raw = await fetchApiJson<ApiCustomPage>(
      `/custom-pages/by-slug/${encodeURIComponent(slug)}?${qs.toString()}`,
      { revalidate: 300, requireResponse: true },
    );

    return raw ? mapApiCustomPageToDto(raw) : null;
  },
);


type ContentEndpoint = 'services' | 'custom-pages';

async function fetchContentPathById(endpoint: ContentEndpoint, id: string, locale: string, defaultLocale: string) {
  const query = new URLSearchParams({ locale, default_locale: defaultLocale });
  const row = await fetchApiJson<{ slug?: string; locale?: string; locale_resolved?: string }>(
    `/${endpoint}/${encodeURIComponent(id)}?${query}`,
  );
  const resolvedLocale = endpoint === 'services' ? row?.locale_resolved : row?.locale;
  return row?.slug && resolvedLocale === locale ? `/${endpoint === 'services' ? 'services' : 'blog'}/${row.slug}` : null;
}

export async function fetchLocalizedContentPaths(
  endpoint: ContentEndpoint, id: string, locale: string, currentPath: string,
): Promise<Record<string, string>> {
  const [locales, defaultLocale] = await Promise.all([fetchActiveLocales(), getDefaultLocale()]);
  const paths: Record<string, string> = { [locale]: currentPath };
  await Promise.all(locales.filter((other) => other !== locale).map(async (other) => {
    const path = await fetchContentPathById(endpoint, id, other, defaultLocale);
    if (path) paths[other] = path;
  }));
  return paths;
}

export const findTranslatedContentPath = cache(
  async (endpoint: ContentEndpoint, slug: string, locale: string): Promise<string | null> => {
    const [locales, defaultLocale] = await Promise.all([fetchActiveLocales(), getDefaultLocale()]);
    const list = await Promise.all(locales.filter((other) => other !== locale).map(async (other) => {
      if (endpoint === 'services') {
        const service = await fetchServicePublicBySlug(slug, other);
        return service?.is_active ? service.id : null;
      }
      const page = await fetchCustomPagePublicBySlug(slug, other);
      return page?.is_published && page.module_key === 'blog' ? page.id : null;
    }));
    const ids = [...new Set(list.filter((id): id is string => !!id))];
    return ids.length === 1 ? fetchContentPathById(endpoint, ids[0]!, locale, defaultLocale) : null;
  },
);
