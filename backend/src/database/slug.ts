import { slugify } from '../core/utils/slugify';
import { DuplicateSlugException } from '../core/exceptions';
import { Executor, db, queryOne } from './connection';

/** Tables that own a unique `slug` column. A whitelist keeps table names out of user control. */
type SluggedTable = 'gallery_categories' | 'products' | 'categories' | 'destinations' | 'offers' | 'cms_pages' | 'cms_collections' | 'service_offerings';

async function slugExists(table: SluggedTable, slug: string, excludeId: number | undefined, executor: Executor): Promise<boolean> {
  const row = await queryOne(executor, `SELECT id FROM ${table} WHERE slug = ? ${excludeId ? 'AND id <> ?' : ''} LIMIT 1`, excludeId ? [slug, excludeId] : [slug]);
  return row !== null;
}

/**
 * Resolves the slug to store.
 * - An explicitly provided slug must be unique, otherwise a duplicate error is raised.
 * - A slug derived from the title gets a numeric suffix until it is unique.
 */
export async function resolveSlug(
  table: SluggedTable,
  options: { provided?: string; title: string; excludeId?: number; resource: string },
  executor: Executor = db,
): Promise<string> {
  if (options.provided) {
    if (await slugExists(table, options.provided, options.excludeId, executor)) {
      throw new DuplicateSlugException(options.resource, options.provided);
    }
    return options.provided;
  }
  const base = slugify(options.title) || 'item';
  let candidate = base;
  for (let suffix = 2; await slugExists(table, candidate, options.excludeId, executor); suffix += 1) {
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}
