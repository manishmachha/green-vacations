import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { CollectionWithProducts } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent } from '../../shared/components/feedback.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

@Component({
  selector: 'app-collection',
  imports: [RouterLink, PageHeroComponent, ProductCardComponent, ErrorStateComponent, EmptyStateComponent, ProductGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero eyebrow="Collection" [title]="collection()?.title ?? 'Collection'" [subtitle]="collection()?.description ?? ''" [image]="collection()?.imageUrl" />
    <div class="container-page section-tight">
      @if (error(); as err) {
        <app-error-state [title]="err.status === 404 ? 'Collection not found' : 'We couldn’t load this collection'" [message]="err.message" (retry)="load()" />
      } @else if (collection(); as c) {
        @if (c.products.length) {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (p of c.products; track p.id) { <app-product-card [product]="p" /> }</div>
        } @else {
          <app-empty-state icon="grid" title="Nothing here yet" message="Packages will appear once they are added."><a routerLink="/holidays" class="btn-primary">See all holidays</a></app-empty-state>
        }
      } @else {
        <app-product-grid-skeleton [count]="4" />
      }
    </div>
  `,
})
export class CollectionComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);

  readonly slug = input.required<string>();
  protected readonly collection = signal<CollectionWithProducts | null>(null);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  protected load(slug = this.slug()): void {
    this.collection.set(null);
    this.error.set(null);
    this.catalog.collection(slug).subscribe({
      next: (collection) => {
        this.collection.set(collection);
        this.meta.set(collection.title, collection.description);
      },
      error: (error: ApiError) => this.error.set(error),
    });
  }
}
