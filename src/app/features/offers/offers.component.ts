import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { OfferWithProducts } from '../../core/models/catalog.models';
import { CatalogService } from '../../core/services/catalog.service';
import { OfferCardComponent, ProductCardComponent } from '../../shared/components/cards.components';
import { EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent } from '../../shared/components/feedback.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

@Component({
  selector: 'app-offers',
  imports: [RouterLink, PageHeroComponent, OfferCardComponent, ProductCardComponent, EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero eyebrow="Offers" title="Current offers" subtitle="Seasonal savings on selected packages." />
    <div class="container-page section-tight">
      @if (loading()) {
        <app-product-grid-skeleton [count]="4" />
      } @else if (error(); as err) {
        <app-error-state [message]="err.message" (retry)="load()" />
      } @else if (offers().length === 0) {
        <app-empty-state icon="tag" title="No offers running right now" message="Packages can still be tailored to your budget.">
          <a routerLink="/holidays" class="btn-primary">See all holidays</a>
        </app-empty-state>
      } @else {
        <div class="stack-sections">
          @for (offer of offers(); track offer.id) {
            <section [id]="offer.slug">
              <div class="max-w-xl"><app-offer-card [offer]="offer" /></div>
              @if (offer.products.length) {
                <div class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (p of offer.products; track p.id) { <app-product-card [product]="p" /> }</div>
              }
            </section>
          }
        </div>
      }
    </div>
  `,
})
export class OffersComponent {
  private readonly catalog = inject(CatalogService);
  protected readonly offers = signal<OfferWithProducts[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    inject(PageMetaService).set('Holiday offers', 'Current offers on Green Vacations holiday packages.');
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.catalog.offers(12).subscribe({
      next: (offers) => {
        this.offers.set(offers);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
