import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionCode } from '../models/user.models';
import { AuthService } from '../auth/auth.service';

/** Customer-only pages: anonymous visitors are sent to sign in and returned afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && !auth.isAdmin()) {
    return true;
  }
  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
};

/** Sign-in/register pages are pointless once signed in. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree([auth.isAdmin() ? '/admin' : '/account']);
};

/** The admin portal requires a staff account. This is only a UX guard: the API enforces access itself. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && auth.isAdmin()) {
    return true;
  }
  return router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } });
};

/** Route-level permission check. Usage: `canActivate: [permissionGuard('products.manage')]`. */
export const permissionGuard =
  (...permissions: PermissionCode[]): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return permissions.some((permission) => auth.hasPermission(permission)) || router.createUrlTree(['/admin/forbidden']);
  };

/** Login pages for the admin portal bounce signed-in staff to the dashboard. */
export const adminGuestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && auth.isAdmin()) {
    return router.createUrlTree(['/admin']);
  }
  return true;
};
