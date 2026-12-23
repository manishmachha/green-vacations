import { PermissionCode, RoleCode } from '../../core/constants/access';
import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { buildUpdateSet, toJson } from '../../core/utils/sql';
import { AuthContextResult, UserListFilters, UserPreferences, UserRecord } from './user.types';

const USER_SELECT = `
  SELECT u.id, u.role_id, r.code AS role_code, r.name AS role_name, r.is_admin,
         u.email, u.password_hash, u.first_name, u.last_name, u.phone, u.avatar_url,
         u.preferences, u.is_active, u.last_login_at, u.created_at
    FROM users u
    JOIN roles r ON r.id = u.role_id`;

/** All SQL that touches the users, roles and permissions tables. */
export const userRepository = {
  async findById(id: number, executor: Executor = db): Promise<UserRecord | null> {
    return queryOne<UserRecord>(executor, `${USER_SELECT} WHERE u.id = ?`, [id]);
  },

  async findByEmail(email: string, executor: Executor = db): Promise<UserRecord | null> {
    return queryOne<UserRecord>(executor, `${USER_SELECT} WHERE u.email = ?`, [email]);
  },

  async findPermissionsForRole(roleId: number, executor: Executor = db): Promise<PermissionCode[]> {
    const rows = await executor.query<{ code: PermissionCode }>(
      `SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
      [roleId],
    );
    return rows.map((row) => row.code);
  },

  /** Loads what the authorization middleware needs for one request. */
  async findAuthContext(id: number): Promise<AuthContextResult | null> {
    const user = await userRepository.findById(id);
    if (!user) {
      return null;
    }
    const permissions = await userRepository.findPermissionsForRole(user.roleId);
    return {
      isActive: user.isActive,
      context: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roleCode: user.roleCode,
        isAdmin: user.isAdmin,
        permissions,
      },
    };
  },

  async findRoleIdByCode(code: RoleCode | string, executor: Executor = db): Promise<number | null> {
    const row = await queryOne<{ id: number }>(executor, 'SELECT id FROM roles WHERE code = ?', [code]);
    return row?.id ?? null;
  },

  async listAdminRoles(): Promise<{ id: number; code: string; name: string; description: string | null }[]> {
    return db.query('SELECT id, code, name, description FROM roles WHERE is_admin = 1 ORDER BY id');
  },

  async create(
    data: {
      roleId: number;
      email: string;
      passwordHash: string;
      firstName: string;
      lastName: string;
      phone?: string | null;
    },
    executor: Executor = db,
  ): Promise<number> {
    const result = await executor.execute(
      `INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?, ?)`,
      [data.roleId, data.email, data.passwordHash, data.firstName, data.lastName, data.phone ?? null],
    );
    return result.insertId;
  },

  async updateProfile(
    id: number,
    fields: { firstName?: string; lastName?: string; phone?: string | null; avatarUrl?: string | null; preferences?: UserPreferences },
  ): Promise<void> {
    const update = buildUpdateSet({
      first_name: fields.firstName,
      last_name: fields.lastName,
      phone: fields.phone,
      avatar_url: fields.avatarUrl,
      preferences: toJson(fields.preferences),
    });
    if (update) {
      await db.execute(`UPDATE users SET ${update.clause} WHERE id = ?`, [...update.values, id]);
    }
  },

  /** Staff-level edits (role, status, name) made from the admin portal. */
  async updateByAdmin(
    id: number,
    fields: { roleId?: number; isActive?: boolean; firstName?: string; lastName?: string; phone?: string },
  ): Promise<void> {
    const update = buildUpdateSet({
      role_id: fields.roleId,
      is_active: fields.isActive === undefined ? undefined : Number(fields.isActive),
      first_name: fields.firstName,
      last_name: fields.lastName,
      phone: fields.phone,
    });
    if (update) {
      await db.execute(`UPDATE users SET ${update.clause} WHERE id = ?`, [...update.values, id]);
    }
  },

  async updatePasswordHash(id: number, passwordHash: string, executor: Executor = db): Promise<void> {
    await executor.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
  },

  async touchLastLogin(id: number): Promise<void> {
    await db.execute('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [id]);
  },

  async countActiveSuperAdmins(): Promise<number> {
    const row = await queryOne<{ total: number }>(
      db,
      `SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code = 'super_admin' AND u.is_active = 1`,
    );
    return row?.total ?? 0;
  },

  async list(filters: UserListFilters, page: PageRequest): Promise<{ rows: UserRecord[]; total: number }> {
    const conditions = [filters.scope === 'admins' ? 'r.is_admin = 1' : 'r.is_admin = 0'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('(u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR CONCAT(u.first_name, \' \', u.last_name) LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern, pattern, pattern);
    }
    if (filters.isActive !== undefined) {
      conditions.push('u.is_active = ?');
      params.push(Number(filters.isActive));
    }
    if (filters.roleCode) {
      conditions.push('r.code = ?');
      params.push(filters.roleCode);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(
      db,
      `SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id ${where}`,
      params,
    );
    const rows = await db.query<UserRecord>(`${USER_SELECT} ${where} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`, [
      ...params,
      page.pageSize,
      page.offset,
    ]);
    return { rows, total: count?.total ?? 0 };
  },

  async recentCustomers(limit: number): Promise<UserRecord[]> {
    return db.query<UserRecord>(`${USER_SELECT} WHERE r.is_admin = 0 ORDER BY u.created_at DESC LIMIT ?`, [limit]);
  },

  async countCustomers(): Promise<number> {
    const row = await queryOne<{ total: number }>(
      db,
      'SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id WHERE r.is_admin = 0',
    );
    return row?.total ?? 0;
  },

  // -- Password reset tokens ------------------------------------------------
  async createResetToken(userId: number, tokenHash: string, expiresAt: Date): Promise<void> {
    await db.execute('UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL', [userId]);
    await db.execute('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)', [
      userId,
      tokenHash,
      expiresAt,
    ]);
  },

  async findValidResetToken(tokenHash: string): Promise<{ id: number; userId: number } | null> {
    return queryOne(
      db,
      'SELECT id, user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()',
      [tokenHash],
    );
  },

  async markResetTokenUsed(id: number, executor: Executor = db): Promise<void> {
    await executor.execute('UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE id = ?', [id]);
  },
};
