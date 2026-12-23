import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { ProductCard } from '../../core/models/catalog.models';
import { AccountService } from '../../core/services/catalog.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent } from '../../shared/components/feedback.components';
import { FavoritesService } from '../../shared/services/favorites.service';

@Component({
  selector: 'app-saved',
  imports: [RouterLink, ProductCardComponent, EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-product-grid-skeleton [count]="4" />
    } @else if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (visible().length === 0) {
      <app-empty-state icon="heart" title="No saved packages yet" message="Tap the heart on any package to keep it here for later.">
        <a routerLink="/holidays" class="btn-primary">Explore packages</a>
      </app-empty-state>
    } @else {
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (p of visible(); track p.id) { <app-product-card [product]="p" /> }</div>
    }
  `,
})
export class SavedComponent {
  private readonly account = inject(AccountService);
  private readonly favorites = inject(FavoritesService);

  protected readonly items = signal<ProductCard[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  /** Packages un-saved on this page disappear immediately, driven by the shared favourites state. */
  protected readonly visible = computed(() => this.items().filter((product) => this.favorites.isSaved(product.id)));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.account.saved().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
