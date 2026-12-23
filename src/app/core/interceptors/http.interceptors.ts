import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { AuthService } from '../auth/auth.service';
import { ApiError } from '../models/api.models';
import { LoadingService } from '../services/loading.service';
import { ToastService } from '../../shared/services/toast.service';

const isApiCall = (url: string) => url.startsWith(API_BASE_URL);

/** Adds the bearer token to API calls. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  if (token && isApiCall(req.url)) {
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
  return next(req);
};

/** Drives the global loading indicator. */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiCall(req.url)) return next(req);
  const loading = inject(LoadingService);
  loading.begin();
  return next(req).pipe(finalize(() => loading.end()));
};

/** Auth endpoints report their own 401s (wrong password); everything else means "session over". */
// `/auth/me` is the startup session check; AuthService handles its failure silently.
const SESSION_EXEMPT = ['/auth/login', '/auth/admin/login', '/auth/register', '/auth/reset-password', '/auth/me'];

/** Pages that cannot be used without signing in. Public pages stay where they are when a session ends. */
const PROTECTED_PREFIXES = ['/account', '/admin', '/book/'];

const SESSION_ERROR_CODES = ['TOKEN_EXPIRED', 'TOKEN_INVALID', 'AUTHENTICATION_REQUIRED', 'ACCOUNT_DEACTIVATED'];

function toApiError(error: HttpErrorResponse): ApiError {
  const body = error.error?.error;
  if (body?.code) {
    return { code: body.code, status: body.status ?? error.status, message: body.message, details: body.details ?? null };
  }
  if (error.status === 0) {
    return { code: 'NETWORK_ERROR', status: 0, message: 'Cannot reach the server. Check your connection and try again.', details: null };
  }
  return { code: 'UNKNOWN_ERROR', status: error.status, message: 'Something went wrong. Please try again.', details: null };
}

/**
 * Centralised error handling: converts every failure to an ApiError, ends invalid
 * sessions, and toasts server/network problems so components only handle business errors.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError = toApiError(error);
      if (isApiCall(req.url)) {
        const exempt = SESSION_EXEMPT.some((path) => req.url.endsWith(path));
        if (!exempt && SESSION_ERROR_CODES.includes(apiError.code) && auth.token) {
          const wasAdmin = auth.isAdmin();
          auth.signOut(null);
          toast.info(apiError.code === 'ACCOUNT_DEACTIVATED' ? apiError.message : 'Your session has ended. Please sign in again.');
          if (PROTECTED_PREFIXES.some((prefix) => router.url.startsWith(prefix))) {
            void router.navigate([wasAdmin ? '/admin/login' : '/auth/login'], { queryParams: { returnUrl: router.url } });
          }
        } else if (apiError.status >= 500 || apiError.status === 0 || apiError.status === 429) {
          toast.error(apiError.message);
        }
      }
      return throwError(() => apiError);
    }),
  );
};
