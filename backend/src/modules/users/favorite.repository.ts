import { db } from '../../database/connection';

export const favoriteRepository = {
  async add(userId: number, productId: number): Promise<boolean> {
    const result = await db.execute('INSERT IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)', [userId, productId]);
    return result.affectedRows > 0;
  },

  async remove(userId: number, productId: number): Promise<boolean> {
    const result = await db.execute('DELETE FROM favorites WHERE user_id = ? AND product_id = ?', [userId, productId]);
    return result.affectedRows > 0;
  },

  /** Saved product ids, most recently saved first. */
  async listProductIds(userId: number): Promise<number[]> {
    const rows = await db.query<{ productId: number }>('SELECT product_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return rows.map((row) => row.productId);
  },

  async count(userId: number): Promise<number> {
    const [row] = await db.query<{ total: number }>('SELECT COUNT(*) AS total FROM favorites WHERE user_id = ?', [userId]);
    return row?.total ?? 0;
  },
};
