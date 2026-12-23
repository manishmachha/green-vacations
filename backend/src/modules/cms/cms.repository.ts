import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { toJson } from '../../core/utils/sql';
import { BannerBody, CollectionBody, MenuItemBody, PageBody, SectionBody } from './cms.validator';

export interface BannerRow {
  id: number;
  placement: 'hero' | 'promo';
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SectionRow {
  id: number;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  config: SectionBody['config'] | null;
  sortOrder: number;
  isActive: boolean;
}

export interface PageRow {
  id: number;
  slug: string;
  title: string;
  content: string | null;
  eyebrow: string | null;
  subtitle: string | null;
  heroImageUrl: string | null;
  heroFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: 'draft' | 'published';
  updatedAt: string;
}

export interface CollectionRow {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface MenuItemRow {
  id: number;
  location: 'header' | 'footer';
  module: 'home' | 'holidays' | 'events' | 'mice';
  label: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
}

const PAGE_COLUMNS = 'id, slug, title, content, eyebrow, subtitle, hero_image_url, hero_focal, seo_title, seo_description, status, updated_at';

/** SQL for every CMS table: banners, home sections, pages, collections, menus and settings. */
export const cmsRepository = {
  // -- Banners ---------------------------------------------------------------
  async listBanners(activeOnly: boolean, placement?: string): Promise<BannerRow[]> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (activeOnly) conditions.push('is_active = 1');
    if (placement) {
      conditions.push('placement = ?');
      params.push(placement);
    }
    return db.query<BannerRow>(
      `SELECT id, placement, title, subtitle, image_url, cta_label, cta_url, sort_order, is_active
         FROM cms_banners WHERE ${conditions.join(' AND ')} ORDER BY placement, sort_order, id`,
      params,
    );
  },
  async findBanner(id: number): Promise<BannerRow | null> {
    return queryOne(db, 'SELECT id, placement, title, subtitle, image_url, cta_label, cta_url, sort_order, is_active FROM cms_banners WHERE id = ?', [id]);
  },
  async insertBanner(b: BannerBody): Promise<number> {
    const result = await db.execute(
      'INSERT INTO cms_banners (placement, title, subtitle, image_url, cta_label, cta_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [b.placement, b.title, b.subtitle, b.imageUrl, b.ctaLabel, b.ctaUrl, b.sortOrder, Number(b.isActive)],
    );
    return result.insertId;
  },
  async updateBanner(id: number, b: BannerBody): Promise<void> {
    await db.execute(
      'UPDATE cms_banners SET placement = ?, title = ?, subtitle = ?, image_url = ?, cta_label = ?, cta_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
      [b.placement, b.title, b.subtitle, b.imageUrl, b.ctaLabel, b.ctaUrl, b.sortOrder, Number(b.isActive), id],
    );
  },
  async removeBanner(id: number): Promise<void> {
    await db.execute('DELETE FROM cms_banners WHERE id = ?', [id]);
  },

  // -- Home sections ----------------------------------------------------------
  async listSections(activeOnly: boolean): Promise<SectionRow[]> {
    return db.query<SectionRow>(
      `SELECT id, section_type, title, subtitle, config, sort_order, is_active FROM cms_sections
        ${activeOnly ? 'WHERE is_active = 1' : ''} ORDER BY sort_order, id`,
    );
  },
  async findSection(id: number): Promise<SectionRow | null> {
    return queryOne(db, 'SELECT id, section_type, title, subtitle, config, sort_order, is_active FROM cms_sections WHERE id = ?', [id]);
  },
  async nextSectionOrder(): Promise<number> {
    const row = await queryOne<{ next: number }>(db, 'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM cms_sections');
    return row?.next ?? 1;
  },
  async insertSection(s: SectionBody, sortOrder: number): Promise<number> {
    const result = await db.execute(
      'INSERT INTO cms_sections (section_type, title, subtitle, config, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [s.sectionType, s.title, s.subtitle, toJson(s.config), sortOrder, Number(s.isActive)],
    );
    return result.insertId;
  },
  async updateSection(id: number, s: SectionBody): Promise<void> {
    await db.execute('UPDATE cms_sections SET section_type = ?, title = ?, subtitle = ?, config = ?, is_active = ? WHERE id = ?', [
      s.sectionType, s.title, s.subtitle, toJson(s.config), Number(s.isActive), id,
    ]);
  },
  async reorderSections(ids: number[], executor: Executor): Promise<void> {
    for (const [index, id] of ids.entries()) {
      await executor.execute('UPDATE cms_sections SET sort_order = ? WHERE id = ?', [index + 1, id]);
    }
  },
  async removeSection(id: number): Promise<void> {
    await db.execute('DELETE FROM cms_sections WHERE id = ?', [id]);
  },

  // -- Pages --------------------------------------------------------------------
  async listPages(filters: { search?: string; status?: string }, page: PageRequest): Promise<{ rows: PageRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('(title LIKE ? OR slug LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern);
    }
    if (filters.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM cms_pages ${where}`, params);
    const rows = await db.query<PageRow>(
      `SELECT id, slug, title, seo_title, seo_description, status, updated_at FROM cms_pages ${where} ORDER BY updated_at DESC LIMIT ? OFFSET ?`,
      [...params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },
  async findPageById(id: number): Promise<PageRow | null> {
    return queryOne(db, `SELECT ${PAGE_COLUMNS} FROM cms_pages WHERE id = ?`, [id]);
  },
  async findPublishedPageBySlug(slug: string): Promise<PageRow | null> {
    return queryOne(db, `SELECT ${PAGE_COLUMNS} FROM cms_pages WHERE slug = ? AND status = 'published'`, [slug]);
  },
  async insertPage(p: PageBody, slug: string): Promise<number> {
    const result = await db.execute(
      'INSERT INTO cms_pages (slug, title, content, eyebrow, subtitle, hero_image_url, hero_focal, seo_title, seo_description, status) VALUES (?)',
      [[slug, p.title, p.content, p.eyebrow, p.subtitle, p.heroImageUrl, p.heroFocal, p.seoTitle, p.seoDescription, p.status]],
    );
    return result.insertId;
  },
  async updatePage(id: number, p: PageBody, slug: string): Promise<void> {
    await db.execute(
      `UPDATE cms_pages SET slug = ?, title = ?, content = ?, eyebrow = ?, subtitle = ?, hero_image_url = ?, hero_focal = ?,
              seo_title = ?, seo_description = ?, status = ? WHERE id = ?`,
      [slug, p.title, p.content, p.eyebrow, p.subtitle, p.heroImageUrl, p.heroFocal, p.seoTitle, p.seoDescription, p.status, id],
    );
  },
  async removePage(id: number): Promise<void> {
    await db.execute('DELETE FROM cms_pages WHERE id = ?', [id]);
  },

  // -- Collections --------------------------------------------------------------
  async listCollections(activeOnly: boolean): Promise<CollectionRow[]> {
    return db.query<CollectionRow>(
      `SELECT c.id, c.title, c.slug, c.description, c.image_url, c.sort_order, c.is_active,
              (SELECT COUNT(*) FROM cms_collection_products cp JOIN products p ON p.id = cp.product_id
                WHERE cp.collection_id = c.id AND p.status = 'published') AS product_count
         FROM cms_collections c ${activeOnly ? 'WHERE c.is_active = 1' : ''} ORDER BY c.sort_order, c.id`,
    );
  },
  async findCollectionById(id: number): Promise<CollectionRow | null> {
    return queryOne(db, `SELECT id, title, slug, description, image_url, sort_order, is_active, 0 AS product_count FROM cms_collections WHERE id = ?`, [id]);
  },
  async findActiveCollectionBySlug(slug: string): Promise<CollectionRow | null> {
    return queryOne(db, `SELECT id, title, slug, description, image_url, sort_order, is_active, 0 AS product_count FROM cms_collections WHERE slug = ? AND is_active = 1`, [slug]);
  },
  async listCollectionProductIds(collectionId: number): Promise<number[]> {
    const rows = await db.query<{ productId: number }>('SELECT product_id FROM cms_collection_products WHERE collection_id = ? ORDER BY sort_order', [collectionId]);
    return rows.map((row) => row.productId);
  },
  async insertCollection(c: CollectionBody, slug: string, executor: Executor): Promise<number> {
    const result = await executor.execute(
      'INSERT INTO cms_collections (title, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [c.title, slug, c.description, c.imageUrl, c.sortOrder, Number(c.isActive)],
    );
    return result.insertId;
  },
  async updateCollection(id: number, c: CollectionBody, slug: string, executor: Executor): Promise<void> {
    await executor.execute('UPDATE cms_collections SET title = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?', [
      c.title, slug, c.description, c.imageUrl, c.sortOrder, Number(c.isActive), id,
    ]);
  },
  async replaceCollectionProducts(collectionId: number, productIds: number[], executor: Executor): Promise<void> {
    await executor.execute('DELETE FROM cms_collection_products WHERE collection_id = ?', [collectionId]);
    if (productIds.length) {
      await executor.execute('INSERT INTO cms_collection_products (collection_id, product_id, sort_order) VALUES ?', [
        productIds.map((productId, index) => [collectionId, productId, index]),
      ]);
    }
  },
  async removeCollection(id: number): Promise<void> {
    await db.execute('DELETE FROM cms_collections WHERE id = ?', [id]);
  },

  // -- Menus --------------------------------------------------------------------
  async listMenuItems(activeOnly: boolean): Promise<MenuItemRow[]> {
    return db.query<MenuItemRow>(
      `SELECT id, location, module, label, url, sort_order, is_active FROM cms_menu_items ${activeOnly ? 'WHERE is_active = 1' : ''} ORDER BY location, module, sort_order, id`,
    );
  },
  async findMenuItem(id: number): Promise<MenuItemRow | null> {
    return queryOne(db, 'SELECT id, location, module, label, url, sort_order, is_active FROM cms_menu_items WHERE id = ?', [id]);
  },
  async insertMenuItem(m: MenuItemBody): Promise<number> {
    const result = await db.execute('INSERT INTO cms_menu_items (location, module, label, url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)', [
      m.location, m.module, m.label, m.url, m.sortOrder, Number(m.isActive),
    ]);
    return result.insertId;
  },
  async updateMenuItem(id: number, m: MenuItemBody): Promise<void> {
    await db.execute('UPDATE cms_menu_items SET location = ?, module = ?, label = ?, url = ?, sort_order = ?, is_active = ? WHERE id = ?', [
      m.location, m.module, m.label, m.url, m.sortOrder, Number(m.isActive), id,
    ]);
  },
  async removeMenuItem(id: number): Promise<void> {
    await db.execute('DELETE FROM cms_menu_items WHERE id = ?', [id]);
  },

  // -- Settings -----------------------------------------------------------------
  async listSettings(): Promise<Record<string, string>> {
    const rows = await db.query<{ settingKey: string; settingValue: string | null }>('SELECT setting_key, setting_value FROM site_settings');
    return Object.fromEntries(rows.map((row) => [row.settingKey, row.settingValue ?? '']));
  },
  async saveSettings(values: Record<string, string>): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      await db.execute(
        'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
        [key, value],
      );
    }
  },
};
