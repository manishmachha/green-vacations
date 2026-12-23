import { db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';

export interface ReviewRow {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  title: string | null;
  comment: string;
  status: 'pending' | 'published' | 'hidden' | 'rejected';
  isFeatured?: boolean;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  productTitle?: string;
  productSlug?: string;
  destinationName?: string;
}

/** Reviewer names are shown as "First L." to protect privacy. */
const AUTHOR = `CONCAT(u.first_name, ' ', LEFT(u.last_name, 1), '.')`;

const SELECT = `
  SELECT r.id, r.product_id, r.user_id, r.rating, r.title, r.comment, r.status, r.is_featured, ${AUTHOR} AS author_name,
         r.created_at, r.updated_at, p.title AS product_title, p.slug AS product_slug
    FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id`;

export const reviewRepository = {
  async listPublished(productId: number, page: PageRequest): Promise<{ rows: ReviewRow[]; total: number }> {
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM reviews WHERE product_id = ? AND status = 'published'`, [productId]);
    const rows = await db.query<ReviewRow>(`${SELECT} WHERE r.product_id = ? AND r.status = 'published' ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`, [productId, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  /** Approved reviews an administrator chose to show on the home page. Nothing is shown until one is chosen. */
  async listFeatured(limit: number): Promise<ReviewRow[]> {
    return db.query<ReviewRow>(
      `SELECT r.id, r.rating, r.title, r.comment, r.created_at, ${AUTHOR} AS author_name, p.title AS product_title, p.slug AS product_slug,
              d.name AS destination_name
         FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id JOIN destinations d ON d.id = p.destination_id
        WHERE r.status = 'published' AND r.is_featured = 1 AND p.status = 'published'
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT ?`,
      [limit],
    );
  },

  async overall(): Promise<{ average: number; count: number }> {
    const row = await queryOne<{ average: number | null; count: number }>(db, `SELECT ROUND(AVG(rating), 1) AS average, COUNT(*) AS count FROM reviews WHERE status = 'published'`);
    return { average: Number(row?.average ?? 0), count: row?.count ?? 0 };
  },

  async distribution(productId: number): Promise<{ rating: number; total: number }[]> {
    return db.query(`SELECT rating, COUNT(*) AS total FROM reviews WHERE product_id = ? AND status = 'published' GROUP BY rating`, [productId]);
  },

  async findMine(productId: number, userId: number): Promise<ReviewRow | null> {
    return queryOne(db, `${SELECT} WHERE r.product_id = ? AND r.user_id = ?`, [productId, userId]);
  },

  async findById(id: number): Promise<ReviewRow | null> {
    return queryOne(db, `${SELECT} WHERE r.id = ?`, [id]);
  },

  async upsert(productId: number, userId: number, data: { rating: number; title: string | null; comment: string }): Promise<void> {
    await db.execute(
      `INSERT INTO reviews (product_id, user_id, rating, title, comment) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), title = VALUES(title), comment = VALUES(comment), status = 'pending', is_featured = 0`,
      [productId, userId, data.rating, data.title, data.comment],
    );
  },

  async removeMine(productId: number, userId: number): Promise<void> {
    await db.execute('DELETE FROM reviews WHERE product_id = ? AND user_id = ?', [productId, userId]);
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM reviews WHERE id = ?', [id]);
  },

  async setStatus(id: number, status: string): Promise<void> {
    // Only an approved review can stay featured.
    await db.execute(`UPDATE reviews SET status = ?, is_featured = IF(? = 'published', is_featured, 0) WHERE id = ?`, [status, status, id]);
  },

  async setFeatured(id: number, featured: boolean): Promise<void> {
    await db.execute('UPDATE reviews SET is_featured = ? WHERE id = ?', [Number(featured), id]);
  },

  /** Keeps the denormalised rating shown on cards in step with published reviews. */
  async refreshProductAggregates(productId: number): Promise<void> {
    await db.execute(
      `UPDATE products p SET
         p.rating = COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'published'), 0),
         p.review_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'published')
       WHERE p.id = ?`,
      [productId],
    );
  },

  async adminList(filters: { search?: string; status?: string; rating?: number }, page: PageRequest): Promise<{ rows: ReviewRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('(r.comment LIKE ? OR r.title LIKE ? OR p.title LIKE ? OR u.email LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern, pattern, pattern);
    }
    if (filters.status) { conditions.push('r.status = ?'); params.push(filters.status); }
    if (filters.rating) { conditions.push('r.rating = ?'); params.push(filters.rating); }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id ${where}`, params);
    const rows = await db.query<ReviewRow>(`${SELECT} ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },
};
