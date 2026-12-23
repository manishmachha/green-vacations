import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { Review, ReviewList } from '../../core/models/engage.models';
import { EngagementService } from '../../core/services/engagement.service';
import { SkeletonComponent, SpinnerComponent } from '../../shared/components/feedback.components';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { IconComponent } from '../../shared/components/icon.component';
import { StarInputComponent, StarRowComponent } from '../../shared/components/stars.components';
import { ConfirmService } from '../../shared/services/confirm.service';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

const PAGE_SIZE = 5;

/** Ratings summary, review list and the review form for one package. */
@Component({
  selector: 'app-reviews-section',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, IconComponent, StarRowComponent, StarInputComponent, FormFieldComponent, SpinnerComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      @if (loading() || data()?.summary?.count) {
      <div class="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:gap-10">
        @if (loading()) {
          <app-skeleton class="h-16 w-24" /><app-skeleton class="h-24 w-full" />
        } @else if (data(); as d) {
          <div class="flex shrink-0 items-end gap-3">
            <p class="font-display text-5xl leading-none font-semibold">{{ d.summary.average.toFixed(1) }}</p>
            <div class="pb-1"><app-star-row [value]="d.summary.average" size="size-5" /><p class="mt-1 text-sm text-muted">{{ d.summary.count }} {{ d.summary.count === 1 ? 'review' : 'reviews' }}</p></div>
          </div>
          <ul class="w-full flex-1 space-y-1.5">
            @for (n of [5, 4, 3, 2, 1]; track n) {
              <li class="flex items-center gap-2 text-xs">
                <span class="w-3 text-right text-muted">{{ n }}</span>
                <span class="h-2 flex-1 overflow-hidden rounded-full bg-sand"><span class="block h-full rounded-full bg-brass-400 transition-all duration-700" [style.width.%]="percent(d, n)"></span></span>
                <span class="w-6 text-muted">{{ d.summary.distribution[n] }}</span>
              </li>
            }
          </ul>
        }
      </div>
      } @else if (data()) {
      <p class="text-sm text-muted">No reviews for this package yet.</p>
      }

      <div class="space-y-6">
        <div class="card p-6">
          @if (!auth.isAuthenticated()) {
            <h3 class="title-sub">Been here? Share your experience</h3>
            <p class="mt-1 text-sm text-muted">Sign in to rate this package and help other travellers decide.</p>
            <a routerLink="/auth/login" [queryParams]="{ returnUrl: returnUrl() }" class="btn-primary mt-4">Sign in to write a review</a>
          } @else if (auth.isAdmin()) {
            <p class="text-sm text-muted">Reviews are written from customer accounts.</p>
          } @else {
            <h3 class="title-sub">{{ data()?.mine ? 'Your review' : 'Write a review' }}</h3>
            @if (data()?.mine; as mine) {
              @if (mine.status === 'pending') { <p class="mt-1 text-sm text-brass-700">Waiting for approval. Only you can see it for now.</p> }
              @else if (mine.status === 'hidden' || mine.status === 'rejected') { <p class="mt-1 text-sm text-muted">This review is not shown publicly. Editing it sends it back for approval.</p> }
            } @else {
              <p class="mt-1 text-sm text-muted">Reviews are checked by our team before they are published.</p>
            }
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-4 space-y-4">
              <app-form-field label="Your rating" [required]="true" [control]="form.controls.rating"><app-star-input formControlName="rating" /></app-form-field>
              <app-form-field label="Headline" for="rv-title"><input id="rv-title" class="input" formControlName="title" maxlength="120" placeholder="Sum it up in a few words" /></app-form-field>
              <app-form-field label="Your review" for="rv-comment" [required]="true" [control]="form.controls.comment"><textarea id="rv-comment" class="input" formControlName="comment" placeholder="What did you enjoy? Anything others should know?"></textarea></app-form-field>
              <div class="flex flex-wrap justify-end gap-2">
                @if (data()?.mine) { <button type="button" class="btn-ghost text-red-600" (click)="remove()">Delete my review</button> }
                <button type="submit" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } {{ data()?.mine ? 'Update review' : 'Submit review' }}</button>
              </div>
            </form>
          }
        </div>

        @if (loading()) {
          <app-skeleton class="h-28 w-full " />
        } @else if (items().length === 0) {
          <div class="card px-6 py-10 text-center"><app-icon name="star" class="mx-auto size-8 text-line" /><p class="mt-3 font-medium">No reviews yet</p><p class="text-sm text-muted">Be the first to share what this trip was like.</p></div>
        } @else {
          <ul class="space-y-4">
            @for (r of items(); track r.id) {
              <li class="card animate-fade-in p-5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-3">
                    <span class="grid size-10 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">{{ r.authorName[0] }}</span>
                    <div><p class="text-sm font-semibold">{{ r.authorName }}</p><time class="text-xs text-muted" [attr.datetime]="r.createdAt">{{ r.createdAt | date: 'mediumDate' }}</time></div>
                  </div>
                  <app-star-row [value]="r.rating" />
                </div>
                @if (r.title) { <p class="mt-3 font-semibold">{{ r.title }}</p> }
                <p class="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-ink/85">{{ r.comment }}</p>
              </li>
            }
          </ul>
          @if (hasMore()) {
            <div class="text-center"><button type="button" class="btn-secondary" [disabled]="loadingMore()" (click)="loadMore()">@if (loadingMore()) { <app-spinner /> } Show more reviews</button></div>
          }
        }
      </div>
    </div>
  `,
})
export class ReviewsSectionComponent {
  protected readonly auth = inject(AuthService);
  private readonly engagement = inject(EngagementService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly slug = input.required<string>();
  /** Lets the product page refresh its rating badge after a change. */
  readonly changed = signal(0);

  protected readonly data = signal<ReviewList | null>(null);
  protected readonly items = signal<Review[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly saving = signal(false);
  private page = 1;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    rating: [0, [Validators.required, Validators.min(1)]],
    title: [''],
    comment: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(3000)]],
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.auth.user();
      untracked(() => this.load(slug));
    });
  }

  protected returnUrl = () => `/packages/${this.slug()}`;
  protected hasMore = () => !!this.data() && this.data()!.pagination.page < this.data()!.pagination.totalPages;
  protected percent(list: ReviewList, n: number): number {
    return list.summary.count ? (list.summary.distribution[n] / list.summary.count) * 100 : 0;
  }

  private load(slug: string): void {
    this.page = 1;
    this.loading.set(true);
    this.engagement.reviews(slug, 1, PAGE_SIZE).subscribe({
      next: (data) => {
        this.apply(data);
        this.items.set(data.items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private apply(data: ReviewList): void {
    this.data.set(data);
    if (data.mine) this.form.patchValue({ rating: data.mine.rating, title: data.mine.title ?? '', comment: data.mine.comment }, { emitEvent: false });
  }

  protected loadMore(): void {
    this.loadingMore.set(true);
    this.page += 1;
    this.engagement.reviews(this.slug(), this.page, PAGE_SIZE).pipe(finalize(() => this.loadingMore.set(false))).subscribe({
      next: (data) => {
        this.data.set(data);
        this.items.update((list) => [...list, ...data.items]);
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.engagement.saveReview(this.slug(), { rating: v.rating, title: v.title.trim() || null, comment: v.comment }).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success('Thank you. Your review will appear once our team has approved it.');
        this.changed.update((n) => n + 1);
        this.load(this.slug());
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }

  protected async remove(): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete your review?', message: 'Your rating and comment will be removed from this package.', confirmLabel: 'Delete review', danger: true });
    if (!ok) return;
    this.engagement.deleteMyReview(this.slug()).subscribe({
      next: () => {
        this.form.reset({ rating: 0, title: '', comment: '' });
        this.toast.success('Review deleted.');
        this.changed.update((n) => n + 1);
        this.load(this.slug());
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
