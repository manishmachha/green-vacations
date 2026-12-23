import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { ProductCard } from '../../core/models/catalog.models';
import { AccountSummary, UserActivity } from '../../core/models/user.models';
import { AccountService } from '../../core/services/catalog.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { IconComponent } from '../../shared/components/icon.component';
import { ACTIVITY_LABELS } from '../../shared/utils/labels';

@Component({
  selector: 'app-account-overview',
  imports: [DatePipe, RouterLink, IconComponent, ProductCardComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="grid gap-4 sm:grid-cols-3">@for (_ of [1, 2, 3]; track $index) { <app-skeleton class="h-28 w-full" /> }</div>
    } @else if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else {
      <div class="grid gap-4 sm:grid-cols-3">
        <a routerLink="/account/saved" class="card card-hover flex items-center gap-4 p-5"><span class="rounded-full grid size-12 place-items-center bg-red-50 text-red-500"><app-icon name="heart" class="size-6" /></span><div><p class="text-2xl font-semibold">{{ summary()?.savedCount }}</p><p class="text-sm text-muted">Saved packages</p></div></a>
        <a routerLink="/account/history" class="card card-hover flex items-center gap-4 p-5"><span class="rounded-full grid size-12 place-items-center bg-brand-50 text-brand-600"><app-icon name="eye" class="size-6" /></span><div><p class="text-2xl font-semibold">{{ summary()?.viewedCount }}</p><p class="text-sm text-muted">Packages viewed</p></div></a>
        <a routerLink="/account/history" class="card card-hover flex items-center gap-4 p-5"><span class="rounded-full grid size-12 place-items-center bg-sky-50 text-sky-600"><app-icon name="search" class="size-6" /></span><div><p class="text-2xl font-semibold">{{ summary()?.searchCount }}</p><p class="text-sm text-muted">Searches</p></div></a>
      </div>

      <section class="mt-10">
        <div class="mb-4 flex items-center justify-between"><h2 class="title-sub">Pick up where you left off</h2><a routerLink="/account/history" class="text-sm font-medium text-brand-700 hover:underline">See all</a></div>
        @if (viewed().length) {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">@for (p of viewed(); track p.id) { <app-product-card [product]="p" /> }</div>
        } @else {
          <div class="card p-8 text-center"><p class="text-slate-600">You haven’t viewed any packages yet.</p><a routerLink="/holidays" class="btn-primary mt-4">Start exploring</a></div>
        }
      </section>

      <section class="mt-10">
        <h2 class="mb-4 title-sub">Recent activity</h2>
        @if (activity().length) {
          <ul class="card divide-y divide-line">
            @for (item of activity(); track item.id) {
              <li class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                <span>
                  <span class="font-medium">{{ labels[item.activityType] ?? item.activityType }}</span>
                  @if (item.productTitle) { <a [routerLink]="['/packages', item.productSlug]" class="text-brand-700 hover:underline"> · {{ item.productTitle }}</a> }
                  @if (item.searchQuery) { <span class="text-muted"> · “{{ item.searchQuery }}”</span> }
                </span>
                <time class="shrink-0 text-xs text-muted" [attr.datetime]="item.createdAt">{{ item.createdAt | date: 'medium' }}</time>
              </li>
            }
          </ul>
        } @else { <p class="text-sm text-muted">No activity yet.</p> }
      </section>
    }
  `,
})
export class OverviewComponent {
  private readonly account = inject(AccountService);
  protected readonly labels = ACTIVITY_LABELS;
  protected readonly summary = signal<AccountSummary | null>(null);
  protected readonly viewed = signal<ProductCard[]>([]);
  protected readonly activity = signal<UserActivity[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ summary: this.account.summary(), viewed: this.account.recentlyViewed(4), activity: this.account.activity(8) }).subscribe({
      next: (result) => {
        this.summary.set(result.summary);
        this.viewed.set(result.viewed);
        this.activity.set(result.activity);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
