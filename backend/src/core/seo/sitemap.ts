import { Request, Response } from 'express';
import { env } from '../../config/env';
import { db } from '../../database/connection';
import { logger } from '../utils/logger';
import { escapeHtml } from '../notifications/template';

const STATIC_PATHS = ['/', '/holidays', '/destinations', '/events', '/mice', '/charters', '/plan-my-trip', '/gallery', '/offers', '/about', '/contact', '/privacy-policy', '/terms'];

export const siteUrl = (path = ''): string => `${env.appUrl.replace(/\/+$/, '')}${path}`;

export function robotsHandler(_req: Request, res: Response): void {
  res.type('text').send(['User-agent: *', 'Disallow: /admin', 'Disallow: /account', 'Disallow: /auth', 'Disallow: /book/', 'Disallow: /api/', 'Allow: /api/v1/media/', '', `Sitemap: ${siteUrl('/sitemap.xml')}`, ''].join('\n'));
}

export async function sitemapHandler(_req: Request, res: Response): Promise<void> {
  let entries: { path: string; updatedAt?: string }[] = STATIC_PATHS.map((path) => ({ path }));
  try {
    const rows = await db.query<{ path: string; updatedAt: string }>(
      `SELECT CONCAT('/destinations/', slug) AS path, updated_at FROM destinations WHERE is_active = 1
       UNION ALL SELECT CONCAT('/packages/', p.slug), p.updated_at FROM products p JOIN destinations d ON d.id = p.destination_id AND d.is_active = 1 WHERE p.status = 'published'
       UNION ALL SELECT CONCAT('/', module, '/', slug), updated_at FROM service_offerings WHERE status = 'published'
       UNION ALL SELECT CONCAT('/collections/', slug), updated_at FROM cms_collections WHERE is_active = 1`,
    );
    entries = entries.concat(rows);
  } catch (error) {
    logger.debug('Sitemap built without catalogue entries', { message: (error as Error).message });
  }
  const urls = entries
    .map(({ path, updatedAt }) => `  <url><loc>${escapeHtml(siteUrl(path))}</loc>${updatedAt ? `<lastmod>${new Date(updatedAt).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`)
    .join('\n');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
