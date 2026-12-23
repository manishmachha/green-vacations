import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { toJson } from '../../core/utils/sql';
import { ItineraryBody } from './itinerary.validator';

export interface ItinerarySummaryRow {
  id: number;
  productId: number;
  productTitle: string;
  productSlug: string;
  destinationName: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  isFeatured: boolean;
  dayCount: number;
  durationDays: number;
  updatedAt: string;
}

export interface ItineraryDayRow {
  id: number;
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[] | null;
  accommodation: string | null;
  imageUrl: string | null;
}

const SUMMARY_SELECT = `
  SELECT i.id, i.product_id, p.title AS product_title, p.slug AS product_slug, d.name AS destination_name,
         i.title, i.summary, COALESCE(i.image_url, p.hero_image_url) AS image_url, i.is_featured, i.updated_at,
         p.duration_days,
         (SELECT COUNT(*) FROM itinerary_days idy WHERE idy.itinerary_id = i.id) AS day_count
    FROM itineraries i
    JOIN products p ON p.id = i.product_id
    JOIN destinations d ON d.id = p.destination_id`;

export const itineraryRepository = {
  async list(filters: { search?: string; featured?: boolean; publicOnly: boolean }, page: PageRequest): Promise<{ rows: ItinerarySummaryRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.publicOnly) conditions.push(`p.status = 'published' AND d.is_active = 1`);
    if (filters.featured) conditions.push('i.is_featured = 1');
    if (filters.search) {
      conditions.push('(i.title LIKE ? OR p.title LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(
      db,
      `SELECT COUNT(*) AS total FROM itineraries i JOIN products p ON p.id = i.product_id JOIN destinations d ON d.id = p.destination_id ${where}`,
      params,
    );
    const rows = await db.query<ItinerarySummaryRow>(`${SUMMARY_SELECT} ${where} ORDER BY i.is_featured DESC, i.updated_at DESC LIMIT ? OFFSET ?`, [
      ...params,
      page.pageSize,
      page.offset,
    ]);
    return { rows, total: count?.total ?? 0 };
  },

  async findById(id: number): Promise<ItinerarySummaryRow | null> {
    return queryOne(db, `${SUMMARY_SELECT} WHERE i.id = ?`, [id]);
  },

  async listDays(itineraryId: number): Promise<ItineraryDayRow[]> {
    return db.query(
      'SELECT id, day_number, title, description, activities, accommodation, image_url FROM itinerary_days WHERE itinerary_id = ? ORDER BY day_number',
      [itineraryId],
    );
  },

  async findIdByProduct(productId: number): Promise<number | null> {
    const row = await queryOne<{ id: number }>(db, 'SELECT id FROM itineraries WHERE product_id = ?', [productId]);
    return row?.id ?? null;
  },

  /** Products for the admin dropdown, flagged when they already own an itinerary. */
  async productOptions(): Promise<{ id: number; title: string; itineraryId: number | null }[]> {
    return db.query(
      `SELECT p.id, p.title, (SELECT i.id FROM itineraries i WHERE i.product_id = p.id) AS itinerary_id
         FROM products p ORDER BY p.title`,
    );
  },

  async insert(body: ItineraryBody, executor: Executor): Promise<number> {
    const result = await executor.execute(
      'INSERT INTO itineraries (product_id, title, summary, image_url, is_featured) VALUES (?, ?, ?, ?, ?)',
      [body.productId, body.title, body.summary, body.imageUrl, Number(body.isFeatured)],
    );
    return result.insertId;
  },

  async update(id: number, body: ItineraryBody, executor: Executor): Promise<void> {
    await executor.execute('UPDATE itineraries SET product_id = ?, title = ?, summary = ?, image_url = ?, is_featured = ? WHERE id = ?', [
      body.productId,
      body.title,
      body.summary,
      body.imageUrl,
      Number(body.isFeatured),
      id,
    ]);
  },

  async replaceDays(itineraryId: number, days: ItineraryBody['days'], executor: Executor): Promise<void> {
    await executor.execute('DELETE FROM itinerary_days WHERE itinerary_id = ?', [itineraryId]);
    await executor.execute(
      'INSERT INTO itinerary_days (itinerary_id, day_number, title, description, activities, accommodation, image_url) VALUES ?',
      [days.map((day, index) => [itineraryId, index + 1, day.title, day.description, toJson(day.activities), day.accommodation, day.imageUrl])],
    );
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM itineraries WHERE id = ?', [id]);
  },
};
