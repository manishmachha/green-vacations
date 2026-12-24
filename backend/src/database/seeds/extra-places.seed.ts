/**
 * A tenth place for Switzerland and the United Arab Emirates. One of each country's places sits in
 * "Our focus" on the Destinations page, so this keeps nine under the country's own heading.
 */
import { logger } from '../../core/utils/logger';
import { slugify } from '../../core/utils/slugify';
import { db, queryOne, withTransaction } from '../connection';
import { ATLAS } from './content/atlas';
import photoIndex from './content/photos.json';
import { seedDestinations } from './expansion.seed';
import { Photo } from './imagery';
import { placeStories } from './stories.seed';

const FLAG = 'extra_places_v1';
const CATALOGUE_FLAG = 'catalogue_v3';
const NAMES = ['Gstaad', 'Ajman'];
const PHOTOS = photoIndex as Record<string, Photo[]>;
/** A cover, eight gallery pictures and eight package pictures. */
const PHOTOS_NEEDED = 17;

export async function seedExtraPlaces(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [FLAG])) return;
  // Builds on the expanded starter catalogue; any other catalogue is left alone.
  if (!(await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [CATALOGUE_FLAG]))) return;
  if (NAMES.some((name) => (PHOTOS[name]?.length ?? 0) < PHOTOS_NEEDED)) {
    logger.warn('Extra destinations postponed: photographs are missing');
    return;
  }

  const countries = ATLAS.map((country) => ({ ...country, places: country.places.filter((place) => NAMES.includes(place.name)) }))
    .filter((country) => country.places.length);

  await withTransaction(async (tx) => {
    // Read, not re-seeded: seeding the terms again would put the old theme pictures back.
    const terms = new Map((await tx.query<{ id: number; name: string }>('SELECT id, name FROM categories')).map((row) => [row.name, row.id]));
    await seedDestinations(tx, terms, countries);
    for (const country of countries) {
      for (const place of country.places) {
        const slug = slugify(place.name);
        const last = await queryOne<{ sortOrder: number }>(
          tx, 'SELECT MAX(sort_order) AS sortOrder FROM destinations WHERE country = ? AND slug <> ?', [country.country, slug]);
        await tx.execute('UPDATE destinations SET sort_order = ? WHERE slug = ?', [(last?.sortOrder ?? 0) + 1, slug]);
      }
    }
    await placeStories(tx);
    await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [FLAG, '1']);
  });
  logger.info('Extra destinations ready');
}
