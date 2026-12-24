/**
 * Adds the longer information to services, destinations, packages and pages. Each value is only
 * written where the seeded text is still untouched (or empty), so administrator edits are kept.
 */
import { logger } from '../../core/utils/logger';
import { Executor, db, queryOne, withTransaction } from '../connection';
import { escapeText } from './content.seed';
import { ATLAS, AtlasPlace } from './content/atlas';
import { CELEBRATIONS } from './content/celebrations';
import { EUROPE } from './content/destinations-europe';
import { INDIA } from './content/destinations-india';
import { WORLD } from './content/destinations-world';
import { PAGES } from './content/pages';
import { SERVICES } from './content/services';
import { SPECIAL_NAMES } from './expansion.seed';
import { PAGE_STORIES } from './content/stories-pages';
import { COUNTRY_FACTS, CountryFacts } from './content/stories-places';
import { MODULE_DEFAULTS, Pair, SERVICE_STORIES, ServiceStory } from './content/stories-services';

const FLAG = 'stories_v1';
/** Set by the catalogue expansion; until then there are records still to come. */
const CATALOGUE_FLAG = 'catalogue_v3';

const paragraphs = (text: string) => text.split('\n\n').map((part) => `<p>${escapeText(part)}</p>`).join('');
const strongList = (items: Pair[]) => items.map(([title, text]) => `<li><strong>${escapeText(title)}</strong>${escapeText(text)}</li>`).join('');
const tickList = (items: string[]) => `<ul class="ticks">${items.map((item) => `<li>${escapeText(item)}</li>`).join('')}</ul>`;
const questions = (items: Pair[]) =>
  `<h2>Common questions</h2>${items.map(([q, a]) => `<details><summary>${escapeText(q)}</summary><p>${escapeText(a)}</p></details>`).join('')}`;

export async function seedStories(): Promise<void> {
  if (await queryOne(db, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [FLAG])) return;

  await withTransaction(async (tx) => {
    await serviceStories(tx);
    await placeStories(tx);
    await pageStories(tx);
    if (await queryOne(tx, 'SELECT setting_key FROM site_settings WHERE setting_key = ?', [CATALOGUE_FLAG])) {
      await tx.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)', [FLAG, '1']);
    }
  });
  logger.info('Page information is in place');
}

function serviceHtml(module: 'events' | 'mice' | 'charters', original: string, story: ServiceStory): string {
  const plan = story.plan ?? MODULE_DEFAULTS[module].plan;
  return [
    paragraphs(original),
    ...(story.lead ?? []).map((part) => `<p>${escapeText(part)}</p>`),
    `<h2>${escapeText(story.heading)}</h2><ul>${strongList(story.formats)}</ul>`,
    story.layouts ? `<h2>${module === 'mice' ? 'Set-ups to choose from' : 'Layouts'}</h2><ul>${strongList(story.layouts)}</ul>` : '',
    `<h2>How the planning runs</h2><ol>${strongList(plan)}</ol>`,
    `<h2>What to tell us</h2>${tickList(story.brief ?? MODULE_DEFAULTS[module].brief)}`,
    questions(story.faqs),
  ].join('');
}

async function serviceStories(tx: Executor): Promise<void> {
  const originals = new Map([...SERVICES, ...CELEBRATIONS].map((service) => [service.name, service.description]));
  // Renamed by the catalogue expansion.
  originals.set('Indian Destination Weddings', originals.get('Destination Weddings')!);

  const rows = await tx.query<{ id: number; name: string; module: 'events' | 'mice' | 'charters'; description: string | null }>(
    'SELECT id, name, module, description FROM service_offerings');
  for (const row of rows) {
    const story = SERVICE_STORIES[row.name === 'Destination Weddings' ? 'Indian Destination Weddings' : row.name];
    const original = originals.get(row.name);
    if (!story || !original || row.description !== paragraphs(original)) continue;
    await tx.execute('UPDATE service_offerings SET description = ? WHERE id = ?', [serviceHtml(row.module, original, story), row.id]);
  }
}

function placeHtml(original: string, name: string, place: AtlasPlace, country: string, facts: CountryFacts): string {
  const fact = (title: string, text: string) => `<div><dt>${title}</dt><dd>${escapeText(text)}</dd></div>`;
  return [
    paragraphs(original),
    `<h2>Things to see and do</h2>${tickList(place.sights)}`,
    '<h2>Know before you go</h2><dl class="facts">',
    fact('Best time', place.bestTime),
    fact(country === 'India' ? 'Getting there' : 'Flying from India', facts.flight),
    fact('Money', facts.currency),
    fact('Language', facts.language),
    fact('Time', facts.time),
    fact('Power plugs', facts.plugs),
    fact('Entry', facts.entry),
    fact('Food', facts.food),
    '</dl>',
    questions([
      [`When is the best time to visit ${name}?`, `${place.bestTime} is the usual recommendation. Other months can be quieter and cheaper, with more chance of rain, heat or closures.`],
      [`How many days do I need in ${name}?`, 'A long weekend covers the highlights; five to seven days leaves room to slow down. Each package below shows its length.'],
      ['Anything else to keep in mind?', facts.tip],
    ]),
  ].join('');
}

export async function placeStories(tx: Executor): Promise<void> {
  const starter = new Set([...INDIA, ...EUROPE, ...WORLD].map((destination) => destination.description));
  // Country-wide places are listed in the atlas under the country's name and shown as "… Grand Tour".
  const places = new Map(ATLAS.flatMap((country) => country.places.map((place) => [SPECIAL_NAMES[place.name] ?? place.name, { place, country: country.country }] as const)));

  const rows = await tx.query<{ id: number; name: string; country: string; description: string | null }>(
    'SELECT id, name, country, description FROM destinations');
  for (const row of rows) {
    const match = places.get(row.name);
    const facts = COUNTRY_FACTS[row.country];
    if (facts) {
      const info = [
        `Entry: ${facts.entry}`, `Flights: ${facts.flight}`, `Money: ${facts.currency}`, `Time: ${facts.time}`,
        `Power plugs: ${facts.plugs}`, `Food: ${facts.food}`, facts.tip,
      ].join('\n');
      await tx.execute(
        `UPDATE products SET travel_info = ? WHERE destination_id = ? AND (travel_info IS NULL OR travel_info = '')`, [info, row.id]);
    }
    if (!match || !facts || !row.description) continue;
    const untouched = starter.has(row.description) || row.description.startsWith(`${match.place.short}\n\nDays here can take in`);
    if (!untouched) continue;
    await tx.execute('UPDATE destinations SET description = ? WHERE id = ?', [placeHtml(row.description, row.name, match.place, match.country, facts), row.id]);
  }
}

async function pageStories(tx: Executor): Promise<void> {
  const seeded = new Map(PAGES.map((page) => [page.slug, page.content ?? '']));
  for (const [slug, story] of Object.entries(PAGE_STORIES)) {
    const row = await queryOne<{ id: number; content: string | null }>(tx, 'SELECT id, content FROM cms_pages WHERE slug = ?', [slug]);
    if (!row || (row.content ?? '') !== (seeded.get(slug) ?? '')) continue;
    await tx.execute('UPDATE cms_pages SET content = ? WHERE id = ?', [`${row.content ?? ''}${story}`, row.id]);
  }
}
