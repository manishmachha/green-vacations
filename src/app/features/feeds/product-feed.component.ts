import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { ProductCard } from '../../core/models/catalog.models';
import { CatalogService } from '../../core/services/catalog.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { ErrorStateComponent, ProductGridSkeletonComponent } from '../../shared/components/feedback.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

/** The "Trending" and "For you" lists. */
@Component({
  selector: 'app-product-feed',
  imports: [RouterLink, PageHeroComponent, ProductCardComponent, ErrorStateComponent, ProductGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="copy().eyebrow" [title]="copy().title" [subtitle]="copy().subtitle" />
    <div class="container-page section-tight">
      @if (feed() === 'for-you' && !auth.isAuthenticated()) {
        <p class="rounded-xl mb-6 border border-line bg-white p-4 text-sm">
          <a routerLink="/auth/login" [queryParams]="{ returnUrl: '/for-you' }" class="font-semibold underline underline-offset-4">Sign in</a> to see suggestions based on the trips you view and save.
        </p>
      }
      @if (loading()) {
        <app-product-grid-skeleton [count]="8" />
      } @else if (error(); as err) {
        <app-error-state [message]="err.message" (retry)="load()" />
      } @else {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (p of products(); track p.id) { <app-product-card [product]="p" /> }</div>
        <p class="mt-10 text-center"><a routerLink="/holidays" class="link-arrow">See all holidays</a></p>
      }
    </div>
  `,
})
export class ProductFeedComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);
  protected readonly auth = inject(AuthService);

  readonly feed = input.required<'trending' | 'for-you'>();
  protected readonly copy = computed(() =>
    this.feed() === 'trending'
      ? { eyebrow: 'Popular now', title: 'Trending packages', subtitle: 'What travellers are looking at.' }
      : { eyebrow: 'Picked for you', title: 'For you', subtitle: 'Recommended trips to start from.' },
  );
  protected readonly products = signal<ProductCard[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    effect(() => {
      this.feed();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.meta.set(this.copy().title, this.copy().subtitle);
    const source$ = this.feed() === 'trending' ? this.catalog.trendingProducts(12) : this.catalog.recommended(12).pipe(map((result) => result.items));
    source$.subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
