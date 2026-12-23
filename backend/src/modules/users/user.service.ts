import bcrypt from 'bcryptjs';
import { Role } from '../../core/constants/access';
import { BCRYPT_ROUNDS } from '../../core/constants/catalog';
import {
  DuplicateEmailException,
  ForbiddenException,
  InvalidCredentialsException,
  InvalidPasswordException,
  InvalidRequestException,
  ProductNotFoundException,
  UserNotFoundException,
  ValidationException,
} from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { alerts } from '../../core/notifications';
import { db } from '../../database/connection';
import { adminActivityService } from '../admin/admin-activity.service';
import { productRepository } from '../products/product.repository';
import { toProductCard } from '../products/product.service';
import { activityRepository } from './activity.repository';
import { favoriteRepository } from './favorite.repository';
import { toUserDto } from './user.mapper';
import { userRepository } from './user.repository';
import { UserListFilters, UserPreferences, UserRecord } from './user.types';

async function requireUser(id: number): Promise<UserRecord> {
  const user = await userRepository.findById(id);
  if (!user) throw new UserNotFoundException(id);
  return user;
}

export const userService = {
  // -- Self-service ---------------------------------------------------------
  async getProfile(userId: number) {
    const user = await requireUser(userId);
    return toUserDto(user, await userRepository.findPermissionsForRole(user.roleId));
  },

  async updateProfile(
    userId: number,
    fields: { firstName?: string; lastName?: string; phone?: string | null; avatarUrl?: string | null; preferences?: UserPreferences },
  ) {
    await userRepository.updateProfile(userId, fields);
    await activityRepository.record(userId, 'profile_updated');
    return userService.getProfile(userId);
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await requireUser(userId);
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new InvalidCredentialsException();
    }
    if (currentPassword === newPassword) {
      throw new InvalidPasswordException('The new password must be different from the current one.');
    }
    await userRepository.updatePasswordHash(userId, await bcrypt.hash(newPassword, BCRYPT_ROUNDS));
    await activityRepository.record(userId, 'password_changed');
    alerts.passwordChanged(user, 'account settings');
  },

  // -- Favorites ------------------------------------------------------------
  favoriteIds: (userId: number) => favoriteRepository.listProductIds(userId),

  async listFavorites(userId: number) {
    const ids = await favoriteRepository.listProductIds(userId);
    return (await productRepository.findPublishedByIds(ids)).map(toProductCard);
  },

  async addFavorite(userId: number, productId: number) {
    if (!(await productRepository.adminFindById(productId))) {
      throw new ProductNotFoundException(productId);
    }
    if (await favoriteRepository.add(userId, productId)) {
      await activityRepository.record(userId, 'favorite_added', { productId });
    }
  },

  async removeFavorite(userId: number, productId: number) {
    if (await favoriteRepository.remove(userId, productId)) {
      await activityRepository.record(userId, 'favorite_removed', { productId });
    }
  },

  // -- History --------------------------------------------------------------
  async recentlyViewed(userId: number, limit: number) {
    const rows = await db.query<{ productId: number }>(
      `SELECT product_id FROM user_activity WHERE user_id = ? AND activity_type = 'view_product' AND product_id IS NOT NULL
        GROUP BY product_id ORDER BY MAX(created_at) DESC LIMIT ?`,
      [userId, limit],
    );
    return (await productRepository.findPublishedByIds(rows.map((row) => row.productId))).map(toProductCard);
  },

  recentSearches: (userId: number, limit: number) => activityRepository.recentSearches(userId, limit),
  clearSearches: (userId: number) => activityRepository.clearSearches(userId),
  clearViews: (userId: number) => activityRepository.clearViews(userId),
  activityTimeline: (userId: number, limit: number) => activityRepository.listForUser(userId, limit),

  async accountSummary(userId: number) {
    const [favorites, viewed, searches] = await Promise.all([
      favoriteRepository.count(userId),
      userService.recentlyViewed(userId, 50),
      activityRepository.recentSearches(userId, 50),
    ]);
    return { savedCount: favorites, viewedCount: viewed.length, searchCount: searches.length };
  },

  // -- Admin: customers -----------------------------------------------------
  async listCustomers(filters: Omit<UserListFilters, 'scope'> & { page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await userRepository.list({ ...filters, scope: 'customers' }, page);
    return buildPagedResult(rows.map((row) => toUserDto(row)), page.page, page.pageSize, total);
  },

  async getCustomer(id: number) {
    const user = await requireUser(id);
    if (user.isAdmin) throw new UserNotFoundException(id);
    const [activity, savedCount] = await Promise.all([activityRepository.listForUser(id, 30), favoriteRepository.count(id)]);
    return { ...toUserDto(user), savedCount, activity };
  },

  async setCustomerActive(id: number, isActive: boolean, adminId: number) {
    const user = await requireUser(id);
    if (user.isAdmin) throw new UserNotFoundException(id);
    await userRepository.updateByAdmin(id, { isActive });
    await adminActivityService.log(adminId, 'status', 'user', id, `${isActive ? 'Activated' : 'Deactivated'} user ${user.email}`);
    return toUserDto(await requireUser(id));
  },

  // -- Admin: staff ---------------------------------------------------------
  async listStaff(filters: Omit<UserListFilters, 'scope'> & { page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await userRepository.list({ ...filters, scope: 'admins' }, page);
    return buildPagedResult(rows.map((row) => toUserDto(row)), page.page, page.pageSize, total);
  },

  listRoles: () => userRepository.listAdminRoles(),

  async createStaff(
    input: { email: string; password: string; firstName: string; lastName: string; phone: string; roleCode: string },
    adminId: number,
  ) {
    if (await userRepository.findByEmail(input.email)) throw new DuplicateEmailException();
    const roleId = await userRepository.findRoleIdByCode(input.roleCode);
    if (!roleId) {
      throw new ValidationException([{ field: 'roleCode', code: 'INVALID_ROLE', message: 'Unknown role.' }]);
    }
    const id = await userRepository.create({
      roleId,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
    });
    await adminActivityService.log(adminId, 'create', 'staff', id, `Created ${input.roleCode} account for ${input.email}`);
    return toUserDto(await requireUser(id));
  },

  async updateStaff(
    id: number,
    input: { firstName?: string; lastName?: string; phone?: string; roleCode?: string; isActive?: boolean; password?: string },
    actor: { id: number },
  ) {
    const target = await requireUser(id);
    if (!target.isAdmin) throw new UserNotFoundException(id);

    const losesSuperAdmin =
      target.roleCode === Role.SUPER_ADMIN &&
      ((input.roleCode !== undefined && input.roleCode !== Role.SUPER_ADMIN) || input.isActive === false);
    if (losesSuperAdmin && (await userRepository.countActiveSuperAdmins()) <= 1) {
      throw new InvalidRequestException('At least one active Super Admin must remain.');
    }
    if (id === actor.id && input.isActive === false) {
      throw new ForbiddenException('You cannot deactivate your own account.');
    }
    if (id === actor.id && input.roleCode !== undefined && input.roleCode !== target.roleCode) {
      throw new ForbiddenException('You cannot change your own role.');
    }

    let roleId: number | undefined;
    if (input.roleCode) {
      const foundRoleId = await userRepository.findRoleIdByCode(input.roleCode);
      if (!foundRoleId) {
        throw new ValidationException([{ field: 'roleCode', code: 'INVALID_ROLE', message: 'Unknown role.' }]);
      }
      roleId = foundRoleId;
    }
    await userRepository.updateByAdmin(id, { roleId, isActive: input.isActive, firstName: input.firstName, lastName: input.lastName, phone: input.phone });
    if (input.password) {
      await userRepository.updatePasswordHash(id, await bcrypt.hash(input.password, BCRYPT_ROUNDS));
    }
    await adminActivityService.log(actor.id, 'update', 'staff', id, `Updated staff account ${target.email}`);
    return toUserDto(await requireUser(id));
  },
};
