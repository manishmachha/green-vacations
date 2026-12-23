import { PermissionCode } from '../../core/constants/access';
import { UserDto, UserRecord } from './user.types';

/** Strips secrets (password hash) and shapes a record for API responses. */
export function toUserDto(user: UserRecord, permissions: PermissionCode[] = []): UserDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    preferences: user.preferences ?? {},
    role: { code: user.roleCode, name: user.roleName },
    isAdmin: user.isAdmin,
    permissions,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}
