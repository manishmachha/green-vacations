import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { Permission, ROLE_DEFINITIONS, Role } from '../../core/constants/access';
import { BCRYPT_ROUNDS } from '../../core/constants/catalog';
import { logger } from '../../core/utils/logger';
import { db, queryOne, withTransaction } from '../connection';

/** Roles, permissions and their mapping. Safe to re-run: it converges to the definitions in code. */
export async function seedRolesAndPermissions(): Promise<void> {
  await withTransaction(async (tx) => {
    for (const code of Object.values(Permission)) {
      await tx.execute('INSERT INTO permissions (code) VALUES (?) ON DUPLICATE KEY UPDATE code = code', [code]);
    }
    for (const role of ROLE_DEFINITIONS) {
      await tx.execute(
        `INSERT INTO roles (code, name, description, is_admin) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), is_admin = VALUES(is_admin)`,
        [role.code, role.name, role.description, Number(role.isAdmin)],
      );
      const [roleRow] = await tx.query<{ id: number }>('SELECT id FROM roles WHERE code = ?', [role.code]);
      await tx.execute('DELETE FROM role_permissions WHERE role_id = ?', [roleRow.id]);
      if (role.permissions.length) {
        await tx.execute(
          'INSERT INTO role_permissions (role_id, permission_id) SELECT ?, id FROM permissions WHERE code IN (?)',
          [roleRow.id, role.permissions],
        );
      }
    }
  });
}

/**
 * Creates the first Super Admin from ADMIN_EMAIL / ADMIN_PASSWORD when no
 * Super Admin exists yet. Credentials come from the environment, never from code.
 */
export async function seedSuperAdmin(): Promise<void> {
  const existing = await queryOne<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code = ?`,
    [Role.SUPER_ADMIN],
  );
  if ((existing?.total ?? 0) > 0) {
    return;
  }
  if (!env.adminEmail || !env.adminPassword) {
    logger.warn('No Super Admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart to create one.');
    return;
  }
  const role = await queryOne<{ id: number }>(db, 'SELECT id FROM roles WHERE code = ?', [Role.SUPER_ADMIN]);
  await db.execute(
    'INSERT INTO users (role_id, email, password_hash, first_name, last_name) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE role_id = VALUES(role_id)',
    [role!.id, env.adminEmail.toLowerCase(), await bcrypt.hash(env.adminPassword, BCRYPT_ROUNDS), 'Super', 'Admin'],
  );
  logger.info('Super Admin account created from environment configuration');
}

const RESET_SETTING = 'admin_reset_applied';

/**
 * One-shot admin recovery driven by ADMIN_FORCE_RESET. Each new key value is applied exactly once,
 * so a password later changed inside the portal is never overwritten on restart.
 */
export async function applyAdminReset(): Promise<void> {
  if (!env.adminResetKey || !env.adminEmail || !env.adminPassword) return;
  const applied = await queryOne<{ settingValue: string }>(db, 'SELECT setting_value FROM site_settings WHERE setting_key = ?', [RESET_SETTING]);
  if (applied?.settingValue === env.adminResetKey) return;
  const role = await queryOne<{ id: number }>(db, 'SELECT id FROM roles WHERE code = ?', [Role.SUPER_ADMIN]);
  const passwordHash = await bcrypt.hash(env.adminPassword, BCRYPT_ROUNDS);
  await db.execute(
    `INSERT INTO users (role_id, email, password_hash, first_name, last_name) VALUES (?, ?, ?, 'Site', 'Admin')
     ON DUPLICATE KEY UPDATE role_id = VALUES(role_id), password_hash = VALUES(password_hash), is_active = 1`,
    [role!.id, env.adminEmail.toLowerCase(), passwordHash],
  );
  await db.execute(
    'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
    [RESET_SETTING, env.adminResetKey],
  );
  logger.info('Admin account credentials applied from ADMIN_FORCE_RESET');
}
