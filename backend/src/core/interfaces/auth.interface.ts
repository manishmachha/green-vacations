import { PermissionCode, RoleCode } from '../constants/access';

/** The authenticated caller, always loaded fresh from the database. */
export interface AuthenticatedUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roleCode: RoleCode;
  isAdmin: boolean;
  permissions: PermissionCode[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
