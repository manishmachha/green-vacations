import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminItineraryRow } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-itinerary-list',
  imports: [DatePipe, RouterLink, IconComponent, PageHeaderComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Itineraries" subtitle="Day-wise plans attached to packages.">
      <a routerLink="/admin/itineraries/new" class="btn-primary"><app-icon name="plus" class="size-4" /> New itinerary</a>
    </app-page-header>
    <div class="mb-4"><app-search-input placeholder="Search by title or package" (searchChange)="list.setFilters({ search: $event || undefined })" /></div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="map" title="No itineraries yet" message="Create a day-wise plan for one of your packages."><a routerLink="/admin/itineraries/new" class="btn-primary">New itinerary</a></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Itinerary</th><th>Package</th><th>Days</th><th>Featured</th><th>Updated</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (i of list.items(); track i.id) {
              <tr>
                <td class="font-medium"><a [routerLink]="['/admin/itineraries', i.id]" class="hover:text-brand-700">{{ i.title }}</a></td>
                <td class="text-slate-600">{{ i.productTitle }}<span class="block text-xs text-muted">{{ i.destinationName }}</span></td>
                <td>{{ i.dayCount }}</td>
                <td>@if (i.isFeatured) { <span class="badge bg-brand-50 text-brand-700">Featured</span> } @else { <span class="text-muted">—</span> }</td>
                <td class="whitespace-nowrap text-slate-600">{{ i.updatedAt | date: 'mediumDate' }}</td>
                <td><div class="flex justify-end gap-1">
                  <a [routerLink]="['/admin/itineraries', i.id]" class="btn-icon" aria-label="Edit"><app-icon name="pencil" class="size-4" /></a>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(i)"><app-icon name="trash" class="size-4" /></button>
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
export class ItineraryListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.itineraries({ ...query }),
    initialFilters: {} as { search?: string },
    pageSize: 20,
  });

  protected async remove(itinerary: AdminItineraryRow): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete itinerary?',
      message: `The day-wise plan “${itinerary.title}” will be removed from “${itinerary.productTitle}”. The product itself stays.`,
      confirmLabel: 'Delete itinerary',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteItinerary(itinerary.id).subscribe({
      next: () => {
        this.toast.success('Itinerary deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
