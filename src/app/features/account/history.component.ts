import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { ProductCard } from '../../core/models/catalog.models';
import { AccountService } from '../../core/services/catalog.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent } from '../../shared/components/feedback.components';
import { IconComponent } from '../../shared/components/icon.component';
import { ConfirmService } from '../../shared/services/confirm.service';
import { ToastService } from '../../shared/services/toast.service';

@Component({
  selector: 'app-history',
  imports: [DatePipe, RouterLink, IconComponent, ProductCardComponent, EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-product-grid-skeleton [count]="4" />
    } @else if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else {
      <section>
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="title-sub">Recently viewed</h2>
          @if (viewed().length) { <button type="button" class="btn-ghost btn-sm text-red-600" (click)="clearViewed()"><app-icon name="trash" class="size-4" /> Clear</button> }
        </div>
        @if (viewed().length) {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (p of viewed(); track p.id) { <app-product-card [product]="p" /> }</div>
        } @else {
          <app-empty-state icon="eye" title="No browsing history" message="Packages you view will show up here."><a routerLink="/holidays" class="btn-primary">Explore packages</a></app-empty-state>
        }
      </section>

      <section class="mt-12">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="title-sub">Search history</h2>
          @if (searches().length) { <button type="button" class="btn-ghost btn-sm text-red-600" (click)="clearSearches()"><app-icon name="trash" class="size-4" /> Clear</button> }
        </div>
        @if (searches().length) {
          <ul class="flex flex-wrap gap-2">
            @for (item of searches(); track item.searchQuery) {
              <li><a [routerLink]="['/holidays']" [queryParams]="{ search: item.searchQuery }" class="chip" [title]="'Searched ' + (item.lastSearchedAt | date: 'medium')"><app-icon name="search" class="size-4" /> {{ item.searchQuery }}</a></li>
            }
          </ul>
        } @else { <p class="text-sm text-muted">Your searches will be listed here.</p> }
      </section>
    }
  `,
})
export class HistoryComponent {
  private readonly account = inject(AccountService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly viewed = signal<ProductCard[]>([]);
  protected readonly searches = signal<{ searchQuery: string; lastSearchedAt: string }[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ viewed: this.account.recentlyViewed(24), searches: this.account.searches(30) }).subscribe({
      next: ({ viewed, searches }) => {
        this.viewed.set(viewed);
        this.searches.set(searches);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected async clearViewed(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Clear browsing history?',
      message: 'This removes your recently viewed packages and affects the recommendations made for you.',
      confirmLabel: 'Clear history',
      danger: true,
    });
    if (!ok) return;
    this.account.clearViewed().subscribe({
      next: () => {
        this.viewed.set([]);
        this.toast.success('Browsing history cleared.');
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected async clearSearches(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Clear search history?',
      message: 'Your past searches will be permanently removed.',
      confirmLabel: 'Clear searches',
      danger: true,
    });
    if (!ok) return;
    this.account.clearSearches().subscribe({
      next: () => {
        this.searches.set([]);
        this.toast.success('Search history cleared.');
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
