import { ActivityType } from '../../core/constants/catalog';
import { db } from '../../database/connection';
import { UserActivityDto } from './user.types';

/** Writes and reads the per-user activity trail (history, searches, views). */
export const activityRepository = {
  async record(userId: number, type: ActivityType, details: { productId?: number; searchQuery?: string } = {}): Promise<void> {
    await db.execute('INSERT INTO user_activity (user_id, activity_type, product_id, search_query) VALUES (?, ?, ?, ?)', [
      userId,
      type,
      details.productId ?? null,
      details.searchQuery ?? null,
    ]);
  },

  async listForUser(userId: number, limit: number, types?: ActivityType[]): Promise<UserActivityDto[]> {
    const typeFilter = types?.length ? 'AND a.activity_type IN (?)' : '';
    const params: unknown[] = types?.length ? [userId, types, limit] : [userId, limit];
    return db.query<UserActivityDto>(
      `SELECT a.id, a.activity_type, a.product_id, p.title AS product_title, p.slug AS product_slug,
              a.search_query, a.created_at
         FROM user_activity a
         LEFT JOIN products p ON p.id = a.product_id
        WHERE a.user_id = ? ${typeFilter}
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT ?`,
      params,
    );
  },

  /** Distinct recent search phrases, newest first. */
  async recentSearches(userId: number, limit: number): Promise<{ searchQuery: string; lastSearchedAt: string }[]> {
    return db.query(
      `SELECT search_query, MAX(created_at) AS last_searched_at
         FROM user_activity
        WHERE user_id = ? AND activity_type = 'search' AND search_query IS NOT NULL
        GROUP BY search_query
        ORDER BY last_searched_at DESC
        LIMIT ?`,
      [userId, limit],
    );
  },

  async clearSearches(userId: number): Promise<void> {
    await db.execute(`DELETE FROM user_activity WHERE user_id = ? AND activity_type = 'search'`, [userId]);
  },

  async clearViews(userId: number): Promise<void> {
    await db.execute(`DELETE FROM user_activity WHERE user_id = ? AND activity_type = 'view_product'`, [userId]);
  },

  /** Product ids the user viewed or saved most recently, for personalisation. */
  async recentProductSignals(userId: number, limit: number): Promise<number[]> {
    const rows = await db.query<{ productId: number }>(
      `SELECT product_id FROM user_activity
        WHERE user_id = ? AND product_id IS NOT NULL AND activity_type IN ('view_product', 'favorite_added')
        ORDER BY created_at DESC LIMIT ?`,
      [userId, limit],
    );
    return rows.map((row) => row.productId);
  },
};
