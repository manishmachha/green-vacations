import { db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { GalleryCategoryBody, GalleryItemBody } from './gallery.validator';

export interface GalleryItemRow {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  destinationId: number | null;
  destinationName: string | null;
  destinationSlug: string | null;
  title: string;
  caption: string | null;
  altText: string;
  credit: string | null;
  sourceUrl: string | null;
  imageUrl: string;
  orientation: 'landscape' | 'portrait' | 'square';
  sortOrder: number;
  isActive: boolean;
}

export interface GalleryCategoryRow {
  id: number;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  itemCount: number;
}

const FROM = `
    FROM gallery_items g
    LEFT JOIN gallery_categories c ON c.id = g.category_id
    LEFT JOIN destinations d ON d.id = g.destination_id`;
const SELECT = `
  SELECT g.id, g.category_id, c.name AS category_name, c.slug AS category_slug, g.destination_id, d.name AS destination_name,
         d.slug AS destination_slug, g.title, g.caption, g.alt_text, g.credit, g.source_url, g.image_url, g.orientation, g.sort_order, g.is_active
  ${FROM}`;

export interface GalleryFilters {
  activeOnly: boolean;
  category?: string;
  destination?: string;
  categoryId?: number;
  destinationId?: number;
  search?: string;
}

export const galleryRepository = {
  async list(filters: GalleryFilters, page: PageRequest): Promise<{ rows: GalleryItemRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.activeOnly) conditions.push('g.is_active = 1', '(c.id IS NULL OR c.is_active = 1)');
    if (filters.category) { conditions.push('c.slug = ?'); params.push(filters.category); }
    if (filters.destination) { conditions.push('d.slug = ?'); params.push(filters.destination); }
    if (filters.categoryId) { conditions.push('g.category_id = ?'); params.push(filters.categoryId); }
    if (filters.destinationId) { conditions.push('g.destination_id = ?'); params.push(filters.destinationId); }
    if (filters.search) {
      conditions.push('(g.title LIKE ? OR g.alt_text LIKE ?)');
      params.push(likePattern(filters.search), likePattern(filters.search));
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total ${FROM} ${where}`, params);
    const rows = await db.query<GalleryItemRow>(`${SELECT} ${where} ORDER BY g.sort_order, g.id LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  /** Destinations that have at least one visible photo, for the public filter. */
  listDestinations(): Promise<{ name: string; slug: string; country: string }[]> {
    return db.query(
      `SELECT d.name, d.slug, d.country FROM destinations d
        WHERE d.is_active = 1 AND EXISTS (SELECT 1 FROM gallery_items g WHERE g.destination_id = d.id AND g.is_active = 1)
        ORDER BY d.country, d.name`,
    );
  },

  findItem(id: number): Promise<GalleryItemRow | null> {
    return queryOne(db, `${SELECT} WHERE g.id = ?`, [id]);
  },

  async insertItem(body: GalleryItemBody): Promise<number> {
    const result = await db.execute(
      `INSERT INTO gallery_items (category_id, destination_id, title, caption, alt_text, image_url, orientation, sort_order, is_active) VALUES (?)`,
      [[body.categoryId, body.destinationId, body.title, body.caption, body.altText, body.imageUrl, body.orientation, body.sortOrder, Number(body.isActive)]],
    );
    return result.insertId;
  },

  async updateItem(id: number, body: GalleryItemBody): Promise<void> {
    await db.execute(
      `UPDATE gallery_items SET category_id = ?, destination_id = ?, title = ?, caption = ?, alt_text = ?, credit = IF(image_url = ?, credit, NULL), source_url = IF(image_url = ?, source_url, NULL), image_url = ?, orientation = ?,
         sort_order = ?, is_active = ? WHERE id = ?`,
      [body.categoryId, body.destinationId, body.title, body.caption, body.altText, body.imageUrl, body.imageUrl, body.imageUrl, body.orientation, body.sortOrder, Number(body.isActive), id],
    );
  },

  async removeItem(id: number): Promise<void> {
    await db.execute('DELETE FROM gallery_items WHERE id = ?', [id]);
  },

  listCategories(activeOnly: boolean): Promise<GalleryCategoryRow[]> {
    return db.query(
      `SELECT c.id, c.name, c.slug, c.sort_order, c.is_active, COUNT(g.id) AS item_count
         FROM gallery_categories c LEFT JOIN gallery_items g ON g.category_id = c.id ${activeOnly ? 'AND g.is_active = 1' : ''}
        ${activeOnly ? 'WHERE c.is_active = 1' : ''}
        GROUP BY c.id, c.name, c.slug, c.sort_order, c.is_active ${activeOnly ? 'HAVING COUNT(g.id) > 0' : ''}
        ORDER BY c.sort_order, c.id`,
    );
  },

  findCategory(id: number): Promise<{ id: number; name: string; slug: string } | null> {
    return queryOne(db, 'SELECT id, name, slug FROM gallery_categories WHERE id = ?', [id]);
  },

  async insertCategory(body: GalleryCategoryBody, slug: string): Promise<number> {
    const result = await db.execute('INSERT INTO gallery_categories (name, slug, sort_order, is_active) VALUES (?, ?, ?, ?)', [body.name, slug, body.sortOrder, Number(body.isActive)]);
    return result.insertId;
  },

  async updateCategory(id: number, body: GalleryCategoryBody, slug: string): Promise<void> {
    await db.execute('UPDATE gallery_categories SET name = ?, slug = ?, sort_order = ?, is_active = ? WHERE id = ?', [body.name, slug, body.sortOrder, Number(body.isActive), id]);
  },

  async removeCategory(id: number): Promise<void> {
    await db.execute('DELETE FROM gallery_categories WHERE id = ?', [id]);
  },
};
