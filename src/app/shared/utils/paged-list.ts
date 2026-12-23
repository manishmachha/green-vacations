import { DestroyRef, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject, catchError, finalize, map, switchMap } from 'rxjs';
import { ApiError, Paged, Pagination } from '../../core/models/api.models';

export interface PagedList<T, F> {
  items: Signal<T[]>;
  /** First load or filter change. */
  loading: Signal<boolean>;
  /** Appending the next page (infinite scroll). */
  loadingMore: Signal<boolean>;
  error: Signal<ApiError | null>;
  pagination: Signal<Pagination | null>;
  filters: Signal<F>;
  hasMore: Signal<boolean>;
  /** Merge new filter values and reload from page 1. */
  setFilters(patch: Partial<F>): void;
  /** Replace all filters and reload from page 1. */
  replaceFilters(filters: F): void;
  goToPage(page: number): void;
  loadMore(): void;
  reload(): void;
}

interface PagedListOptions<T, F extends object> {
  fetch: (query: F & { page: number; pageSize: number }) => Observable<Paged<T>>;
  initialFilters: F;
  pageSize?: number;
  /** `pages` replaces items per page (admin tables); `infinite` appends (customer discovery). */
  mode?: 'pages' | 'infinite';
  /** When false the list stays idle until the first `reload()` / `setFilters()`. */
  autoLoad?: boolean;
}

/**
 * Reusable state for every searchable, paged screen.
 * `switchMap` cancels the previous request when filters change quickly.
 * Must be called in an injection context (a component field initialiser).
 */
export function createPagedList<T, F extends object>(options: PagedListOptions<T, F>): PagedList<T, F> {
  const pageSize = options.pageSize ?? 20;
  const infinite = options.mode === 'infinite';

  const items = signal<T[]>([]);
  const loading = signal(options.autoLoad !== false);
  const loadingMore = signal(false);
  const error = signal<ApiError | null>(null);
  const pagination = signal<Pagination | null>(null);
  const filters = signal<F>(options.initialFilters);
  const hasMore = computed(() => {
    const current = pagination();
    return current !== null && current.page < current.totalPages;
  });

  let page = 1;
  const trigger$ = new Subject<void>();

  trigger$
    .pipe(
      switchMap(() => {
        const append = infinite && page > 1;
        (append ? loadingMore : loading).set(true);
        error.set(null);
        return options.fetch({ ...filters(), page, pageSize }).pipe(
          map((result) => ({ result, append })),
          catchError((err: ApiError) => {
            error.set(err);
            return EMPTY;
          }),
          finalize(() => {
            loading.set(false);
            loadingMore.set(false);
          }),
        );
      }),
      takeUntilDestroyed(inject(DestroyRef)),
    )
    .subscribe(({ result, append }) => {
      items.update((previous) => (append ? [...previous, ...result.items] : result.items));
      pagination.set(result.pagination);
    });

  const reload = () => trigger$.next();
  const reloadFromStart = () => {
    page = 1;
    reload();
  };

  if (options.autoLoad !== false) {
    // Deferred so the owning component can finish constructing before the first request.
    queueMicrotask(reload);
  }

  return {
    items: items.asReadonly(),
    loading: loading.asReadonly(),
    loadingMore: loadingMore.asReadonly(),
    error: error.asReadonly(),
    pagination: pagination.asReadonly(),
    filters: filters.asReadonly(),
    hasMore,
    setFilters(patch) {
      filters.update((current) => ({ ...current, ...patch }));
      reloadFromStart();
    },
    replaceFilters(next) {
      filters.set(next);
      reloadFromStart();
    },
    goToPage(next) {
      page = next;
      reload();
    },
    loadMore() {
      if (!hasMore() || loading() || loadingMore()) return;
      page += 1;
      reload();
    },
    reload,
  };
}

export type { Pagination };
