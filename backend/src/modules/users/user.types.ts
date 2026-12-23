import { PermissionCode, RoleCode } from '../../core/constants/access';
import { AuthenticatedUser } from '../../core/interfaces/auth.interface';

export interface UserPreferences {
  categoryIds?: number[];
}

/** Database row including the password hash. Never send this to clients. */
export interface UserRecord {
  id: number;
  roleId: number;
  roleCode: RoleCode;
  roleName: string;
  isAdmin: boolean;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferences: UserPreferences | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/** Client-safe representation of a user. */
export interface UserDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferences: UserPreferences;
  role: { code: RoleCode; name: string };
  isAdmin: boolean;
  permissions: PermissionCode[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthContextResult {
  isActive: boolean;
  context: AuthenticatedUser;
}

export interface UserListFilters {
  scope: 'customers' | 'admins';
  search?: string;
  isActive?: boolean;
  roleCode?: string;
}

export interface UserActivityDto {
  id: number;
  activityType: string;
  productId: number | null;
  productTitle: string | null;
  productSlug: string | null;
  searchQuery: string | null;
  createdAt: string;
}
