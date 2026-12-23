import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminReview, ReviewStatus } from '../../../core/models/engage.models';
import { AdminEngagementService } from '../../../core/services/engagement.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { StarRowComponent } from '../../../shared/components/stars.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-admin-reviews',
  imports: [DatePipe, RouterLink, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, StarRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Reviews" subtitle="Moderate traveller ratings. Hidden reviews no longer count towards a package’s rating." />
    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search review text, package, email…" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-40" aria-label="Status" (change)="list.setFilters({ status: $any($event.target).value || undefined })"><option value="">All statuses</option><option value="pending">Waiting for approval</option><option value="published">Published</option><option value="hidden">Hidden</option><option value="rejected">Rejected</option></select>
      <select class="input sm:w-40" aria-label="Rating" (change)="list.setFilters({ rating: $any($event.target).value || undefined })"><option value="">Any rating</option>@for (n of [5, 4, 3, 2, 1]; track n) { <option [value]="n">{{ n }} stars</option> }</select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="star" title="No reviews found" message="Reviews wait here for approval before they appear on the website." /> }
    @else {
      <ul class="space-y-3">
        @for (r of list.items(); track r.id) {
          <li class="card p-5" [class.opacity-60]="r.status === 'hidden'">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2"><app-star-row [value]="r.rating" /><app-status-badge [status]="r.status" />@if (r.isFeatured) { <span class="badge bg-brass-100 text-brass-700">On home page</span> }</div>
                <p class="mt-1.5 text-sm"><span class="font-medium">{{ r.authorName }}</span> on <a [routerLink]="['/packages', r.productSlug]" target="_blank" class="text-brand-700 hover:underline">{{ r.productTitle }}</a> · <time class="text-muted" [attr.datetime]="r.createdAt">{{ r.createdAt | date: 'mediumDate' }}</time></p>
              </div>
              <div class="flex gap-1">
                @if (r.status !== 'published') { <button type="button" class="btn-primary btn-sm" [disabled]="busyId() === r.id" (click)="setStatus(r, 'published')">Approve</button> }
                @if (r.status === 'pending') { <button type="button" class="btn-ghost btn-sm" [disabled]="busyId() === r.id" (click)="setStatus(r, 'rejected')">Reject</button> }
                @if (r.status === 'published') {
                  <button type="button" class="btn-ghost btn-sm" [disabled]="busyId() === r.id" (click)="feature(r)">{{ r.isFeatured ? 'Remove from home' : 'Show on home' }}</button>
                  <button type="button" class="btn-ghost btn-sm" [disabled]="busyId() === r.id" (click)="setStatus(r, 'hidden')">Hide</button>
                }
                <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete review" (click)="remove(r)"><app-icon name="trash" class="size-4" /></button>
              </div>
            </div>
            @if (r.title) { <p class="mt-3 font-semibold">{{ r.title }}</p> }
            <p class="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ r.comment }}</p>
          </li>
        }
      </ul>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class AdminReviewsComponent {
  private readonly admin = inject(AdminEngagementService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly busyId = signal<number | null>(null);
  protected readonly list = createPagedList({
    fetch: (query) => this.admin.reviews({ ...query }),
    initialFilters: {} as { search?: string; status?: string; rating?: string },
    pageSize: 15,
  });

  protected setStatus(review: AdminReview, status: ReviewStatus): void {
    const done = { published: 'Review approved and published.', hidden: 'Review hidden.', rejected: 'Review rejected.', pending: 'Review moved to pending.' };
    this.run(review.id, this.admin.setReviewStatus(review.id, status), done[status]);
  }

  protected feature(review: AdminReview): void {
    this.run(review.id, this.admin.setReviewFeatured(review.id, !review.isFeatured), review.isFeatured ? 'Removed from the home page.' : 'Shown on the home page.');
  }

  private run(id: number, request$: Observable<unknown>, message: string): void {
    this.busyId.set(id);
    request$.subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(message);
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.busyId.set(null);
        this.toast.error(error.message);
      },
    });
  }

  protected async remove(review: AdminReview): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete review?', message: `${review.authorName}’s review of “${review.productTitle}” will be permanently deleted. Consider hiding it instead.`, confirmLabel: 'Delete review', danger: true });
    if (!ok) return;
    this.admin.deleteReview(review.id).subscribe({
      next: () => {
        this.toast.success('Review deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
