import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { connection } from 'next/server';

import { fetchActiveLocales, fetchSetting, getDefaultLocale } from '@/i18n/server';
import { getServerApiBase } from '@/i18n/apiBase.server';
import { normalizeLocalhostOrigin, stripTrailingSlash } from '@/integrations/shared';
import { absUrlJoin, localizedPath, normLocaleShort, normPath, uniq } from '@/integrations/shared';
import { normalizeArrayResponse, safeStr } from '@/integrations/shared';

export const revalidate = 3600;

const API = getServerApiBase();

type SlugEntry = { id: string; slug: string; updated_at?: string };

// ── Base URL ──

async function getBaseUrl(): Promise<string> {
  const env = stripTrailingSlash(safeStr(process.env.NEXT_PUBLIC_SITE_URL));
  if (env) return normalizeLocalhostOrigin(env);

  const publicBase = await fetchSetting('public_base_url', '*', { revalidate: 600 });
  const fromDb = stripTrailingSlash(safeStr((publicBase as any)?.value));
  if (fromDb && /^https?:\/\//i.test(fromDb)) return normalizeLocalhostOrigin(fromDb);

  const h = await headers();
  const xfProto = safeStr(h.get('x-forwarded-proto')).split(',')[0]?.trim();
  const xfHost = safeStr(h.get('x-forwarded-host')).split(',')[0]?.trim();
  const host = xfHost || safeStr(h.get('host'));
  const proto = xfProto || 'https';
  if (host) return normalizeLocalhostOrigin(stripTrailingSlash(`${proto}://${host}`));

  return 'http://localhost:3000';
}

// ── API Helpers ──

function apiUrl(path: string): string {
  const base = API.replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

async function fetchSlugsByLocale(
  endpoint: string,
  locale: string,
  defaultLocale: string,
  extraParams?: Record<string, string>,
): Promise<SlugEntry[]> {
  if (!API) throw new Error('Public content API is not configured');

  const limit = 100;
  const qs = new URLSearchParams({
    locale,
    default_locale: defaultLocale,
    limit: String(limit),
    sort: 'created_at',
    orderDir: 'asc',
    ...extraParams,
  });
  const entries = new Map<string, SlugEntry>();
  const pageStarts = new Set<string>();

  for (let offset = 0; ; offset += limit) {
    qs.set('offset', String(offset));
    const response = await fetch(apiUrl(`/${endpoint}?${qs}`), { next: { revalidate } });
    if (!response.ok) throw new Error(`Sitemap: ${endpoint} (${locale}) returned ${response.status}`);

    const rows = normalizeArrayResponse<Record<string, unknown>>(await response.json());
    const firstId = safeStr(rows[0]?.id);
    for (const row of rows) {
      const id = safeStr(row.id);
      const slug = safeStr(row.slug);
      const resolvedLocale = safeStr(row.locale_resolved || row.locale);
      if (id && slug && (!resolvedLocale || resolvedLocale === locale)) {
        entries.set(id, { id, slug, updated_at: safeStr(row.updated_at) });
      }
    }
    if (rows.length < limit) break;
    if (!firstId || pageStarts.has(firstId)) throw new Error(`Sitemap: ${endpoint} pagination did not advance`);
    pageStarts.add(firstId);
  }

  return [...entries.values()];
}

// ── URL Builders ──

function localizedAbsUrl(baseUrl: string, locale: string, pathname: string, defaultLocale: string): string {
  const loc = normLocaleShort(locale, defaultLocale);
  const path = normPath(pathname);
  return absUrlJoin(baseUrl, localizedPath(loc, path, defaultLocale));
}

function buildAlternates(baseUrl: string, locales: string[], pathname: string, defaultLocale: string) {
  const languages: Record<string, string> = {};
  for (const l of locales) {
    languages[l] = localizedAbsUrl(baseUrl, l, pathname, defaultLocale);
  }
  languages['x-default'] = localizedAbsUrl(baseUrl, defaultLocale, pathname, defaultLocale);
  return { languages };
}

// ── Sitemap ──

const STATIC_PATHS = [
  '/',
  '/about',
  '/services',
  '/blog',
  '/contact',
  '/gutschein',
  '/appointment',
  '/faqs',
  '/terms',
  '/privacy-policy',
  '/privacy-notice',
  '/legal-notice',
  '/cookie-policy',
  '/kvkk',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const baseUrl = await getBaseUrl();
  const activeLocales = uniq((await fetchActiveLocales()).map((l) => normLocaleShort(l)));
  const defaultLocale = normLocaleShort(await getDefaultLocale());

  // Dynamic slugs — parallel fetch
  const [servicesByLocale, blogByLocale] = await Promise.all([
    Promise.all(
      activeLocales.map(async (l) => [l, await fetchSlugsByLocale('services', l, defaultLocale)] as const),
    ),
    Promise.all(
      activeLocales.map(
        async (l) =>
          [l, await fetchSlugsByLocale('custom-pages', l, defaultLocale, { module_key: 'blog', is_published: '1' })] as const,
      ),
    ),
  ]);

  function buildSlugMap(byLocale: (readonly [string, SlugEntry[]])[]) {
    const map: Record<string, Record<string, SlugEntry>> = {};
    for (const [loc, list] of byLocale) {
      for (const it of list) {
        map[it.id] = map[it.id] || {};
        map[it.id]![loc] = it;
      }
    }
    return map;
  }

  const entries: MetadataRoute.Sitemap = [];

  // Static pages
  for (const pathname of STATIC_PATHS) {
    for (const loc of activeLocales) {
      entries.push({
        url: localizedAbsUrl(baseUrl, loc, pathname, defaultLocale),
        alternates: buildAlternates(baseUrl, activeLocales, pathname, defaultLocale),
      });
    }
  }

  // Dynamic pages
  function pushDynamic(slugMap: Record<string, Record<string, SlugEntry>>, prefix: string) {
    for (const perLocale of Object.values(slugMap)) {
      const languages = Object.fromEntries(
        Object.entries(perLocale).map(([loc, entry]) => [
          loc,
          localizedAbsUrl(baseUrl, loc, `${prefix}/${entry.slug}`, defaultLocale),
        ]),
      );
      if (languages[defaultLocale]) languages['x-default'] = languages[defaultLocale];

      for (const [loc, entry] of Object.entries(perLocale)) {
        entries.push({
          url: languages[loc]!,
          alternates: { languages },
          ...(entry.updated_at ? { lastModified: entry.updated_at } : {}),
        });
      }
    }
  }

  pushDynamic(buildSlugMap(servicesByLocale), '/services');
  pushDynamic(buildSlugMap(blogByLocale), '/blog');

  return entries;
}
