import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminProductRow } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-product-list',
  imports: [DatePipe, RouterLink, IconComponent, MoneyPipe, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Packages" subtitle="Holiday packages shown on the website.">
      <a routerLink="/admin/products/new" class="btn-primary"><app-icon name="plus" class="size-4" /> New product</a>
    </app-page-header>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search by title or destination" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-44" aria-label="Filter by status" (change)="list.setFilters({ status: $any($event.target).value || undefined })">
        <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
      </select>
      <select class="input sm:w-48" aria-label="Sort" (change)="list.setFilters({ sort: $any($event.target).value })">
        <option value="updated">Recently updated</option><option value="created">Newest</option><option value="title">Title A–Z</option>
        <option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
      </select>
    </div>

    @if (list.loading()) {
      <app-table-skeleton />
    } @else if (list.error(); as err) {
      <app-error-state [message]="err.message" (retry)="list.reload()" />
    } @else if (list.items().length === 0) {
      <app-empty-state icon="cube" title="No packages found" message="Create your first package or adjust the filters.">
        <a routerLink="/admin/products/new" class="btn-primary">New product</a>
      </app-empty-state>
    } @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Package</th><th>Price</th><th>Duration</th><th>Status</th><th>Updated</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (p of list.items(); track p.id) {
              <tr>
                <td>
                  <div class="flex items-center gap-3">
                    @if (p.heroImageUrl) { <img [src]="p.heroImageUrl" alt="" loading="lazy" class="size-11 shrink-0 rounded-lg object-cover" /> } @else { <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><app-icon name="photo" /></span> }
                    <div class="min-w-0">
                      <a [routerLink]="['/admin/products', p.id]" class="block max-w-xs truncate font-medium hover:text-brand-700">{{ p.title }}</a>
                      <p class="text-xs text-muted">{{ p.destinationName }}, {{ p.country }}
                        @if (p.isFeatured) { · <span class="text-brand-700">Featured</span> } @if (p.isTrending) { · <span class="text-orange-600">Trending</span> }</p>
                    </div>
                  </div>
                </td>
                <td class="whitespace-nowrap"><span class="font-medium">{{ p.finalPrice | money }}</span>@if (p.finalPrice < p.price) { <span class="ml-1 text-xs text-slate-400 line-through">{{ p.price | money }}</span> }</td>
                <td class="whitespace-nowrap text-slate-600">{{ p.durationDays }}D / {{ p.durationNights }}N</td>
                <td><app-status-badge [status]="p.status" /></td>
                <td class="whitespace-nowrap text-slate-600">{{ p.updatedAt | date: 'mediumDate' }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn-ghost btn-sm" [disabled]="busyId() === p.id" (click)="toggleStatus(p)">{{ p.status === 'published' ? 'Unpublish' : 'Publish' }}</button>
                    <a [routerLink]="['/admin/products', p.id]" class="btn-icon" aria-label="Edit product"><app-icon name="pencil" class="size-4" /></a>
                    <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete package" [disabled]="busyId() === p.id" (click)="remove(p)"><app-icon name="trash" class="size-4" /></button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class ProductListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly busyId = signal<number | null>(null);
  protected readonly list = createPagedList({
    fetch: (query) => this.admin.products({ ...query }),
    initialFilters: { sort: 'updated' } as { search?: string; status?: string; sort: string },
    pageSize: 15,
  });

  protected toggleStatus(product: AdminProductRow): void {
    const next = product.status === 'published' ? 'draft' : 'published';
    this.busyId.set(product.id);
    this.admin.setProductStatus(product.id, next).subscribe({
      next: () => {
        this.toast.success(next === 'published' ? `Published "${product.title}".` : `Unpublished "${product.title}".`);
        this.busyId.set(null);
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.toast.error(error.message);
        this.busyId.set(null);
      },
    });
  }

  protected async remove(product: AdminProductRow): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete package?',
      message: `“${product.title}” will be permanently removed, along with its images, itinerary and offer links. Customers’ saved lists will lose it too. This cannot be undone.`,
      confirmLabel: 'Delete package',
      danger: true,
    });
    if (!ok) return;
    this.busyId.set(product.id);
    this.admin.deleteProduct(product.id).subscribe({
      next: () => {
        this.toast.success('Package deleted.');
        this.busyId.set(null);
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.toast.error(error.message);
        this.busyId.set(null);
      },
    });
  }
}
