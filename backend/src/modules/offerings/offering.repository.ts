import { toJson } from '../../core/utils/sql';
import { db, queryOne } from '../../database/connection';
import { OfferingBody, ShowcaseBody } from './offering.validator';

export type OfferingModule = 'events' | 'mice' | 'charters';

export interface OfferingRow {
  id: number;
  module: OfferingModule;
  name: string;
  slug: string;
  tagline: string | null;
  shortDescription: string;
  description: string | null;
  icon: string | null;
  heroImageUrl: string | null;
  /** A JSON string on MariaDB, already parsed on MySQL; the service normalises it. */
  highlights: unknown;
  status: 'draft' | 'published';
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ShowcaseRow {
  id: number;
  module: OfferingModule;
  offeringId: number | null;
  offeringName: string | null;
  offeringSlug: string | null;
  title: string;
  caption: string | null;
  imageUrl: string;
  location: string | null;
  sortOrder: number;
  isActive: boolean;
}

const OFFERING_COLUMNS = 'id, module, name, slug, tagline, short_description, description, icon, hero_image_url, highlights, status, is_featured, sort_order, seo_title, seo_description';
const SHOWCASE_SELECT = `
  SELECT s.id, s.module, s.offering_id, o.name AS offering_name, o.slug AS offering_slug, s.title, s.caption, s.image_url, s.location, s.sort_order, s.is_active
    FROM showcase_items s LEFT JOIN service_offerings o ON o.id = s.offering_id`;

export const offeringRepository = {
  // -- Service offerings --------------------------------------------------------
  async list(options: { module?: OfferingModule; publishedOnly: boolean; featured?: boolean }): Promise<OfferingRow[]> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (options.module) { conditions.push('module = ?'); params.push(options.module); }
    if (options.publishedOnly) conditions.push(`status = 'published'`);
    if (options.featured !== undefined) { conditions.push('is_featured = ?'); params.push(options.featured ? 1 : 0); }
    return db.query<OfferingRow>(`SELECT ${OFFERING_COLUMNS} FROM service_offerings WHERE ${conditions.join(' AND ')} ORDER BY module, sort_order, id`, params);
  },
  async findPublishedBySlug(slug: string): Promise<OfferingRow | null> {
    return queryOne(db, `SELECT ${OFFERING_COLUMNS} FROM service_offerings WHERE slug = ? AND status = 'published'`, [slug]);
  },
  async findById(id: number): Promise<OfferingRow | null> {
    return queryOne(db, `SELECT ${OFFERING_COLUMNS} FROM service_offerings WHERE id = ?`, [id]);
  },
  async insert(body: OfferingBody, slug: string): Promise<number> {
    const result = await db.execute(
      `INSERT INTO service_offerings (module, name, slug, tagline, short_description, description, icon, hero_image_url, highlights, status, is_featured, sort_order,
         seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [body.module, body.name, slug, body.tagline, body.shortDescription, body.description, body.icon, body.heroImageUrl, toJson(body.highlights),
       body.status, Number(body.isFeatured), body.sortOrder, body.seoTitle, body.seoDescription],
    );
    return result.insertId;
  },
  async update(id: number, body: OfferingBody, slug: string): Promise<void> {
    await db.execute(
      `UPDATE service_offerings SET module = ?, name = ?, slug = ?, tagline = ?, short_description = ?, description = ?, icon = ?, hero_image_url = ?,
         highlights = ?, status = ?, is_featured = ?, sort_order = ?, seo_title = ?, seo_description = ? WHERE id = ?`,
      [body.module, body.name, slug, body.tagline, body.shortDescription, body.description, body.icon, body.heroImageUrl, toJson(body.highlights),
       body.status, Number(body.isFeatured), body.sortOrder, body.seoTitle, body.seoDescription, id],
    );
  },
  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM service_offerings WHERE id = ?', [id]);
  },

  // -- Inspiration gallery ------------------------------------------------------
  async listShowcase(options: { module?: OfferingModule; offeringSlug?: string; activeOnly: boolean; limit?: number }): Promise<ShowcaseRow[]> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (options.module) { conditions.push('s.module = ?'); params.push(options.module); }
    if (options.offeringSlug) { conditions.push('o.slug = ?'); params.push(options.offeringSlug); }
    if (options.activeOnly) conditions.push('s.is_active = 1');
    return db.query<ShowcaseRow>(`${SHOWCASE_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY s.sort_order, s.id LIMIT ?`, [...params, options.limit ?? 200]);
  },
  async findShowcase(id: number): Promise<ShowcaseRow | null> {
    return queryOne(db, `${SHOWCASE_SELECT} WHERE s.id = ?`, [id]);
  },
  async insertShowcase(body: ShowcaseBody): Promise<number> {
    const result = await db.execute(
      'INSERT INTO showcase_items (module, offering_id, title, caption, image_url, location, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [body.module, body.offeringId, body.title, body.caption, body.imageUrl, body.location, body.sortOrder, Number(body.isActive)],
    );
    return result.insertId;
  },
  async updateShowcase(id: number, body: ShowcaseBody): Promise<void> {
    await db.execute(
      'UPDATE showcase_items SET module = ?, offering_id = ?, title = ?, caption = ?, image_url = ?, location = ?, sort_order = ?, is_active = ? WHERE id = ?',
      [body.module, body.offeringId, body.title, body.caption, body.imageUrl, body.location, body.sortOrder, Number(body.isActive), id],
    );
  },
  async removeShowcase(id: number): Promise<void> {
    await db.execute('DELETE FROM showcase_items WHERE id = ?', [id]);
  },
};
