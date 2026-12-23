import { db } from '../../database/connection';
import { logger } from '../utils/logger';

/** How long a read is reused before settings are fetched again (another instance may have saved). */
const TTL_MS = 30_000;
let cache: Record<string, string> | null = null;
let loadedAt = 0;

/**
 * Cached view of the `site_settings` table, so frequently asked questions (are prices
 * shown? which mailbox?) do not cost a query on every request. Saving invalidates it.
 */
export const siteSettings = {
  async all(): Promise<Record<string, string>> {
    if (cache && Date.now() - loadedAt < TTL_MS) return cache;
    try {
      const rows = await db.query<{ settingKey: string; settingValue: string | null }>('SELECT setting_key, setting_value FROM site_settings');
      cache = Object.fromEntries(rows.map((row) => [row.settingKey, row.settingValue ?? '']));
      loadedAt = Date.now();
    } catch (error) {
      logger.debug('Could not load site settings', { message: (error as Error).message });
      return cache ?? {};
    }
    return cache;
  },

  /** The price master switch. Prices are shown unless an administrator switched them off. */
  async showPrices(): Promise<boolean> {
    return (await siteSettings.all())['showPrices'] !== 'false';
  },

  invalidate(): void {
    cache = null;
    loadedAt = 0;
  },
};
