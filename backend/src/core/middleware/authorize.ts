import { NextFunction, Request, Response } from 'express';
import { PermissionCode } from '../constants/access';
import {
  AuthenticationException,
  ForbiddenException,
  InsufficientPermissionsException,
} from '../exceptions';

/** Only staff accounts (any administrative role) may continue. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new AuthenticationException();
  }
  if (!req.user.isAdmin) {
    throw new ForbiddenException('Administrative access is required.');
  }
  next();
}

/** The caller's role must grant at least one of the given permissions. */
export function requirePermission(...permissions: PermissionCode[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationException();
    }
    const allowed = permissions.some((permission) => req.user!.permissions.includes(permission));
    if (!allowed) {
      throw new InsufficientPermissionsException(permissions.join(' | '));
    }
    next();
  };
}
