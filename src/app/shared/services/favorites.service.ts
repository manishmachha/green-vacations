import { Injectable, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, of, tap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ProductCard } from '../../core/models/catalog.models';
import { ApiService } from '../../core/services/api.service';
import { Action, createStore } from '../../core/store/create-store';
import { ToastService } from './toast.service';

interface FavoritesState {
  ids: ReadonlySet<number>;
  /** Product ids with a request in flight, to block double clicks. */
  busy: ReadonlySet<number>;
}

type FavoritesAction =
  | { type: '[Favorites] Loaded'; ids: number[] }
  | { type: '[Favorites] Toggle Started'; id: number }
  | { type: '[Favorites] Added'; id: number }
  | { type: '[Favorites] Removed'; id: number }
  | { type: '[Favorites] Toggle Finished'; id: number }
  | { type: '[Favorites] Cleared' };

function reducer(state: FavoritesState, action: FavoritesAction): FavoritesState {
  const withId = (set: ReadonlySet<number>, id: number) => new Set([...set, id]);
  const withoutId = (set: ReadonlySet<number>, id: number) => new Set([...set].filter((value) => value !== id));
  switch (action.type) {
    case '[Favorites] Loaded': return { ...state, ids: new Set(action.ids) };
    case '[Favorites] Toggle Started': return { ...state, busy: withId(state.busy, action.id) };
    case '[Favorites] Toggle Finished': return { ...state, busy: withoutId(state.busy, action.id) };
    case '[Favorites] Added': return { ...state, ids: withId(state.ids, action.id) };
    case '[Favorites] Removed': return { ...state, ids: withoutId(state.ids, action.id) };
    case '[Favorites] Cleared': return { ids: new Set(), busy: new Set() };
  }
}

/** The signed-in customer's saved packages, shared by every product card on the page. */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly store = createStore<FavoritesState, FavoritesAction>({ ids: new Set(), busy: new Set() }, reducer);

  readonly count = computed(() => this.store.state().ids.size);

  isSaved(id: number): boolean {
    return this.store.state().ids.has(id);
  }

  isBusy(id: number): boolean {
    return this.store.state().busy.has(id);
  }

  /** Loads saved ids after sign-in (or app start with a valid session). */
  load(): Observable<number[]> {
    if (!this.auth.isAuthenticated() || this.auth.isAdmin()) {
      this.store.dispatch({ type: '[Favorites] Cleared' });
      return of([]);
    }
    return this.api.get<number[]>('/users/me/favorites/ids').pipe(tap((ids) => this.store.dispatch({ type: '[Favorites] Loaded', ids })));
  }

  clear(): void {
    this.store.dispatch({ type: '[Favorites] Cleared' });
  }

  toggle(product: Pick<ProductCard, 'id' | 'title'>): void {
    if (!this.auth.isAuthenticated() || this.auth.isAdmin()) {
      this.toast.info('Sign in to save packages to your account.');
      void this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (this.isBusy(product.id)) return;
    const saved = this.isSaved(product.id);
    this.store.dispatch({ type: '[Favorites] Toggle Started', id: product.id });
    const request$ = saved
      ? this.api.delete(`/users/me/favorites/${product.id}`)
      : this.api.put(`/users/me/favorites/${product.id}`);
    request$.pipe(finalize(() => this.store.dispatch({ type: '[Favorites] Toggle Finished', id: product.id }))).subscribe({
      next: () => {
        this.store.dispatch({ type: saved ? '[Favorites] Removed' : '[Favorites] Added', id: product.id });
        this.toast.success(saved ? 'Removed from saved packages.' : `Saved "${product.title}".`);
      },
      error: (error) => this.toast.error(error.message),
    });
  }
}

export type { Action, FavoritesAction };
