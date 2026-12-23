/**
 * Gives every record its own picture. Only pictures the seeds placed are replaced: anything an
 * administrator uploaded stays where it is.
 */
import { Executor, queryOne } from '../connection';
import { AtlasCountry, AtlasPlace } from './content/atlas';
import { photo } from './content/images';

export interface Photo {
  u: string;
  c: string;
  p: string;
  by: string;
  w: number;
  h: number;
}

export const PHOTOS_PER_DESTINATION = 8;
/** Position in a destination's photo list: 0 is the cover, 1 to 8 the gallery, 9 to 16 the packages. */
const FIRST_PACKAGE_PHOTO = 9;

/** Commons serves fixed thumbnail widths; use the large one when the original is big enough. */
export const large = (shot: Photo): string => (shot.w >= 1920 ? shot.u.replace('/1280px-', '/1920px-') : shot.u);
export const medium = (shot: Photo): string => shot.u.replace('/1280px-', '/960px-');

const isStock = (url: string | null): boolean => !url || url.startsWith('https://images.unsplash.com/') || url.includes('.wikimedia.org/');
export const STOCK_SQL = (column: string) => `(${column} IS NULL OR ${column} LIKE 'https://images.unsplash.com/%' OR ${column} LIKE '%.wikimedia.org/%')`;

/** Cover, gallery and package pictures for one destination, all different. */
export async function destinationImagery(
  tx: Executor,
  country: AtlasCountry,
  place: AtlasPlace,
  destinationId: number,
  categoryId: number | null,
  photos: Photo[],
  order: number,
): Promise<void> {
  if (!photos.length) return;

  const current = await queryOne<{ imageUrl: string | null }>(tx, 'SELECT image_url FROM destinations WHERE id = ?', [destinationId]);
  if (isStock(current?.imageUrl ?? null)) await tx.execute('UPDATE destinations SET image_url = ? WHERE id = ?', [large(photos[0]), destinationId]);

  await tx.execute(`DELETE FROM gallery_items WHERE destination_id = ? AND ${STOCK_SQL('image_url')}`, [destinationId]);
  const kept = await queryOne<{ total: number }>(tx, 'SELECT COUNT(*) AS total FROM gallery_items WHERE destination_id = ?', [destinationId]);
  const gallery = photos.slice(1, 1 + Math.max(0, PHOTOS_PER_DESTINATION - (kept?.total ?? 0)));
  if (gallery.length) {
    await tx.execute(
      'INSERT INTO gallery_items (category_id, destination_id, title, alt_text, credit, source_url, image_url, orientation, sort_order) VALUES ?',
      [gallery.map((shot, i) => [
        categoryId, destinationId, shot.c.slice(0, 160),
        [shot.c, ...[place.name, country.country].filter((part) => !shot.c.includes(part))].join(', ').slice(0, 200),
        shot.by.slice(0, 200), shot.p.length <= 500 ? shot.p : null, shot.u, shot.w / shot.h > 1.15 ? 'landscape' : 'square', i * 200 + order,
      ])],
    );
  }

  const products = await tx.query<{ id: number; title: string; heroImageUrl: string | null }>(
    'SELECT id, title, hero_image_url FROM products WHERE destination_id = ? ORDER BY id', [destinationId]);
  for (const [i, product] of products.entries()) {
    const shot = photos[FIRST_PACKAGE_PHOTO + i];
    if (!shot || !isStock(product.heroImageUrl)) continue;
    const url = large(shot);
    await tx.execute('UPDATE products SET hero_image_url = ? WHERE id = ?', [url, product.id]);
    await tx.execute(`DELETE FROM product_images WHERE product_id = ? AND ${STOCK_SQL('url')}`, [product.id]);
    await tx.execute('INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES (?, ?, ?, 0)', [
      product.id, url, `${place.name}: ${product.title}`.slice(0, 200),
    ]);
    await tx.execute(`UPDATE itineraries SET image_url = ? WHERE product_id = ? AND ${STOCK_SQL('image_url')}`, [url, product.id]);
  }
}

/** Banners, page openings, services and inspiration photos that shared a picture or did not look Indian. */
export async function sharedImagery(tx: Executor): Promise<void> {
  const replace = async (table: string, column: string, key: string, value: string, id: string, width: number) => {
    await tx.execute(`UPDATE ${table} SET ${column} = ? WHERE ${key} = ? AND ${STOCK_SQL(column)}`, [photo(id, width), value]);
  };
  const page = (slug: string, id: string) => replace('cms_pages', 'hero_image_url', 'slug', slug, id, 2000);
  const banner = (title: string, id: string) => replace('cms_banners', 'image_url', 'title', title, id, 2400);
  const service = (name: string, id: string) => replace('service_offerings', 'hero_image_url', 'name', name, id, 1600);

  await page('events', '1756190564669-215843660e93');
  await page('charters', '1619659085779-29fcc0e41110');
  // A bright room: the previous opening photograph made the page look dim.
  await page('mice', '1603478804503-dc909c7f5ce5');

  await banner('Shaadi, sangeet and every celebration', '1772127822552-ce9ef537bdcf');
  await banner('Celebrate somewhere remarkable', '1754782921180-674165dec130');

  await service('Indian Destination Weddings', '1774020039263-03aedef90681');
  await service('Private Celebrations', '1640745691275-c087512510a1');
  await service('Special Occasions', '1761142637646-1462c82377b0');

  await replace('showcase_items', 'image_url', 'title', 'Trade hall', '1778402566957-c21d77a67d0d', 1200);
  await replace('gallery_items', 'image_url', 'title', 'Exhibition floor', '1560439514-4e9645039924', 1400);
  for (const [from, title, id] of [
    ['Floral arch by the sea', 'Garlands ready for the day', '1560505605-f300b17028d6'],
    ['Sunset on the sand', 'Hands full of mehendi', '1505932794465-147d1f1b2c97'],
  ]) {
    await tx.execute(`UPDATE gallery_items SET title = ?, alt_text = ?, image_url = ? WHERE title = ? AND ${STOCK_SQL('image_url')}`, [
      title, title, photo(id, 1400), from,
    ]);
  }

  const tiles = await queryOne<{ id: number; config: { items?: { title: string; imageUrl?: string }[] } }>(
    tx, `SELECT id, config FROM cms_sections WHERE section_type = 'services' LIMIT 1`);
  if (tiles) {
    const pictures: Record<string, string> = {
      Holidays: '1786596550635-b2430d7b836e', Events: '1645856052484-2e5506e20942',
      MICE: '1773829020694-413e879d2957', Charters: '1747447724564-ee7bc64606f2',
    };
    for (const item of tiles.config.items ?? []) {
      if (pictures[item.title] && isStock(item.imageUrl ?? null)) item.imageUrl = photo(pictures[item.title], 900);
    }
    await tx.execute('UPDATE cms_sections SET config = ? WHERE id = ?', [JSON.stringify(tiles.config), tiles.id]);
  }

  const cta = await queryOne<{ id: number; config: { imageUrl?: string } }>(tx, `SELECT id, config FROM cms_sections WHERE section_type = 'cta' LIMIT 1`);
  if (cta?.config.imageUrl && isStock(cta.config.imageUrl)) {
    cta.config.imageUrl = photo('1564329494258-3f72215ba175', 2000);
    await tx.execute('UPDATE cms_sections SET config = ? WHERE id = ?', [JSON.stringify(cta.config), cta.id]);
  }
}
