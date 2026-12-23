import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { OfferBody } from './offer.validator';

export interface OfferRow {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isFeatured: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

const SELECT = `
  SELECT o.id, o.title, o.slug, o.description, o.banner_url, o.discount_type, o.discount_value, o.start_date, o.end_date,
         o.is_active, o.is_featured, o.created_at, o.updated_at,
         (SELECT COUNT(*) FROM offer_products op JOIN products p ON p.id = op.product_id
           WHERE op.offer_id = o.id AND p.status = 'published') AS product_count
    FROM offers o`;

const VALID_NOW = 'o.is_active = 1 AND UTC_DATE() BETWEEN o.start_date AND o.end_date';

export const offerRepository = {
  /** Offers that are active today, newest deals first. */
  async listActive(limit: number, featuredOnly = false): Promise<OfferRow[]> {
    return db.query<OfferRow>(`${SELECT} WHERE ${VALID_NOW} ${featuredOnly ? 'AND o.is_featured = 1' : ''} ORDER BY o.is_featured DESC, o.end_date ASC LIMIT ?`, [limit]);
  },

  async findActiveBySlug(slug: string): Promise<OfferRow | null> {
    return queryOne(db, `${SELECT} WHERE o.slug = ? AND ${VALID_NOW}`, [slug]);
  },

  async list(filters: { search?: string; status?: string; featured?: boolean }, page: PageRequest): Promise<{ rows: OfferRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('o.title LIKE ?');
      params.push(likePattern(filters.search));
    }
    if (filters.featured) conditions.push('o.is_featured = 1');
    switch (filters.status) {
      case 'active': conditions.push(VALID_NOW); break;
      case 'scheduled': conditions.push('o.is_active = 1 AND o.start_date > UTC_DATE()'); break;
      case 'expired': conditions.push('o.is_active = 1 AND o.end_date < UTC_DATE()'); break;
      case 'inactive': conditions.push('o.is_active = 0'); break;
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM offers o ${where}`, params);
    const rows = await db.query<OfferRow>(`${SELECT} ${where} ORDER BY o.start_date DESC, o.id DESC LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  async findById(id: number): Promise<OfferRow | null> {
    return queryOne(db, `${SELECT} WHERE o.id = ?`, [id]);
  },

  async listProductIds(offerId: number): Promise<number[]> {
    const rows = await db.query<{ productId: number }>('SELECT product_id FROM offer_products WHERE offer_id = ?', [offerId]);
    return rows.map((row) => row.productId);
  },

  async listPublishedProductIds(offerId: number): Promise<number[]> {
    const rows = await db.query<{ productId: number }>(
      `SELECT op.product_id FROM offer_products op JOIN products p ON p.id = op.product_id
        WHERE op.offer_id = ? AND p.status = 'published' ORDER BY p.view_count DESC`,
      [offerId],
    );
    return rows.map((row) => row.productId);
  },

  async insert(body: OfferBody, slug: string, executor: Executor): Promise<number> {
    const result = await executor.execute(
      `INSERT INTO offers (title, slug, description, banner_url, discount_type, discount_value, start_date, end_date, is_active, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [body.title, slug, body.description, body.bannerUrl, body.discountType, body.discountValue, body.startDate, body.endDate, Number(body.isActive), Number(body.isFeatured)],
    );
    return result.insertId;
  },

  async update(id: number, body: OfferBody, slug: string, executor: Executor): Promise<void> {
    await executor.execute(
      `UPDATE offers SET title = ?, slug = ?, description = ?, banner_url = ?, discount_type = ?, discount_value = ?,
              start_date = ?, end_date = ?, is_active = ?, is_featured = ? WHERE id = ?`,
      [body.title, slug, body.description, body.bannerUrl, body.discountType, body.discountValue, body.startDate, body.endDate, Number(body.isActive), Number(body.isFeatured), id],
    );
  },

  async setActive(id: number, isActive: boolean): Promise<void> {
    await db.execute('UPDATE offers SET is_active = ? WHERE id = ?', [Number(isActive), id]);
  },

  async replaceProducts(offerId: number, productIds: number[], executor: Executor): Promise<void> {
    await executor.execute('DELETE FROM offer_products WHERE offer_id = ?', [offerId]);
    if (productIds.length) {
      await executor.execute('INSERT INTO offer_products (offer_id, product_id) VALUES ?', [productIds.map((productId) => [offerId, productId])]);
    }
  },

  async countExistingProducts(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const row = await queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM products WHERE id IN (?)', [ids]);
    return row?.total ?? 0;
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM offers WHERE id = ?', [id]);
  },

  async countActive(): Promise<number> {
    const row = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM offers o WHERE ${VALID_NOW}`);
    return row?.total ?? 0;
  },
};
