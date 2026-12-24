import { logger } from '../../core/utils/logger';
import { slugify } from '../../core/utils/slugify';
import { Executor, db, queryOne, withTransaction } from '../connection';
import { escapeText, exclusions, inclusions } from './content.seed';
import { ATLAS, AtlasCountry, AtlasPlace } from './content/atlas';
import { CELEBRATIONS, CELEBRATION_SHOWCASE } from './content/celebrations';
import { photo } from './content/images';
import { Photo, STOCK_SQL, destinationImagery, large, medium, sharedImagery } from './imagery';
import photoIndex from './content/photos.json';
import { PackageShape, SHAPES, TAG_THEMES, TERMS } from './content/themes';

const FLAG = 'catalogue_v3';
const PACKAGES_PER_DESTINATION = 8;
/** A cover, eight gallery pictures and eight package pictures. */
const PHOTOS_NEEDED = 17;
const PHOTOS = photoIndex as Record<string, Photo[]>;

export const SPECIAL_NAMES: Record<string, string> = {
  Switzerland: 'Swiss Grand Circle', Austria: 'Austria Grand Tour', Italy: 'Italy Grand Tour', Spain: 'Spain Grand Tour',
  Japan: 'Japan Grand Tour', Vietnam: 'Vietnam Grand Tour',
};
const FEATURED = new Set(['Goa', 'Kashmir', 'Bangkok', 'Ubud Bali']);
const TRENDING: Record<string, number> = { Goa: 2, Kashmir: 3, Bangkok: 3, 'Ubud Bali': 5, Phuket: 7, 'Abu Dhabi': 8, Pokhara: 9, Ella: 10 };

/**
 * Grows the starter catalogue: every destination in the atlas, eight packages and eight
 * photos for each, holiday themes and styles, Indian celebrations and the newer home page blocks.
 * Runs once. It only adds what is missing and only replaces pictures the seeds placed, so edits made
 * in the admin portal are kept, and it can finish a catalogue that an earlier version half filled.
 */
export async function seedExpansion(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [FLAG])) return;
  // Only extends the starter catalogue; an unrelated catalogue is left alone.
  if (!(await queryOne(db, `SELECT id FROM destinations WHERE slug IN ('kerala', 'switzerland') LIMIT 1`))) return;

  const unready = ATLAS.flatMap((country) => country.places).filter((place) => (PHOTOS[place.name]?.length ?? 0) < PHOTOS_NEEDED);
  if (unready.length) {
    logger.warn('Catalogue expansion postponed: photographs are missing', { places: unready.length });
    return;
  }

  logger.info('Expanding the starter catalogue');
  await withTransaction(async (tx) => {
    const terms = await seedTerms(tx);
    await seedDestinations(tx, terms);
    await seedCelebrations(tx);
    await reorderForIndia(tx);
    await seedHome(tx);
    await sharedImagery(tx);
    await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [FLAG, '1']);
  });
  logger.info('Catalogue expansion ready');
}

export async function seedTerms(tx: Executor): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const row of await tx.query<{ id: number; name: string }>('SELECT id, name FROM categories')) ids.set(row.name, row.id);
  for (const [order, item] of TERMS.entries()) {
    const [destination, index] = item.cover;
    const shot = PHOTOS[destination]?.[index] ?? PHOTOS[destination]?.[0];
    const existing = ids.get(item.name);
    if (existing) {
      if (shot) await tx.execute(`UPDATE categories SET image_url = ? WHERE id = ? AND ${STOCK_SQL('image_url')}`, [medium(shot), existing]);
      continue;
    }
    const result = await tx.execute('INSERT INTO categories (type, name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)', [
      item.type, item.name, slugify(item.name), item.description, shot ? medium(shot) : null, order + 10,
    ]);
    ids.set(item.name, result.insertId);
  }
  return ids;
}

async function link(tx: Executor, productId: number, names: string[], terms: Map<string, number>): Promise<void> {
  const rows = [...new Set(names)].flatMap((name) => (terms.has(name) ? [[productId, terms.get(name)]] : []));
  if (rows.length) await tx.execute('INSERT IGNORE INTO product_categories (product_id, category_id) VALUES ?', [rows]);
}

/** Kinds of traveller that some shapes also suit, shared out across destinations so every filter has choices. */
function alsoSuits(key: string, destinationId: number, place: AtlasPlace): string[] {
  const has = (tag: string) => (place.tags as string[]).includes(tag);
  const also: string[] = [];
  if (key === 'budget' && destinationId % 2 === 0) also.push('Solo Travel');
  if (key === 'budget' && (has('heritage') || has('adventure'))) also.push('Student Tours');
  if ((key === 'group' || key === 'weekend') && destinationId % 3 === 0) also.push('Women-only Groups');
  if ((key === 'classic' || key === 'heritage') && destinationId % 4 === 0) also.push('Senior Citizens');
  return also;
}

/** Which eight shapes suit a place: the common ones first, then those that match its character. */
function shapesFor(place: AtlasPlace, destinationId: number): PackageShape[] {
  const has = (tag: string) => (place.tags as string[]).includes(tag);
  const keys = place.existing
    ? ['seniors', 'budget', 'luxury', ...(destinationId % 2 ? ['grand', 'weekend'] : ['weekend', 'grand']), 'friends', 'heritage', 'food']
    : ['classic', 'family', 'honeymoon', 'group', 'budget', 'luxury',
        ...(has('spiritual') ? ['darshan'] : []), ...(has('adventure') ? ['adventure'] : []), ...(has('food') ? ['food'] : []),
        ...(has('heritage') ? ['heritage'] : []), ...(destinationId % 3 ? [] : ['grand']), ...(destinationId % 2 ? ['seniors', 'friends'] : ['weekend', 'seniors']), 'friends', 'weekend', 'grand'];
  return keys.map((key) => SHAPES.find((shape) => shape.key === key)!);
}

/** Rail holidays move by train, so the wording about drivers and private vehicles does not fit. */
const isRail = (place: AtlasPlace) => place.tags.includes('rail');
const RAIL_FLAVOUR = [
  'Settle into your reserved seat and watch the country go by.',
  'Time between trains to walk, eat and look around.',
  'Arrive in the centre of town and stroll to your stay.',
];

function itinerary(place: AtlasPlace, shape: PackageShape, offset: number): [string, string][] {
  const sight = (i: number) => place.sights[(offset + i) % place.sights.length];
  const days: [string, string][] = [[`Arrive in ${place.city}`, `Welcome to ${place.city} and transfer to your stay. Settle in, with an easy first look around if time allows.`]];
  let cursor = 0;
  for (let day = 1; day < shape.days - 1; day++) {
    const first = sight(cursor++);
    const second = shape.days <= 5 ? sight(cursor++) : null;
    const flavour = isRail(place) ? RAIL_FLAVOUR : shape.flavour;
    const visit = isRail(place) ? 'Today’s journey: ' : 'Visit ';
    days.push([first, `${visit}${first}${second ? `, then continue to ${second}` : ''}. ${flavour[(day - 1) % flavour.length]}`]);
  }
  days.push(['Departure', 'Breakfast, a little last-minute shopping if time permits, and transfer for your onward journey.']);
  return days;
}

export async function seedDestinations(tx: Executor, terms: Map<string, number>, countries: AtlasCountry[] = ATLAS): Promise<void> {
  const destinationsCategory = await queryOne<{ id: number }>(tx, `SELECT id FROM gallery_categories WHERE slug = 'destinations'`);
  let order = 0;
  for (const country of countries) {
    for (const [index, place] of country.places.entries()) {
      order++;
      const slug = slugify(place.name);
      const photos = PHOTOS[place.name] ?? [];
      let destination = await queryOne<{ id: number; name: string; imageUrl: string | null; bestTime: string | null }>(
        tx, 'SELECT id, name, image_url, best_time FROM destinations WHERE slug = ?', [slug]);
      if (!destination) {
        if (!photos.length) continue;
        const description = `${place.short}\n\nDays here can take in ${place.sights.slice(0, 4).join(', ')} and more. Every itinerary can be reshaped around your dates, departure city and the people travelling with you.`;
        const result = await tx.execute(
          `INSERT INTO destinations (name, slug, country, region, city, short_description, description, image_url, best_time,
             is_featured, is_trending, trending_rank, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [place.name, slug, country.country, country.region, place.city, place.short, description, large(photos[0]), place.bestTime,
           Number(FEATURED.has(place.name)), Number(place.name in TRENDING), TRENDING[place.name] ?? null, 100 + order + index * 20],
        );
        destination = { id: result.insertId, name: place.name, imageUrl: large(photos[0]), bestTime: place.bestTime };
      } else if (destination.name === place.name && SPECIAL_NAMES[place.name]) {
        await tx.execute('UPDATE destinations SET name = ? WHERE id = ?', [SPECIAL_NAMES[place.name], destination.id]);
      }
      await seedPackages(tx, country, place, destination, terms);
      await destinationImagery(tx, country, place, destination.id, destinationsCategory?.id ?? null, photos, order);
    }
  }
}

async function seedPackages(
  tx: Executor,
  country: AtlasCountry,
  place: AtlasPlace,
  destination: { id: number },
  terms: Map<string, number>,
): Promise<void> {
  const themes = place.tags.map((tag) => TAG_THEMES[tag]);
  const current = await tx.query<{ id: number; slug: string; tourType: string }>('SELECT id, slug, tour_type FROM products WHERE destination_id = ?', [destination.id]);
  // Packages that were already there get themes and a style too, so the new filters cover them.
  for (const product of current.length < PACKAGES_PER_DESTINATION ? current : []) {
    await link(tx, product.id, [...themes.slice(0, 3), product.tourType === 'group' ? 'Escorted Group' : 'Premium Comfort'], terms);
  }

  const taken = new Set(current.map((product) => product.slug));
  const info = country.country === 'India'
    ? 'Carry a government photo ID for every traveller. Some protected areas need permits, which are arranged before departure.'
    : 'Indian passport holders should check the current visa or entry rules and passport validity. We guide you on documents when you enquire.';
  let count = current.length;

  for (const [position, shape] of shapesFor(place, destination.id).entries()) {
    if (count >= PACKAGES_PER_DESTINATION) break;
    const title = shape.title(SPECIAL_NAMES[place.name] ?? place.name).replace(/^Grand (.+?) Grand (Tour|Circle) Explorer$/, 'Grand $1 Explorer');
    const slug = slugify(title);
    if (taken.has(slug)) continue;
    taken.add(slug);

    // Rail sights are listed as a route from the arrival city, so every rail package follows it from the start.
    const offset = isRail(place) ? 0 : (position * 2) % place.sights.length;
    const sights = [0, 1, 2].map((i) => place.sights[(offset + i) % place.sights.length]);
    const price = Math.round((country.perDay * shape.days * shape.multiplier) / 500) * 500;
    const sale = (destination.id + position) % 7 === 0 ? Math.round((price * 0.92) / 500) * 500 : null;
    const summary = shape.summary(shape.days, sights);
    const description = `<p>${escapeText(summary)}</p><p>Tell us your departure city, travel dates and any vegetarian or Jain meal needs. Days, hotel category and sights can all be changed. Prices are indicative and are confirmed with availability.</p>`;
    const sketch = { days: shape.days, tourType: shape.tourType } as Parameters<typeof inclusions>[1];
    const where = { country: country.country } as Parameters<typeof inclusions>[0];

    const product = await tx.execute(
      `INSERT INTO products (title, slug, destination_id, short_description, description, duration_days, duration_nights, price, discount_price,
         holiday_type, adventure_level, tour_type, highlights, inclusions, exclusions, accommodation, travel_info, status,
         published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', UTC_TIMESTAMP() - INTERVAL ? MINUTE)`,
      [title, slug, destination.id, summary, description, shape.days, shape.days - 1, price, sale,
       country.country === 'India' ? 'domestic' : 'international', shape.level, shape.tourType, JSON.stringify([...sights, shape.highlight]),
       JSON.stringify(inclusions(where, sketch).map((line) =>
         isRail(place) && /Private vehicle|Sightseeing by coach/.test(line) ? 'Rail tickets and seat reservations for the journeys listed' : line)), JSON.stringify(exclusions(where)), shape.stay, info,
       60 + ((destination.id * 31 + position * 577) % 40_000)],
    );
    const productId = product.insertId;
    count++;

    await link(tx, productId, [shape.category, ...alsoSuits(shape.key, destination.id, place), shape.style, ...themes.slice(0, 3)], terms);
    const plan = await tx.execute('INSERT INTO itineraries (product_id, title, summary) VALUES (?, ?, ?)', [
      productId, `${title}: ${shape.days}-day itinerary`.slice(0, 200), summary,
    ]);
    await tx.execute('INSERT INTO itinerary_days (itinerary_id, day_number, title, description, activities) VALUES ?', [
      itinerary(place, shape, offset).map(([heading, text], day) => [plan.insertId, day + 1, heading, text, '[]']),
    ]);
  }
}

async function seedCelebrations(tx: Executor): Promise<void> {
  const ids = new Map<string, number>();
  for (const row of await tx.query<{ id: number; name: string }>('SELECT id, name FROM service_offerings')) ids.set(row.name, row.id);
  for (const [order, service] of CELEBRATIONS.entries()) {
    if (ids.has(service.name)) continue;
    const description = service.description.split('\n\n').map((part) => `<p>${escapeText(part)}</p>`).join('');
    const result = await tx.execute(
      `INSERT INTO service_offerings (module, name, slug, tagline, short_description, description, hero_image_url, highlights, status, is_featured, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
      ['events', service.name, slugify(service.name), service.tagline, service.short, description, photo(service.image),
       JSON.stringify(service.highlights), Number(service.featured ?? false), order + 1],
    );
    ids.set(service.name, result.insertId);
  }
  await tx.execute(`UPDATE service_offerings SET name = 'Indian Destination Weddings' WHERE name = 'Destination Weddings' AND module = 'events'`);
  const weddings = ids.get('Destination Weddings');
  if (weddings) ids.set('Indian Destination Weddings', weddings);

  const gallery = await queryOne<{ id: number }>(tx, `SELECT id FROM gallery_categories WHERE slug = 'weddings-and-celebrations'`);
  for (const [i, item] of CELEBRATION_SHOWCASE.entries()) {
    if (!(await queryOne(tx, `SELECT id FROM showcase_items WHERE module = 'events' AND title = ?`, [item.title]))) {
      await tx.execute('INSERT INTO showcase_items (module, offering_id, title, image_url, sort_order) VALUES (?, ?, ?, ?, ?)', [
        'events', ids.get(item.service) ?? null, item.title, photo(item.image, 1200), i,
      ]);
    }
    const title = `${item.gallery.title}: ${item.service.toLowerCase()}`;
    // An earlier version put the Events page photograph here too.
    await tx.execute(`UPDATE gallery_items SET title = ?, alt_text = ?, image_url = ? WHERE title = ? AND ${STOCK_SQL('image_url')}`, [
      item.gallery.title, title, photo(item.gallery.image, 1400), item.title,
    ]);
    if (!(await queryOne(tx, 'SELECT id FROM gallery_items WHERE title = ?', [item.gallery.title]))) {
      await tx.execute('INSERT INTO gallery_items (category_id, title, alt_text, image_url, orientation, sort_order) VALUES (?, ?, ?, ?, ?, ?)', [
        gallery?.id ?? null, item.gallery.title, title, photo(item.gallery.image, 1400), i % 3 === 0 ? 'portrait' : 'landscape', i * 40 + 2,
      ]);
    }
  }
}

/** Wording and ordering that put Indian celebrations first. */
async function reorderForIndia(tx: Executor): Promise<void> {
  const services = await queryOne<{ id: number; config: { items?: { title: string; text?: string }[] } }>(
    tx, `SELECT id, config FROM cms_sections WHERE section_type = 'services' LIMIT 1`);
  const tile = services?.config?.items?.find((item) => item.title === 'Events');
  if (services && tile) {
    tile.text = 'Haldi, sangeet, shaadi, naming ceremonies and every family function.';
    await tx.execute('UPDATE cms_sections SET config = ? WHERE id = ?', [JSON.stringify(services.config), services.id]);
  }
  // The starter inspiration photos move behind the Indian ones.
  const titles = CELEBRATION_SHOWCASE.map((item) => item.title);
  await tx.execute(`UPDATE showcase_items SET sort_order = sort_order + 100 WHERE module = 'events' AND sort_order < 100 AND title NOT IN (?)`, [titles]);
}

/** Adds a home block after the given type, unless a block of its type already exists. */
async function addSection(tx: Executor, after: string, type: string, title: string, subtitle: string | null, config: Record<string, unknown>): Promise<void> {
  if (await queryOne(tx, 'SELECT id FROM cms_sections WHERE section_type = ?', [type])) return;
  const anchor = await queryOne<{ sortOrder: number }>(tx, 'SELECT sort_order FROM cms_sections WHERE section_type = ? ORDER BY sort_order LIMIT 1', [after]);
  const position = (anchor?.sortOrder ?? 0) + 1;
  await tx.execute('UPDATE cms_sections SET sort_order = sort_order + 1 WHERE sort_order >= ?', [position]);
  await tx.execute('INSERT INTO cms_sections (section_type, title, subtitle, config, sort_order) VALUES (?, ?, ?, ?, ?)', [
    type, title, subtitle, JSON.stringify(config), position,
  ]);
}

async function seedHome(tx: Executor): Promise<void> {
  await addSection(tx, 'hero', 'destination_marquee', 'Where India is heading', null, { limit: 24 });
  await addSection(tx, 'services', 'season_finder', 'Where to go, month by month', 'Summer holidays, the Diwali break or a December wedding trip: pick your month.', { eyebrow: 'Season finder' });
  await addSection(tx, 'featured_destinations', 'categories', 'Find your kind of holiday', 'Browse by who is travelling, what you love and how you like to travel.', { eyebrow: 'Themes and styles' });
  await addSection(tx, 'events_spotlight', 'video_moments', 'Feel it before you go', null, {
    eyebrow: 'Moments',
    items: [
      { title: 'Celebrations', text: 'Weddings and family functions', videoUrl: '/videos/celebration-decor.mp4', url: '/events' },
      { title: 'Take off', text: 'International journeys', videoUrl: '/videos/tropical-flight.mp4', url: '/destinations' },
      { title: 'Golden evenings', text: 'Private boats and charters', videoUrl: '/videos/sunset-bay.mp4', url: '/charters' },
      { title: 'Off to work', text: 'Meetings and incentives', videoUrl: '/videos/boardroom-meeting.mp4', url: '/mice' },
    ],
  });

  // The island clip opens the home page, so it is not repeated further down.
  const moments = await queryOne<{ id: number; config: { items?: { videoUrl?: string }[] } }>(
    tx, `SELECT id, config FROM cms_sections WHERE section_type = 'video_moments' LIMIT 1`);
  if (moments?.config.items?.some((item) => item.videoUrl === '/videos/island-view.mp4')) {
    moments.config.items = moments.config.items.filter((item) => item.videoUrl !== '/videos/island-view.mp4');
    await tx.execute('UPDATE cms_sections SET config = ? WHERE id = ?', [JSON.stringify(moments.config), moments.id]);
  }

  await tx.execute(`UPDATE cms_sections SET subtitle = 'Eight ways to see each one.' WHERE section_type = 'featured_destinations' AND subtitle = 'Each destination has four starting itineraries.'`);
  await tx.execute(
    `UPDATE cms_sections SET title = 'Shaadi to griha pravesh', subtitle = 'Every Indian celebration, planned with the travel, the rituals and the feast in mind.',
       config = JSON_SET(config, '$.limit', 12) WHERE section_type = 'events_spotlight' AND title = 'Weddings and celebrations'`,
  );

  const banners = [
    ['Shaadi, sangeet and every celebration', 'Weddings and family functions the Indian way, at home or by the sea.', photo('1774024051129-90d3fb8e30fe', 2400), 'Plan a celebration', '/events'],
    ['Your next family yaadein start here', 'Summer breaks, Diwali getaways and honeymoons across thirteen countries.', '/videos/island-view.mp4', 'Explore holidays', '/holidays'],
  ];
  for (const [title, subtitle, image, label, url] of banners) {
    if (await queryOne(tx, 'SELECT id FROM cms_banners WHERE title = ?', [title])) continue;
    await tx.execute(
      `INSERT INTO cms_banners (placement, title, subtitle, image_url, cta_label, cta_url, sort_order) VALUES ('hero', ?, ?, ?, ?, ?, 0)`,
      [title, subtitle, image, label, url],
    );
  }
  // Holiday slides open the home page; celebrations follow.
  await tx.execute(
    `UPDATE cms_banners SET sort_order = CASE
       WHEN title = 'Your next family yaadein start here' THEN 0
       WHEN title = 'Travel planned around you' THEN 1
       WHEN title = 'Slow water, green hills' THEN 2
       WHEN title = 'Shaadi, sangeet and every celebration' THEN 3
       WHEN title = 'Celebrate somewhere remarkable' THEN 4
       ELSE sort_order END
     WHERE placement = 'hero'`,
  );
}
