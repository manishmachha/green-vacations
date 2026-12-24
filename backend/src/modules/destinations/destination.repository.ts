import { db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { DestinationBody } from './destination.validator';
import { DestinationDto, DestinationFilters, DestinationIndexDto } from './destination.types';

/** Package count, review average and starting price come from one grouped pass over published packages. */
const SELECT_WITH_COUNT = `
  SELECT d.id, d.name, d.slug, d.country, d.city, d.region, d.short_description, d.description, d.image_url, d.image_focal, d.best_time,
         d.sort_order, d.focus_rank, d.seo_title, d.seo_description, d.is_featured, d.is_trending, d.trending_rank, d.is_active, d.created_at, d.updated_at,
         COALESCE(s.product_count, 0) AS product_count, COALESCE(s.rating, 0) AS rating, COALESCE(s.review_count, 0) AS review_count, s.min_price
    FROM destinations d
    LEFT JOIN (
      SELECT destination_id, COUNT(*) AS product_count,
             ROUND(SUM(rating * review_count) / NULLIF(SUM(review_count), 0), 1) AS rating,
             CAST(SUM(review_count) AS UNSIGNED) AS review_count,
             MIN(LEAST(price, COALESCE(discount_price, price))) AS min_price
        FROM products WHERE status = 'published' GROUP BY destination_id
    ) s ON s.destination_id = d.id`;

export const destinationRepository = {
  async list(filters: DestinationFilters, page: PageRequest | null): Promise<{ rows: DestinationDto[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.activeOnly) conditions.push('d.is_active = 1');
    if (filters.search) {
      conditions.push('(d.name LIKE ? OR d.country LIKE ? OR d.city LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern, pattern);
    }
    if (filters.country) {
      conditions.push('d.country = ?');
      params.push(filters.country);
    }
    if (filters.region?.length) {
      conditions.push('d.region IN (?)');
      params.push(filters.region);
    }
    if (filters.ids?.length) {
      conditions.push('d.id IN (?)');
      params.push(filters.ids);
    }
    if (filters.featured) conditions.push('d.is_featured = 1');
    if (filters.trending) conditions.push('d.is_trending = 1');
    const where = `WHERE ${conditions.join(' AND ')}`;
    const order = filters.trending
      ? 'ORDER BY (d.trending_rank IS NULL), d.trending_rank, d.name'
      : 'ORDER BY d.sort_order, d.is_featured DESC, d.name';
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM destinations d ${where}`, params);
    const rows = await db.query<DestinationDto>(
      `${SELECT_WITH_COUNT} ${where} ${order} ${page ? 'LIMIT ? OFFSET ?' : ''}`,
      page ? [...params, page.pageSize, page.offset] : params,
    );
    return { rows, total: count?.total ?? 0 };
  },

  async findById(id: number): Promise<DestinationDto | null> {
    return queryOne(db, `${SELECT_WITH_COUNT} WHERE d.id = ?`, [id]);
  },

  async findActiveBySlug(slug: string): Promise<DestinationDto | null> {
    return queryOne(db, `${SELECT_WITH_COUNT} WHERE d.slug = ? AND d.is_active = 1`, [slug]);
  },

  /** Other destinations in the same country first, then the most popular ones. */
  async findSimilar(destination: DestinationDto, limit: number): Promise<DestinationDto[]> {
    return db.query<DestinationDto>(
      `${SELECT_WITH_COUNT} WHERE d.is_active = 1 AND d.id <> ?
         AND EXISTS (SELECT 1 FROM products p WHERE p.destination_id = d.id AND p.status = 'published')
       ORDER BY (d.country = ?) DESC, d.is_featured DESC, d.name LIMIT ?`,
      [destination.id, destination.country, limit],
    );
  },

  async insert(body: DestinationBody, slug: string): Promise<number> {
    const result = await db.execute(
      `INSERT INTO destinations (name, slug, country, city, short_description, description, image_url, is_featured, is_trending, trending_rank, is_active,
         region, image_focal, best_time, sort_order, focus_rank, seo_title, seo_description)
       VALUES (?)`,
      [[body.name, slug, body.country, body.city, body.shortDescription, body.description, body.imageUrl,
        Number(body.isFeatured), Number(body.isTrending), body.trendingRank, Number(body.isActive),
        body.region, body.imageFocal, body.bestTime, body.sortOrder, body.focusRank, body.seoTitle, body.seoDescription]],
    );
    return result.insertId;
  },

  async update(id: number, body: DestinationBody, slug: string): Promise<void> {
    await db.execute(
      `UPDATE destinations SET name = ?, slug = ?, country = ?, city = ?, short_description = ?, description = ?, image_url = ?,
              is_featured = ?, is_trending = ?, trending_rank = ?, is_active = ?, region = ?, image_focal = ?, best_time = ?,
              sort_order = ?, focus_rank = ?, seo_title = ?, seo_description = ? WHERE id = ?`,
      [body.name, slug, body.country, body.city, body.shortDescription, body.description, body.imageUrl,
       Number(body.isFeatured), Number(body.isTrending), body.trendingRank, Number(body.isActive),
       body.region, body.imageFocal, body.bestTime, body.sortOrder, body.focusRank, body.seoTitle, body.seoDescription, id],
    );
  },

  async countProducts(id: number): Promise<number> {
    const row = await queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM products WHERE destination_id = ?', [id]);
    return row?.total ?? 0;
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM destinations WHERE id = ?', [id]);
  },

  /** Every active destination in brief, for pickers, the season finder and the moving strip. */
  async listIndex(): Promise<DestinationIndexDto[]> {
    return db.query<DestinationIndexDto>(
      `SELECT d.id, d.name, d.slug, d.country, d.region, d.image_url, d.best_time, d.is_featured, d.is_trending, d.focus_rank,
              (SELECT COUNT(*) FROM products p WHERE p.destination_id = d.id AND p.status = 'published') AS product_count
         FROM destinations d WHERE d.is_active = 1
        ORDER BY (d.country = 'India') DESC, d.country, d.sort_order, d.name`,
    );
  },

  async listCountries(): Promise<string[]> {
    const rows = await db.query<{ country: string }>('SELECT DISTINCT country FROM destinations WHERE is_active = 1 ORDER BY country');
    return rows.map((row) => row.country);
  },
};
