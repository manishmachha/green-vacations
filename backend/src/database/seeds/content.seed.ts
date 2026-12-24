import { logger } from '../../core/utils/logger';
import { slugify } from '../../core/utils/slugify';
import { Executor, db, queryOne, withTransaction } from '../connection';
import { INDIA } from './content/destinations-india';
import { EUROPE } from './content/destinations-europe';
import { WORLD } from './content/destinations-world';
import { photo } from './content/images';
import { PAGES } from './content/pages';
import { SERVICES } from './content/services';
import { CATEGORIES, EVENT_GALLERY, GALLERY_CATEGORIES, HERO_BANNERS, HOME_SECTIONS, MENUS, PROMO_BANNERS, SETTINGS, SHOWCASE } from './content/site';
import { DestinationSeed, PackageSeed } from './content/types';

const SEEDED_FLAG = 'starter_content_seeded';
export const DESTINATIONS: DestinationSeed[] = [...INDIA, ...EUROPE, ...WORLD];

const MICE_DINNER_FLAG = 'mice_dinner_photo_v1';

/**
 * A fourth photograph for "For inspiration" on the MICE page, which fills its row of four. Added once,
 * to new and existing databases alike, so it stays deleted if an administrator removes it.
 */
export async function seedMiceDinnerPhoto(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [MICE_DINNER_FLAG])) return;
  // Only extends the starter gallery; a gallery of the company's own photographs is left alone.
  const last = await queryOne<{ sortOrder: number }>(
    db, `SELECT sort_order AS sortOrder FROM showcase_items WHERE module = 'mice' AND image_url LIKE 'https://images.unsplash.com/%' ORDER BY sort_order DESC LIMIT 1`);
  if (!last) return;

  await withTransaction(async (tx) => {
    await tx.execute('INSERT INTO showcase_items (module, title, image_url, sort_order) VALUES (?, ?, ?, ?)', [
      'mice', 'Awards dinner', photo('1768508950719-4d76978fdf44', 1200), last.sortOrder + 1,
    ]);
    await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [MICE_DINNER_FLAG, '1']);
  });
}

/**
 * Loads the starter website content exactly once, into an empty database. The flag means
 * content an administrator later deletes is never recreated on restart. No reviews,
 * testimonials, offers or booking data are invented.
 */
export async function seedStarterContent(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [SEEDED_FLAG])) return;

  const existing = await queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM products');
  if ((existing?.total ?? 0) > 0) {
    logger.info('Packages already exist; starter content skipped');
    await db.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [SEEDED_FLAG, '1']);
    return;
  }

  logger.info('Loading starter content');
  await withTransaction(async (tx) => {
    const categoryIds = await seedCategories(tx);
    const destinationIds = await seedDestinations(tx, categoryIds);
    await seedServices(tx);
    await seedGallery(tx, destinationIds);
    await seedSite(tx);
    await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [SEEDED_FLAG, '1']);
  });
  logger.info('Starter content ready');
}

async function seedCategories(tx: Executor): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const [index, category] of CATEGORIES.entries()) {
    const result = await tx.execute(
      `INSERT INTO categories (type, name, slug, description, image_url, sort_order) VALUES ('category', ?, ?, ?, ?, ?)`,
      [category.name, slugify(category.name), category.description, photo(category.image, 900), index],
    );
    ids.set(category.name, result.insertId);
  }
  return ids;
}

export const escapeText = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inclusions(destination: DestinationSeed, pack: PackageSeed): string[] {
  const abroad = destination.country !== 'India';
  return [
    'Accommodation on twin sharing with daily breakfast',
    abroad ? 'Airport transfers' : 'Airport or station transfers',
    pack.tourType === 'group' ? 'Sightseeing by coach with a tour coordinator' : 'Private vehicle for the sightseeing listed',
    ...(abroad ? ['Guidance with visa documentation'] : ['Driver allowance, fuel, tolls and parking']),
    ...(pack.extraInclusions ?? []),
  ];
}

export function exclusions(destination: DestinationSeed): string[] {
  const abroad = destination.country !== 'India';
  return [
    abroad ? 'International flights unless stated' : 'Flights or train fare to and from the destination',
    ...(abroad ? ['Visa fees and travel insurance'] : ['Travel insurance']),
    'Meals not mentioned in the inclusions',
    'Entry tickets and activities not listed',
    'Taxes, tips and personal expenses',
  ];
}

/** Four packages per destination, each with a day-by-day itinerary and a small photo set. */
async function seedDestinations(tx: Executor, categoryIds: Map<string, number>): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const [order, destination] of DESTINATIONS.entries()) {
    const inserted = await tx.execute(
      `INSERT INTO destinations (name, slug, country, region, city, short_description, description, image_url, best_time,
         is_featured, is_trending, trending_rank, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [destination.name, slugify(destination.name), destination.country, destination.region, destination.city, destination.short,
       destination.description, photo(destination.images[0], 1600), destination.bestTime, Number(destination.featured),
       Number(destination.trendingRank !== null), destination.trendingRank, order],
    );
    const destinationId = inserted.insertId;
    ids.set(destination.name, destinationId);

    for (const [index, pack] of destination.packages.entries()) {
      const pool = destination.images;
      const images = [...new Set([1, 2, 3, 4, 0].map((step) => pool[(index + step) % pool.length]))];
      const trending = Boolean(pack.featured && destination.trendingRank !== null);
      const description = `<p>${escapeText(pack.summary)}</p><p>Use this itinerary as a starting point: dates, hotel category, room type and individual days can be changed when you enquire. Prices are indicative and are confirmed with availability.</p>`;
      const product = await tx.execute(
        `INSERT INTO products (title, slug, destination_id, short_description, description, duration_days, duration_nights, price, discount_price,
           holiday_type, adventure_level, tour_type, highlights, inclusions, exclusions, accommodation, travel_info, hero_image_url, status,
           is_featured, is_trending, trending_rank, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, UTC_TIMESTAMP())`,
        [pack.title, slugify(pack.title), destinationId, pack.summary, description, pack.days, pack.days - 1, pack.price, pack.salePrice ?? null,
         destination.country === 'India' ? 'domestic' : 'international', pack.level, pack.tourType, JSON.stringify(pack.highlights),
         JSON.stringify(inclusions(destination, pack)), JSON.stringify(exclusions(destination)), pack.stay, destination.travelInfo,
         photo(images[0]), Number(pack.featured ?? false), Number(trending), trending ? destination.trendingRank : null],
      );
      const productId = product.insertId;

      await tx.execute('INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES ?', [
        images.map((id, position) => [productId, photo(id), `${destination.name}: ${pack.title}, view ${position + 1}`, position]),
      ]);
      await tx.execute('INSERT INTO product_categories (product_id, category_id) VALUES ?', [
        pack.categories.map((name) => [productId, categoryIds.get(name)]),
      ]);
      const itinerary = await tx.execute('INSERT INTO itineraries (product_id, title, summary, image_url) VALUES (?, ?, ?, ?)', [
        productId, `${pack.title}: ${pack.days}-day itinerary`, pack.summary, photo(images[0], 900),
      ]);
      await tx.execute('INSERT INTO itinerary_days (itinerary_id, day_number, title, description, activities) VALUES ?', [
        pack.itinerary.map((line, day) => {
          const [title, text] = line.split('|');
          return [itinerary.insertId, day + 1, title, text, '[]'];
        }),
      ]);
    }
  }
  return ids;
}

async function seedServices(tx: Executor): Promise<void> {
  const ids = new Map<string, number>();
  for (const [order, service] of SERVICES.entries()) {
    const description = service.description.split('\n\n').map((part) => `<p>${escapeText(part)}</p>`).join('');
    const result = await tx.execute(
      `INSERT INTO service_offerings (module, name, slug, tagline, short_description, description, hero_image_url, highlights, status, is_featured, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
      [service.module, service.name, slugify(service.name), service.tagline, service.short, description, photo(service.image),
       JSON.stringify(service.highlights), Number(service.featured ?? false), order],
    );
    ids.set(service.name, result.insertId);
  }
  await tx.execute('INSERT INTO showcase_items (module, offering_id, title, image_url, sort_order) VALUES ?', [
    SHOWCASE.map((item, order) => [item.module, ids.get(item.service) ?? null, item.title, photo(item.image, 1200), order]),
  ]);
}

async function seedGallery(tx: Executor, destinationIds: Map<string, number>): Promise<void> {
  const categoryIds = new Map<string, number>();
  for (const [order, name] of GALLERY_CATEGORIES.entries()) {
    const result = await tx.execute('INSERT INTO gallery_categories (name, slug, sort_order) VALUES (?, ?, ?)', [name, slugify(name), order]);
    categoryIds.set(name, result.insertId);
  }

  const shapes = ['landscape', 'portrait', 'square'] as const;
  const rows: unknown[][] = [];
  // Two photos per destination that are not already used as its cover, mixed with service photography.
  for (const [index, destination] of DESTINATIONS.entries()) {
    for (const offset of [0, 1]) {
      const image = destination.images[destination.images.length - 1 - offset];
      rows.push([categoryIds.get('Destinations'), destinationIds.get(destination.name), destination.name, `${destination.name}, ${destination.country}`,
        photo(image, 1400), shapes[(index + offset * 2) % shapes.length], offset * 100 + index * 3]);
    }
  }
  for (const [index, item] of EVENT_GALLERY.entries()) {
    rows.push([categoryIds.get(item.category), null, item.title, item.title, photo(item.image, 1400), item.shape, index * 8 + 1]);
  }
  await tx.execute('INSERT INTO gallery_items (category_id, destination_id, title, alt_text, image_url, orientation, sort_order) VALUES ?', [rows]);
}

async function seedSite(tx: Executor): Promise<void> {
  for (const [key, value] of Object.entries(SETTINGS)) {
    await tx.execute('INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [key, value]);
  }
  const banners = [
    ...HERO_BANNERS.map((banner, order) => ['hero', banner.title, banner.subtitle, banner.image, banner.ctaLabel, banner.ctaUrl, order]),
    ...PROMO_BANNERS.map((banner, order) => ['promo', banner.title, banner.subtitle, banner.image, banner.ctaLabel, banner.ctaUrl, order]),
  ];
  await tx.execute('INSERT INTO cms_banners (placement, title, subtitle, image_url, cta_label, cta_url, sort_order) VALUES ?', [banners]);
  await tx.execute('INSERT INTO cms_sections (section_type, title, subtitle, config, sort_order) VALUES ?', [
    HOME_SECTIONS.map((section, order) => [section.type, section.title, section.subtitle, JSON.stringify(section.config), order + 1]),
  ]);
  await tx.execute(`INSERT INTO cms_menu_items (location, module, label, url, sort_order) VALUES ?`, [
    MENUS.map((item, order) => [item.location, 'home', item.label, item.url, order]),
  ]);
  await tx.execute(
    'INSERT IGNORE INTO cms_pages (slug, title, eyebrow, subtitle, hero_image_url, content, seo_title, seo_description, status) VALUES ?',
    [PAGES.map((page) => [page.slug, page.title, page.eyebrow ?? null, page.subtitle ?? null, page.heroImage ?? null, page.content ?? null,
      page.seoTitle, page.seoDescription, page.status ?? 'published'])],
  );
}
