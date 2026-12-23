import { db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { CategoryBody } from './category.validator';
import { CategoryDto, CategoryFilters } from './category.types';

/** Product count only includes published products so public numbers stay truthful. */
const SELECT_WITH_COUNT = `
  SELECT c.id, c.type, c.name, c.slug, c.description, c.image_url, c.sort_order, c.is_active, c.created_at, c.updated_at,
         (SELECT COUNT(*) FROM product_categories pc JOIN products p ON p.id = pc.product_id
           WHERE pc.category_id = c.id AND p.status = 'published') AS product_count
    FROM categories c`;

export const categoryRepository = {
  async list(filters: CategoryFilters, page?: PageRequest): Promise<{ rows: CategoryDto[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.activeOnly) conditions.push('c.is_active = 1');
    if (filters.type) {
      conditions.push('c.type = ?');
      params.push(filters.type);
    }
    if (filters.search) {
      conditions.push('c.name LIKE ?');
      params.push(likePattern(filters.search));
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM categories c ${where}`, params);
    const paging = page ? 'LIMIT ? OFFSET ?' : '';
    const rows = await db.query<CategoryDto>(
      `${SELECT_WITH_COUNT} ${where} ORDER BY c.type, c.sort_order, c.name ${paging}`,
      page ? [...params, page.pageSize, page.offset] : params,
    );
    return { rows, total: count?.total ?? 0 };
  },

  async findById(id: number): Promise<CategoryDto | null> {
    return queryOne(db, `${SELECT_WITH_COUNT} WHERE c.id = ?`, [id]);
  },

  async findActiveBySlug(slug: string): Promise<CategoryDto | null> {
    return queryOne(db, `${SELECT_WITH_COUNT} WHERE c.slug = ? AND c.is_active = 1`, [slug]);
  },

  async insert(body: CategoryBody, slug: string): Promise<number> {
    const result = await db.execute(
      'INSERT INTO categories (type, name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [body.type, body.name, slug, body.description, body.imageUrl, body.sortOrder, Number(body.isActive)],
    );
    return result.insertId;
  },

  async update(id: number, body: CategoryBody, slug: string): Promise<void> {
    await db.execute(
      'UPDATE categories SET type = ?, name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
      [body.type, body.name, slug, body.description, body.imageUrl, body.sortOrder, Number(body.isActive), id],
    );
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM categories WHERE id = ?', [id]);
  },
};
