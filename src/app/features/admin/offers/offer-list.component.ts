import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../../core/models/api.models';
import { Offer } from '../../../core/models/catalog.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-offer-list',
  imports: [RouterLink, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Offers" subtitle="Promotions and discounts applied to selected packages.">
      <a routerLink="/admin/offers/new" class="btn-primary"><app-icon name="plus" class="size-4" /> New offer</a>
    </app-page-header>
    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search offers" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-44" aria-label="Filter by status" (change)="list.setFilters({ status: $any($event.target).value || undefined })">
        <option value="">All statuses</option><option value="active">Active now</option><option value="scheduled">Scheduled</option><option value="expired">Expired</option><option value="inactive">Switched off</option>
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="gift" title="No offers found" message="Create an offer to discount selected packages."><a routerLink="/admin/offers/new" class="btn-primary">New offer</a></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Offer</th><th>Discount</th><th>Validity</th><th>Packages</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (o of list.items(); track o.id) {
              <tr>
                <td><a [routerLink]="['/admin/offers', o.id]" class="font-medium hover:text-brand-700">{{ o.title }}</a>@if (o.isFeatured) { <span class="badge ml-2 bg-brand-50 text-brand-700">Featured</span> }</td>
                <td class="whitespace-nowrap">{{ o.discountType === 'percentage' ? o.discountValue + '%' : '₹' + o.discountValue }}</td>
                <td class="whitespace-nowrap text-slate-600">{{ o.startDate }} → {{ o.endDate }}</td>
                <td>{{ o.productCount }}</td>
                <td><app-status-badge [status]="o.status" /></td>
                <td><div class="flex justify-end gap-1">
                  <button type="button" class="btn-ghost btn-sm" [disabled]="busyId() === o.id" (click)="toggleActive(o)">{{ o.isActive ? 'Switch off' : 'Switch on' }}</button>
                  <a [routerLink]="['/admin/offers', o.id]" class="btn-icon" aria-label="Edit"><app-icon name="pencil" class="size-4" /></a>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(o)"><app-icon name="trash" class="size-4" /></button>
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class OfferListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly busyId = signal<number | null>(null);
  protected readonly list = createPagedList({
    fetch: (query) => this.admin.offers({ ...query }),
    initialFilters: {} as { search?: string; status?: string },
    pageSize: 15,
  });

  protected toggleActive(offer: Offer): void {
    this.busyId.set(offer.id);
    this.admin.setOfferActive(offer.id, !offer.isActive).subscribe({
      next: () => {
        this.toast.success(offer.isActive ? 'Offer switched off.' : 'Offer switched on.');
        this.busyId.set(null);
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.toast.error(error.message);
        this.busyId.set(null);
      },
    });
  }

  protected async remove(offer: Offer): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete offer?',
      message: `“${offer.title}” will be removed and its discount will stop applying to ${offer.productCount} package(s) immediately.`,
      confirmLabel: 'Delete offer',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteOffer(offer.id).subscribe({
      next: () => {
        this.toast.success('Offer deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
