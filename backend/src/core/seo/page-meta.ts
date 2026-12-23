import { db, queryOne } from '../../database/connection';
import { logger } from '../utils/logger';
import { escapeHtml } from '../notifications/template';
import { siteSettings } from '../site/site-settings';
import { siteUrl } from './sitemap';

interface PageMeta {
  title: string;
  description: string;
  image?: string | null;
  jsonLd?: Record<string, unknown>[];
  noindex?: boolean;
  status: number;
}

/** Public routes whose text is managed as a CMS page: path → page slug. */
const CMS_ROUTES: Record<string, string> = {
  '/': 'home', '/holidays': 'holidays', '/destinations': 'destinations', '/events': 'events', '/mice': 'mice', '/charters': 'charters',
  '/gallery': 'gallery', '/plan-my-trip': 'plan-my-trip', '/about': 'about-us', '/contact': 'contact-us',
  '/privacy-policy': 'privacy-policy', '/terms': 'terms',
};
/** Signed-in or utility areas: served, but kept out of search results. */
const PRIVATE_PREFIX = /^\/(admin|account|auth|book)(\/|$)/;
const APP_ROUTES = /^\/(offers|trending|for-you|events\/plan|mice\/proposal|charters\/enquire)\/?$/;

const DEFAULT_DESCRIPTION = 'Holidays, weddings and events, MICE and private charters, planned from Hyderabad by Green Vacations.';

const absolute = (url: string | null | undefined): string | undefined => (!url ? undefined : url.startsWith('http') ? url : siteUrl(url));

const breadcrumbs = (trail: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: siteUrl(path) })),
});

async function resolve(path: string, settings: Record<string, string>): Promise<PageMeta> {
  const siteName = settings['siteName'] || 'Green Vacations';
  const suffix = (title: string) => (title.includes(siteName) ? title : `${title} | ${siteName}`);
  const notFound: PageMeta = { title: suffix('Page not found'), description: DEFAULT_DESCRIPTION, noindex: true, status: 404 };
  const fallback: PageMeta = { title: suffix(settings['tagline'] || 'Holidays, events and charters'), description: DEFAULT_DESCRIPTION, status: 200 };

  if (PRIVATE_PREFIX.test(path)) return { ...fallback, title: siteName, noindex: true };

  const cmsSlug = CMS_ROUTES[path];
  if (cmsSlug) {
    const page = await queryOne<{ title: string; seoTitle: string | null; seoDescription: string | null; heroImageUrl: string | null }>(
      db, `SELECT title, seo_title, seo_description, hero_image_url FROM cms_pages WHERE slug = ? AND status = 'published'`, [cmsSlug]);
    const jsonLd = path === '/'
      ? [{
          '@context': 'https://schema.org', '@type': 'TravelAgency', name: siteName, url: siteUrl('/'),
          telephone: settings['contactPhone'] || undefined, email: settings['contactEmail'] || undefined, address: settings['address'] || undefined,
          sameAs: ['instagramUrl', 'facebookUrl', 'twitterUrl', 'youtubeUrl', 'linkedinUrl'].map((key) => settings[key]).filter(Boolean),
        }]
      : [breadcrumbs([['Home', '/'], [page?.title ?? siteName, path]])];
    return {
      title: suffix(page?.seoTitle || (path === '/' ? fallback.title : page?.title) || siteName),
      description: page?.seoDescription || DEFAULT_DESCRIPTION,
      image: page?.heroImageUrl,
      jsonLd,
      status: 200,
    };
  }

  const [, section, slug, extra] = path.split('/');
  if (slug && !extra && section === 'destinations') {
    const row = await queryOne<{ name: string; country: string; shortDescription: string; imageUrl: string | null; seoTitle: string | null; seoDescription: string | null }>(
      db, 'SELECT name, country, short_description, image_url, seo_title, seo_description FROM destinations WHERE slug = ? AND is_active = 1', [slug]);
    if (!row) return notFound;
    return {
      title: suffix(row.seoTitle || `${row.name} holiday packages`),
      description: row.seoDescription || row.shortDescription,
      image: row.imageUrl,
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'TouristDestination', name: row.name, description: row.shortDescription, url: siteUrl(path), image: absolute(row.imageUrl) },
        breadcrumbs([['Home', '/'], ['Destinations', '/destinations'], [row.name, path]]),
      ],
      status: 200,
    };
  }
  if (slug && !extra && section === 'packages') {
    const row = await queryOne<{ title: string; shortDescription: string; heroImageUrl: string | null; seoTitle: string | null; seoDescription: string | null; price: number; discountPrice: number | null; rating: number; reviewCount: number; destinationName: string; destinationSlug: string }>(
      db,
      `SELECT p.title, p.short_description, p.hero_image_url, p.seo_title, p.seo_description, p.price, p.discount_price, p.rating, p.review_count,
              d.name AS destination_name, d.slug AS destination_slug
         FROM products p JOIN destinations d ON d.id = p.destination_id
        WHERE p.slug = ? AND p.status = 'published' AND d.is_active = 1`,
      [slug],
    );
    if (!row) return notFound;
    const showPrices = settings['showPrices'] !== 'false';
    return {
      title: suffix(row.seoTitle || row.title),
      description: row.seoDescription || row.shortDescription,
      image: row.heroImageUrl,
      jsonLd: [
        {
          '@context': 'https://schema.org', '@type': 'TouristTrip', name: row.title, description: row.shortDescription, url: siteUrl(path),
          image: absolute(row.heroImageUrl),
          offers: showPrices ? { '@type': 'Offer', price: row.discountPrice ?? row.price, priceCurrency: settings['currencyCode'] || 'INR', url: siteUrl(path) } : undefined,
          // Only real, approved reviews are ever reported.
          aggregateRating: row.reviewCount > 0 ? { '@type': 'AggregateRating', ratingValue: row.rating, reviewCount: row.reviewCount } : undefined,
        },
        breadcrumbs([['Home', '/'], ['Destinations', '/destinations'], [row.destinationName, `/destinations/${row.destinationSlug}`], [row.title, path]]),
      ],
      status: 200,
    };
  }
  if (slug && !extra && ['events', 'mice', 'charters'].includes(section ?? '') && !APP_ROUTES.test(path)) {
    const row = await queryOne<{ name: string; shortDescription: string; heroImageUrl: string | null; seoTitle: string | null; seoDescription: string | null }>(
      db, `SELECT name, short_description, hero_image_url, seo_title, seo_description FROM service_offerings WHERE slug = ? AND module = ? AND status = 'published'`, [slug, section]);
    if (!row) return notFound;
    return {
      title: suffix(row.seoTitle || row.name),
      description: row.seoDescription || row.shortDescription,
      image: row.heroImageUrl,
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'Service', name: row.name, description: row.shortDescription, url: siteUrl(path), provider: { '@type': 'TravelAgency', name: siteName } }],
      status: 200,
    };
  }
  if (slug && !extra && (section === 'collections' || section === 'pages')) {
    const row = section === 'collections'
      ? await queryOne<{ title: string; description: string | null }>(db, 'SELECT title, description FROM cms_collections WHERE slug = ? AND is_active = 1', [slug])
      : await queryOne<{ title: string; description: string | null }>(db, `SELECT title, seo_description AS description FROM cms_pages WHERE slug = ? AND status = 'published' AND slug <> 'home'`, [slug]);
    return row ? { title: suffix(row.title), description: row.description || DEFAULT_DESCRIPTION, status: 200 } : notFound;
  }
  return APP_ROUTES.test(path) ? fallback : notFound;
}

/** Writes the page's own metadata into the built index.html. Falls back to the file as built if anything fails. */
export async function renderPage(template: string, requestPath: string): Promise<{ html: string; status: number }> {
  const path = requestPath.length > 1 ? requestPath.replace(/\/+$/, '') : requestPath;
  try {
    const settings = await siteSettings.all();
    const meta = await resolve(path, settings);
    const image = absolute(meta.image);
    const tags = [
      `<meta name="description" content="${escapeHtml(meta.description)}">`,
      meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${escapeHtml(siteUrl(path))}">`,
      '<meta property="og:type" content="website">',
      `<meta property="og:site_name" content="${escapeHtml(settings['siteName'] || 'Green Vacations')}">`,
      `<meta property="og:title" content="${escapeHtml(meta.title)}">`,
      `<meta property="og:description" content="${escapeHtml(meta.description)}">`,
      `<meta property="og:url" content="${escapeHtml(siteUrl(path))}">`,
      image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
      `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
      // Data blocks are not executed; "<" is escaped so content cannot close the tag.
      ...(meta.jsonLd ?? []).map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`),
    ].filter(Boolean).join('');
    const html = template
      .replace(/<meta name="description"[^>]*>/i, '')
      .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(meta.title)}</title>`)
      .replace('</head>', () => `${tags}</head>`);
    return { html, status: meta.status };
  } catch (error) {
    logger.debug('Page metadata unavailable', { path, message: (error as Error).message });
    return { html: template, status: 200 };
  }
}
