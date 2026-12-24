/**
 * The places the company leads with: adds the ones the starter catalogue lacked, ranks all of them so
 * they open the Destinations and Holidays pages, and puts safari and rail first among the themes.
 */
import { logger } from '../../core/utils/logger';
import { Executor, db, queryOne, withTransaction } from '../connection';
import { ATLAS } from './content/atlas';
import photoIndex from './content/photos.json';
import { seedDestinations, seedTerms } from './expansion.seed';
import { Photo, STOCK_SQL, large, medium } from './imagery';
import { placeStories } from './stories.seed';

const FLAG = 'focus_places_v1';
const CATALOGUE_FLAG = 'catalogue_v3';
const PHOTOS = photoIndex as Record<string, Photo[]>;
/** A cover, eight gallery pictures and eight package pictures. */
const PHOTOS_NEEDED = 17;
const NEW_COUNTRIES = ['France', 'Europe', 'Turkey', 'Africa', 'Kenya'];
/** Destination slugs in the order visitors see them. */
const FOCUS = ['paris', 'switzerland', 'europe-by-rail', 'turkey-grand-tour', 'dubai', 'african-safari', 'masai-mara', 'kenya-grand-tour'];

export async function seedFocusPlaces(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [FLAG])) return;
  // Builds on the expanded starter catalogue; any other catalogue is left alone.
  if (!(await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [CATALOGUE_FLAG]))) return;
  const countries = ATLAS.filter((country) => NEW_COUNTRIES.includes(country.country));
  if (countries.some((country) => country.places.some((place) => (PHOTOS[place.name]?.length ?? 0) < PHOTOS_NEEDED))) {
    logger.warn('Focus destinations postponed: photographs are missing');
    return;
  }

  logger.info('Adding the focus destinations');
  await withTransaction(async (tx) => {
    const terms = await seedTerms(tx);
    await seedDestinations(tx, terms, countries);
    for (const [index, slug] of FOCUS.entries()) {
      await tx.execute('UPDATE destinations SET focus_rank = ? WHERE slug = ?', [index + 1, slug]);
    }
    await placeStories(tx);
    await themes(tx);
    await pages(tx);
    await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [FLAG, '1']);
  });
  logger.info('Focus destinations ready');
}

async function themes(tx: Executor): Promise<void> {
  // The Swiss holidays already in the catalogue are rail holidays too.
  await tx.execute(
    `INSERT IGNORE INTO product_categories (product_id, category_id)
     SELECT p.id, c.id FROM products p JOIN destinations d ON d.id = p.destination_id JOIN categories c ON c.slug = 'rail-journeys'
      WHERE d.slug = 'switzerland'`);
  await tx.execute(`UPDATE categories SET sort_order = 1 WHERE slug = 'wildlife-and-safari'`);
  const leopard = PHOTOS['Masai Mara']?.[21];
  if (leopard) {
    await tx.execute(`UPDATE categories SET image_url = ? WHERE slug = 'wildlife-and-safari' AND ${STOCK_SQL('image_url')}`, [medium(leopard)]);
  }
  await tx.execute(`UPDATE categories SET sort_order = 2 WHERE slug = 'rail-journeys'`);
}

/** Headings and opening photographs for the two pages, only where the seeded ones are still in place. */
async function pages(tx: Executor): Promise<void> {
  const changes = [
    {
      slug: 'holidays',
      was: 'Itineraries you can book as they are or reshape around your dates, pace and budget.',
      subtitle: 'Paris, Switzerland, Europe by rail, Turkey, Dubai and African safaris: book as they are or reshape them.',
      seo: 'Paris, Switzerland, European rail, Turkey, Dubai and Kenya safari packages with day-by-day itineraries.',
      shot: PHOTOS['Europe by Rail']?.[0],
    },
    {
      slug: 'destinations',
      was: 'India close to home, and the places further afield worth the flight.',
      subtitle: 'Paris, the Swiss Alps, Turkey, Dubai and the safari country of Kenya and Tanzania, and much more besides.',
      seo: 'Explore Paris, Switzerland, European rail journeys, Turkey, Dubai, Masai Mara and African safaris.',
      shot: PHOTOS['Masai Mara']?.[0],
    },
  ];
  for (const page of changes) {
    await tx.execute('UPDATE cms_pages SET subtitle = ?, seo_description = ? WHERE slug = ? AND subtitle = ?', [page.subtitle, page.seo, page.slug, page.was]);
    if (page.shot) {
      await tx.execute(`UPDATE cms_pages SET hero_image_url = ? WHERE slug = ? AND ${STOCK_SQL('hero_image_url')}`, [large(page.shot), page.slug]);
    }
  }
  await tx.execute('UPDATE cms_banners SET subtitle = ? WHERE subtitle = ?', [
    'Summer breaks, Diwali getaways and honeymoons in India and abroad.',
    'Summer breaks, Diwali getaways and honeymoons across thirteen countries.',
  ]);
}
