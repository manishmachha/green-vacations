import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { toJson } from '../../core/utils/sql';
import {
  AdminProductDto,
  AdminProductFilters,
  ProductCardRow,
  ProductCategoryDto,
  ProductImageDto,
  ProductItineraryDto,
  ProductListFilters,
  ProductOfferDto,
  ProductStatus,
} from './product.types';

/**
 * Best currently-valid offer per product, with the discounted price it yields.
 * A product may sit in several offers; the cheapest result wins.
 */
const BEST_OFFER_SQL = `
  LEFT JOIN (
    SELECT ranked.product_id, ranked.offer_price, ranked.offer_title
      FROM (
        SELECT priced.product_id, priced.offer_price, priced.offer_title,
               ROW_NUMBER() OVER (PARTITION BY priced.product_id ORDER BY priced.offer_price ASC) AS rn
          FROM (
            SELECT op.product_id, o.title AS offer_title,
                   ROUND(CASE WHEN o.discount_type = 'percentage'
                              THEN pp.price * (1 - o.discount_value / 100)
                              ELSE GREATEST(pp.price - o.discount_value, 0) END, 2) AS offer_price
              FROM offer_products op
              JOIN offers o ON o.id = op.offer_id
              JOIN products pp ON pp.id = op.product_id
             WHERE o.is_active = 1 AND UTC_DATE() BETWEEN o.start_date AND o.end_date
          ) priced
      ) ranked
     WHERE ranked.rn = 1
  ) bo ON bo.product_id = p.id`;

/** The price a customer actually pays: the lowest of list price, own discount and best offer. */
const FINAL_PRICE_SQL = 'ROUND(LEAST(p.price, COALESCE(p.discount_price, p.price), COALESCE(bo.offer_price, p.price)), 2)';

const CARD_COLUMNS = `
  p.id, p.title, p.slug, p.short_description, p.hero_image_url, p.image_focal, p.duration_days, p.duration_nights,
  p.price, ${FINAL_PRICE_SQL} AS final_price, bo.offer_title, p.rating, p.review_count, p.holiday_type, p.adventure_level,
  p.tour_type, p.is_featured, p.is_trending, p.status, p.view_count, p.created_at, p.updated_at,
  d.name AS destination_name, d.slug AS destination_slug, d.country, d.city`;

const CARD_FROM = `
  FROM products p
  JOIN destinations d ON d.id = p.destination_id
  ${BEST_OFFER_SQL}`;

const SORT_SQL: Record<string, string> = {
  recommended: 'p.is_recommended DESC, p.is_featured DESC, p.view_count DESC, p.id DESC',
  popularity: 'p.view_count DESC, p.id DESC',
  trending: 'p.is_trending DESC, (p.trending_rank IS NULL) ASC, p.trending_rank ASC, p.view_count DESC',
  price_asc: 'final_price ASC, p.id DESC',
  price_desc: 'final_price DESC, p.id DESC',
  newest: 'COALESCE(p.published_at, p.created_at) DESC, p.id DESC',
  rating: 'p.rating DESC, p.review_count DESC, p.view_count DESC, p.id DESC',
  duration: 'p.duration_days ASC, p.id DESC',
};

/**
 * Focus places first, one package from each in turn so the opening screen shows all of them,
 * then everything else in the usual recommended order.
 */
const FOCUS_FIRST_SQL = `(d.focus_rank IS NULL),
  IF(d.focus_rank IS NULL, 0, ROW_NUMBER() OVER (PARTITION BY p.destination_id ORDER BY p.is_recommended DESC, p.is_featured DESC, p.view_count DESC, p.id)),
  d.focus_rank, ${SORT_SQL['recommended']}`;

const ADMIN_SORT_SQL: Record<string, string> = {
  updated: 'p.updated_at DESC',
  created: 'p.created_at DESC',
  title: 'p.title ASC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  status: 'p.status ASC, p.updated_at DESC',
};

interface WhereClause {
  sql: string;
  params: unknown[];
}

function buildPublicWhere(filters: ProductListFilters): WhereClause {
  const conditions = [`p.status = 'published'`, 'd.is_active = 1'];
  const params: unknown[] = [];

  if (filters.search) {
    // Every word must match at least one searchable field.
    for (const term of filters.search.split(/\s+/).filter(Boolean).slice(0, 6)) {
      const pattern = likePattern(term);
      conditions.push(`(p.title LIKE ? OR p.short_description LIKE ? OR d.name LIKE ? OR d.country LIKE ? OR d.city LIKE ?
        OR EXISTS (SELECT 1 FROM product_categories spc JOIN categories sc ON sc.id = spc.category_id
                    WHERE spc.product_id = p.id AND sc.name LIKE ?))`);
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }
  }
  if (filters.destination?.length) {
    conditions.push('d.slug IN (?)');
    params.push(filters.destination);
  }
  if (filters.country) {
    conditions.push('d.country = ?');
    params.push(filters.country);
  }
  if (filters.region?.length) {
    conditions.push('d.region IN (?)');
    params.push(filters.region);
  }
  if (filters.city) {
    conditions.push('d.city = ?');
    params.push(filters.city);
  }
  if (filters.minPrice !== undefined) {
    conditions.push(`${FINAL_PRICE_SQL} >= ?`);
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(`${FINAL_PRICE_SQL} <= ?`);
    params.push(filters.maxPrice);
  }
  if (filters.minDays !== undefined) {
    conditions.push('p.duration_days >= ?');
    params.push(filters.minDays);
  }
  if (filters.maxDays !== undefined) {
    conditions.push('p.duration_days <= ?');
    params.push(filters.maxDays);
  }
  for (const [slugs, type] of [
    [filters.category, 'category'],
    [filters.theme, 'theme'],
    [filters.style, 'style'],
  ] as const) {
    if (slugs?.length) {
      conditions.push(`EXISTS (SELECT 1 FROM product_categories fpc JOIN categories fc ON fc.id = fpc.category_id
                                WHERE fpc.product_id = p.id AND fc.type = ? AND fc.slug IN (?) AND fc.is_active = 1)`);
      params.push(type, slugs);
    }
  }
  if (filters.holidayType?.length) {
    conditions.push('p.holiday_type IN (?)');
    params.push(filters.holidayType);
  }
  if (filters.adventureLevel?.length) {
    conditions.push('p.adventure_level IN (?)');
    params.push(filters.adventureLevel);
  }
  if (filters.tourType?.length) {
    conditions.push('p.tour_type IN (?)');
    params.push(filters.tourType);
  }
  if (filters.hasOffer) {
    conditions.push('(bo.offer_price IS NOT NULL OR p.discount_price IS NOT NULL)');
  }
  if (filters.featured) {
    conditions.push('p.is_featured = 1');
  }
  if (filters.trending) {
    conditions.push('p.is_trending = 1');
  }
  return { sql: `WHERE ${conditions.join(' AND ')}`, params };
}

function buildAdminWhere(filters: AdminProductFilters): WhereClause {
  const conditions: string[] = ['1 = 1'];
  const params: unknown[] = [];
  if (filters.search) {
    conditions.push('(p.title LIKE ? OR p.slug LIKE ? OR d.name LIKE ?)');
    const pattern = likePattern(filters.search);
    params.push(pattern, pattern, pattern);
  }
  if (filters.status) {
    conditions.push('p.status = ?');
    params.push(filters.status);
  }
  if (filters.destinationId) {
    conditions.push('p.destination_id = ?');
    params.push(filters.destinationId);
  }
  if (filters.ids?.length) {
    conditions.push('p.id IN (?)');
    params.push(filters.ids);
  }
  if (filters.categoryId) {
    conditions.push('EXISTS (SELECT 1 FROM product_categories apc WHERE apc.product_id = p.id AND apc.category_id = ?)');
    params.push(filters.categoryId);
  }
  return { sql: `WHERE ${conditions.join(' AND ')}`, params };
}

/** Fields written to the products table (shared by create and update). */
export interface ProductWriteData {
  title: string;
  slug: string;
  destinationId: number;
  shortDescription: string;
  description: string;
  durationDays: number;
  durationNights: number;
  price: number;
  discountPrice: number | null;
  holidayType: string;
  adventureLevel: string;
  tourType: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  accommodation: string | null;
  travelInfo: string | null;
  heroImageUrl: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  isTrending: boolean;
  trendingRank: number | null;
  isRecommended: boolean;
  imageFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

const WRITE_COLUMNS = `title = ?, slug = ?, destination_id = ?, short_description = ?, description = ?,
  duration_days = ?, duration_nights = ?, price = ?, discount_price = ?, holiday_type = ?, adventure_level = ?,
  tour_type = ?, highlights = ?, inclusions = ?, exclusions = ?, accommodation = ?, travel_info = ?,
  hero_image_url = ?, status = ?, is_featured = ?, is_trending = ?, trending_rank = ?, is_recommended = ?,
  image_focal = ?, seo_title = ?, seo_description = ?`;

function writeValues(data: ProductWriteData): unknown[] {
  return [
    data.title, data.slug, data.destinationId, data.shortDescription, data.description,
    data.durationDays, data.durationNights, data.price, data.discountPrice, data.holidayType, data.adventureLevel,
    data.tourType, toJson(data.highlights), toJson(data.inclusions), toJson(data.exclusions), data.accommodation,
    data.travelInfo, data.heroImageUrl, data.status, Number(data.isFeatured), Number(data.isTrending),
    data.trendingRank, Number(data.isRecommended), data.imageFocal, data.seoTitle, data.seoDescription,
  ];
}

/** All SQL for products and their direct child tables. */
export const productRepository = {
  async findPublished(filters: ProductListFilters, page: PageRequest): Promise<{ rows: ProductCardRow[]; total: number }> {
    const where = buildPublicWhere(filters);
    const sort = SORT_SQL[filters.sort] ? filters.sort : 'recommended';
    const orderBy = filters.focusFirst && sort === 'recommended' ? FOCUS_FIRST_SQL : SORT_SQL[sort];
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total ${CARD_FROM} ${where.sql}`, where.params);
    const rows = await db.query<ProductCardRow>(
      `SELECT ${CARD_COLUMNS} ${CARD_FROM} ${where.sql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...where.params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },

  /** Cards for an explicit id list, preserving the order of `ids`. Only published products. */
  async findPublishedByIds(ids: number[]): Promise<ProductCardRow[]> {
    if (ids.length === 0) return [];
    const rows = await db.query<ProductCardRow>(
      `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE p.id IN (?) AND p.status = 'published' AND d.is_active = 1`,
      [ids],
    );
    const position = new Map(ids.map((id, index) => [id, index]));
    return rows.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
  },

  async findPublishedBySlug(slug: string): Promise<(ProductCardRow & Record<string, any>) | null> {
    return queryOne(
      db,
      `SELECT ${CARD_COLUMNS}, p.description, p.highlights, p.inclusions, p.exclusions, p.accommodation, p.travel_info, p.seo_title, p.seo_description,
              d.id AS destination_id, d.image_url AS destination_image_url
         ${CARD_FROM}
        WHERE p.slug = ? AND p.status = 'published' AND d.is_active = 1`,
      [slug],
    );
  },

  async findRelated(productId: number, destinationId: number, categoryIds: number[], limit: number): Promise<ProductCardRow[]> {
    const categoryMatch = categoryIds.length
      ? `OR EXISTS (SELECT 1 FROM product_categories rpc WHERE rpc.product_id = p.id AND rpc.category_id IN (?))`
      : '';
    const params: unknown[] = [productId, destinationId];
    if (categoryIds.length) params.push(categoryIds);
    params.push(limit);
    return db.query<ProductCardRow>(
      `SELECT ${CARD_COLUMNS} ${CARD_FROM}
        WHERE p.status = 'published' AND d.is_active = 1 AND p.id <> ? AND (p.destination_id = ? ${categoryMatch})
        ORDER BY (p.destination_id = ${Number(destinationId)}) DESC, p.view_count DESC LIMIT ?`,
      params,
    );
  },

  /** Products matching the user's interests, best matches first. */
  async findPersonalised(
    interests: { destinationIds: number[]; categoryIds: number[]; excludeIds: number[] },
    limit: number,
  ): Promise<ProductCardRow[]> {
    const matchParts: string[] = [];
    const scoreParts: string[] = [];
    const matchParams: unknown[] = [];
    const scoreParams: unknown[] = [];
    if (interests.destinationIds.length) {
      matchParts.push('p.destination_id IN (?)');
      matchParams.push(interests.destinationIds);
      scoreParts.push('(p.destination_id IN (?)) * 2');
      scoreParams.push(interests.destinationIds);
    }
    if (interests.categoryIds.length) {
      const categoryExists = `(SELECT COUNT(*) FROM product_categories ipc WHERE ipc.product_id = p.id AND ipc.category_id IN (?))`;
      matchParts.push(`${categoryExists} > 0`);
      matchParams.push(interests.categoryIds);
      scoreParts.push(categoryExists);
      scoreParams.push(interests.categoryIds);
    }
    if (matchParts.length === 0) return [];
    const exclusion = interests.excludeIds.length ? 'AND p.id NOT IN (?)' : '';
    const params = [...scoreParams, ...matchParams, ...(interests.excludeIds.length ? [interests.excludeIds] : []), limit];
    return db.query<ProductCardRow>(
      `SELECT ${CARD_COLUMNS}, (${scoreParts.join(' + ')}) AS match_score ${CARD_FROM}
        WHERE p.status = 'published' AND d.is_active = 1 AND (${matchParts.join(' OR ')}) ${exclusion}
        ORDER BY match_score DESC, p.is_recommended DESC, p.view_count DESC LIMIT ?`,
      params,
    );
  },

  async findInterestIds(productIds: number[]): Promise<{ destinationIds: number[]; categoryIds: number[] }> {
    if (productIds.length === 0) return { destinationIds: [], categoryIds: [] };
    const destinations = await db.query<{ destinationId: number }>(
      'SELECT DISTINCT destination_id FROM products WHERE id IN (?)',
      [productIds],
    );
    const categories = await db.query<{ categoryId: number }>(
      'SELECT category_id, COUNT(*) AS hits FROM product_categories WHERE product_id IN (?) GROUP BY category_id ORDER BY hits DESC LIMIT 6',
      [productIds],
    );
    return {
      destinationIds: destinations.map((row) => row.destinationId),
      categoryIds: categories.map((row) => row.categoryId),
    };
  },

  async incrementViews(id: number): Promise<void> {
    await db.execute('UPDATE products SET view_count = view_count + 1 WHERE id = ?', [id]);
  },

  async listImages(productId: number): Promise<ProductImageDto[]> {
    return db.query('SELECT id, url, alt_text, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order, id', [productId]);
  },

  async listCategories(productId: number): Promise<ProductCategoryDto[]> {
    return db.query(
      `SELECT c.id, c.name, c.slug, c.type FROM product_categories pc JOIN categories c ON c.id = pc.category_id
        WHERE pc.product_id = ? AND c.is_active = 1 ORDER BY c.type, c.sort_order, c.name`,
      [productId],
    );
  },

  async listCategoryIds(productId: number): Promise<number[]> {
    const rows = await db.query<{ categoryId: number }>('SELECT category_id FROM product_categories WHERE product_id = ?', [productId]);
    return rows.map((row) => row.categoryId);
  },

  async listActiveOffers(productId: number): Promise<ProductOfferDto[]> {
    return db.query(
      `SELECT o.id, o.title, o.slug, o.discount_type, o.discount_value, o.end_date
         FROM offer_products op JOIN offers o ON o.id = op.offer_id
        WHERE op.product_id = ? AND o.is_active = 1 AND UTC_DATE() BETWEEN o.start_date AND o.end_date
        ORDER BY o.end_date`,
      [productId],
    );
  },

  async findItinerary(productId: number): Promise<ProductItineraryDto | null> {
    const itinerary = await queryOne<Omit<ProductItineraryDto, 'days'>>(
      db,
      'SELECT id, title, summary, image_url FROM itineraries WHERE product_id = ?',
      [productId],
    );
    if (!itinerary) return null;
    const days = await db.query<ProductItineraryDto['days'][number]>(
      `SELECT id, day_number, title, description, activities, accommodation, image_url
         FROM itinerary_days WHERE itinerary_id = ? ORDER BY day_number`,
      [itinerary.id],
    );
    return { ...itinerary, days: days.map((day) => ({ ...day, activities: day.activities ?? [] })) };
  },

  async findFilterOptions() {
    const [prices] = await db.query<{ minPrice: number | null; maxPrice: number | null; maxDays: number | null }>(
      `SELECT FLOOR(MIN(${FINAL_PRICE_SQL})) AS min_price, CEIL(MAX(p.price)) AS max_price, MAX(p.duration_days) AS max_days
         ${CARD_FROM} WHERE p.status = 'published' AND d.is_active = 1`,
    );
    const locations = await db.query<{ country: string; city: string | null }>(
      `SELECT DISTINCT d.country, d.city FROM destinations d
        WHERE d.is_active = 1 AND EXISTS (SELECT 1 FROM products p WHERE p.destination_id = d.id AND p.status = 'published')
        ORDER BY d.country, d.city`,
    );
    return { prices, locations };
  },

  // -- Admin ---------------------------------------------------------------
  async adminList(filters: AdminProductFilters, page: PageRequest): Promise<{ rows: ProductCardRow[]; total: number }> {
    const where = buildAdminWhere(filters);
    const orderBy = ADMIN_SORT_SQL[filters.sort] ?? ADMIN_SORT_SQL['updated'];
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total ${CARD_FROM} ${where.sql}`, where.params);
    const rows = await db.query<ProductCardRow>(
      `SELECT ${CARD_COLUMNS} ${CARD_FROM} ${where.sql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...where.params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },

  async adminFindById(id: number): Promise<(AdminProductDto & Record<string, any>) | null> {
    return queryOne(
      db,
      `SELECT ${CARD_COLUMNS}, p.description, p.highlights, p.inclusions, p.exclusions, p.accommodation, p.travel_info,
              p.destination_id, p.discount_price, p.is_recommended, p.trending_rank, p.published_at, p.seo_title, p.seo_description
         ${CARD_FROM} WHERE p.id = ?`,
      [id],
    );
  },

  async insert(data: ProductWriteData, executor: Executor): Promise<number> {
    const result = await executor.execute(
      `INSERT INTO products SET ${WRITE_COLUMNS}, published_at = ${data.status === 'published' ? 'UTC_TIMESTAMP()' : 'NULL'}`,
      writeValues(data),
    );
    return result.insertId;
  },

  async update(id: number, data: ProductWriteData, executor: Executor): Promise<void> {
    // published_at records the first time a product went live.
    await executor.execute(
      `UPDATE products SET ${WRITE_COLUMNS},
         published_at = CASE WHEN ? = 'published' AND published_at IS NULL THEN UTC_TIMESTAMP() ELSE published_at END
       WHERE id = ?`,
      [...writeValues(data), data.status, id],
    );
  },

  async replaceCategories(productId: number, categoryIds: number[], executor: Executor): Promise<void> {
    await executor.execute('DELETE FROM product_categories WHERE product_id = ?', [productId]);
    if (categoryIds.length) {
      await executor.execute('INSERT INTO product_categories (product_id, category_id) VALUES ?', [
        categoryIds.map((categoryId) => [productId, categoryId]),
      ]);
    }
  },

  async replaceImages(productId: number, images: ProductImageDto[], executor: Executor): Promise<void> {
    await executor.execute('DELETE FROM product_images WHERE product_id = ?', [productId]);
    if (images.length) {
      await executor.execute('INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES ?', [
        images.map((image, index) => [productId, image.url, image.altText, index]),
      ]);
    }
  },

  async setStatus(id: number, status: ProductStatus): Promise<void> {
    await db.execute(
      `UPDATE products SET status = ?, published_at = CASE WHEN ? = 'published' AND published_at IS NULL THEN UTC_TIMESTAMP() ELSE published_at END WHERE id = ?`,
      [status, status, id],
    );
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM products WHERE id = ?', [id]);
  },

  async countByStatus(): Promise<{ status: ProductStatus; total: number }[]> {
    return db.query('SELECT status, COUNT(*) AS total FROM products GROUP BY status');
  },

  async countCategoryIds(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const row = await queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM categories WHERE id IN (?)', [ids]);
    return row?.total ?? 0;
  },

  async destinationExists(id: number): Promise<boolean> {
    return (await queryOne(db, 'SELECT id FROM destinations WHERE id = ?', [id])) !== null;
  },
};
