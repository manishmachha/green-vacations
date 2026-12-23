import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, firstValueFrom, map, of, tap } from 'rxjs';
import { AUTH_TOKEN_KEY } from '../config/api.config';
import { AuthResult, PermissionCode, User } from '../models/user.models';
import { ApiService } from '../services/api.service';
import { authStore, selectIsAdmin, selectIsAuthenticated, selectPermissions, selectRestoring, selectUser } from './auth.store';

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
}

/** Owns the bearer token and the "effects" of the auth store (HTTP calls that dispatch actions). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly user = selectUser;
  readonly isAuthenticated = selectIsAuthenticated;
  readonly isAdmin = selectIsAdmin;
  readonly restoring = selectRestoring;
  readonly permissions = selectPermissions;

  get token(): string | null {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  hasPermission(permission: PermissionCode): boolean {
    return this.permissions().includes(permission);
  }

  /** Called once at startup: validates a stored token and loads the user. */
  restoreSession(): Promise<void> {
    if (!this.token) {
      return Promise.resolve();
    }
    authStore.dispatch({ type: '[Auth] Session Restore Started' });
    return firstValueFrom(
      this.api.get<User>('/auth/me').pipe(
        tap((user) => authStore.dispatch({ type: '[Auth] Sign In Success', user })),
        catchError(() => {
          this.clearToken();
          authStore.dispatch({ type: '[Auth] Session Restore Failed' });
          return of(null);
        }),
        map(() => undefined),
      ),
    );
  }

  register(payload: RegisterPayload): Observable<User> {
    return this.api.post<AuthResult>('/auth/register', payload).pipe(map((result) => this.completeSignIn(result)));
  }

  login(email: string, password: string): Observable<User> {
    return this.api.post<AuthResult>('/auth/login', { email, password }).pipe(map((result) => this.completeSignIn(result)));
  }

  adminLogin(email: string, password: string): Observable<User> {
    return this.api.post<AuthResult>('/auth/admin/login', { email, password }).pipe(map((result) => this.completeSignIn(result)));
  }

  forgotPassword(email: string): Observable<null> {
    return this.api.post<null>('/auth/forgot-password', { email });
  }

  resetPassword(token: string, password: string): Observable<null> {
    return this.api.post<null>('/auth/reset-password', { token, password });
  }

  updateUser(user: User): void {
    authStore.dispatch({ type: '[Auth] User Updated', user });
  }

  /** Clears the session; `redirect` decides where the user lands. */
  signOut(redirect: string | null = '/'): void {
    this.clearToken();
    authStore.dispatch({ type: '[Auth] Sign Out' });
    if (redirect) {
      void this.router.navigateByUrl(redirect);
    }
  }

  private completeSignIn(result: AuthResult): User {
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, result.token);
    } catch {
      // Storage can be blocked (private mode); the session then lasts until reload.
    }
    authStore.dispatch({ type: '[Auth] Sign In Success', user: result.user });
    return result.user;
  }

  private clearToken(): void {
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // ignore
    }
  }
}
