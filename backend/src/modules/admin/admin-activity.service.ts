import { db } from '../../database/connection';
import { alerts } from '../../core/notifications';
import { logger } from '../../core/utils/logger';

/** Changes that touch accounts, settings or remove important records are emailed straight away. */
const SENSITIVE_AREAS = new Set(['staff', 'user', 'settings']);
const SENSITIVE_DELETES = new Set(['product', 'destination', 'offer', 'enquiry', 'review', 'booking']);

/**
 * Audit trail of administrative changes, shown on the dashboard.
 * Logging must never break the operation being logged, so failures are only reported.
 */
export const adminActivityService = {
  async log(adminId: number, action: 'create' | 'update' | 'delete' | 'publish' | 'unpublish' | 'status', entityType: string, entityId: number | null, summary: string): Promise<void> {
    try {
      await db.execute('INSERT INTO admin_activity_log (admin_id, action, entity_type, entity_id, summary) VALUES (?, ?, ?, ?, ?)', [
        adminId,
        action,
        entityType,
        entityId,
        summary.slice(0, 255),
      ]);
    } catch (error) {
      logger.warn('Could not write admin activity log', { message: (error as Error).message });
    }
    if (SENSITIVE_AREAS.has(entityType) || (action === 'delete' && SENSITIVE_DELETES.has(entityType))) {
      try {
        const [admin] = await db.query<{ name: string }>("SELECT CONCAT(first_name, ' ', last_name) AS name FROM users WHERE id = ?", [adminId]);
        alerts.adminAction({ adminName: admin?.name ?? null, action, entityType, summary });
      } catch {
        alerts.adminAction({ adminName: null, action, entityType, summary });
      }
    }
  },

  async recent(limit: number) {
    return db.query<{ id: number; action: string; entityType: string; entityId: number | null; summary: string; createdAt: string; adminName: string | null }>(
      `SELECT l.id, l.action, l.entity_type, l.entity_id, l.summary, l.created_at,
              CONCAT(u.first_name, ' ', u.last_name) AS admin_name
         FROM admin_activity_log l LEFT JOIN users u ON u.id = l.admin_id
        ORDER BY l.created_at DESC, l.id DESC LIMIT ?`,
      [limit],
    );
  },
};
