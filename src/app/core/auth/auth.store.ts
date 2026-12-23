import { PermissionCode, User } from '../models/user.models';
import { Action, createStore } from '../store/create-store';

export interface AuthState {
  user: User | null;
  /** True while a stored token is being validated at startup. */
  restoring: boolean;
}

export type AuthAction =
  | { type: '[Auth] Session Restore Started' }
  | { type: '[Auth] Session Restore Failed' }
  | { type: '[Auth] Sign In Success'; user: User }
  | { type: '[Auth] User Updated'; user: User }
  | { type: '[Auth] Sign Out' };

const initialState: AuthState = { user: null, restoring: false };

/** Pure state transitions for authentication. */
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case '[Auth] Session Restore Started':
      return { ...state, restoring: true };
    case '[Auth] Session Restore Failed':
      return { user: null, restoring: false };
    case '[Auth] Sign In Success':
    case '[Auth] User Updated':
      return { user: action.user, restoring: false };
    case '[Auth] Sign Out':
      return { user: null, restoring: false };
  }
}

export const authStore = createStore<AuthState, AuthAction>(initialState, authReducer);

// Selectors
export const selectUser = authStore.select((s) => s.user);
export const selectIsAuthenticated = authStore.select((s) => s.user !== null);
export const selectIsAdmin = authStore.select((s) => s.user?.isAdmin ?? false);
export const selectRestoring = authStore.select((s) => s.restoring);
export const selectPermissions = authStore.select((s): PermissionCode[] => s.user?.permissions ?? []);

export type { Action };
