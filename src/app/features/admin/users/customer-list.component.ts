import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CustomerDetail } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { User } from '../../../core/models/user.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ACTIVITY_LABELS } from '../../../shared/utils/labels';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-customer-list',
  imports: [DatePipe, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Customers" subtitle="Registered users of the website." />
    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search by name or email" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-44" aria-label="Filter by status" (change)="list.setFilters({ isActive: $any($event.target).value === '' ? undefined : $any($event.target).value })">
        <option value="">All accounts</option><option value="true">Active</option><option value="false">Deactivated</option>
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="users" title="No customers found" message="Customers appear here once they register." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Customer</th><th>Joined</th><th>Last sign-in</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (u of list.items(); track u.id) {
              <tr>
                <td><p class="font-medium">{{ u.firstName }} {{ u.lastName }}</p><p class="text-xs text-muted">{{ u.email }}</p></td>
                <td class="whitespace-nowrap text-slate-600">{{ u.createdAt | date: 'mediumDate' }}</td>
                <td class="whitespace-nowrap text-slate-600">{{ u.lastLoginAt ? (u.lastLoginAt | date: 'medium') : 'Never' }}</td>
                <td><app-status-badge [status]="u.isActive ? 'active' : 'deactivated'" /></td>
                <td><div class="flex justify-end gap-1">
                  <button type="button" class="btn-ghost btn-sm" (click)="view(u)"><app-icon name="eye" class="size-4" /> View</button>
                  <button type="button" class="btn-ghost btn-sm" [class.text-red-600]="u.isActive" [disabled]="busyId() === u.id" (click)="toggleActive(u)">{{ u.isActive ? 'Deactivate' : 'Activate' }}</button>
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="detailOpen()" title="Customer profile" size="lg" (closed)="detailOpen.set(false)">
      @if (detailLoading()) {
        <div class="space-y-3"><app-skeleton class="h-6 w-1/2" /><app-skeleton class="h-24 w-full" /></div>
      } @else if (detail(); as d) {
        <div class="grid gap-4 sm:grid-cols-2">
          <div><p class="text-xs text-muted">Name</p><p class="font-medium">{{ d.firstName }} {{ d.lastName }}</p></div>
          <div><p class="text-xs text-muted">Email</p><p class="font-medium break-all">{{ d.email }}</p></div>
          <div><p class="text-xs text-muted">Phone</p><p class="font-medium">{{ d.phone || '—' }}</p></div>
          <div><p class="text-xs text-muted">Status</p><app-status-badge [status]="d.isActive ? 'active' : 'deactivated'" /></div>
          <div><p class="text-xs text-muted">Joined</p><p class="font-medium">{{ d.createdAt | date: 'medium' }}</p></div>
          <div><p class="text-xs text-muted">Saved packages</p><p class="font-medium">{{ d.savedCount }}</p></div>
        </div>
        <h3 class="mt-6 mb-2 font-sans text-base font-semibold">Recent activity</h3>
        @if (d.activity.length) {
          <ul class="rounded-xl max-h-64 divide-y divide-line overflow-y-auto border border-line">
            @for (a of d.activity; track a.id) {
              <li class="flex justify-between gap-3 px-4 py-2.5 text-sm">
                <span>{{ labels[a.activityType] ?? a.activityType }}@if (a.productTitle) { <span class="text-muted"> · {{ a.productTitle }}</span> }@if (a.searchQuery) { <span class="text-muted"> · “{{ a.searchQuery }}”</span> }</span>
                <time class="shrink-0 text-xs text-muted">{{ a.createdAt | date: 'MMM d, h:mm a' }}</time>
              </li>
            }
          </ul>
        } @else { <p class="text-sm text-muted">No activity recorded.</p> }
      }
    </app-modal>
  `,
})
export class CustomerListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly labels = ACTIVITY_LABELS;
  protected readonly busyId = signal<number | null>(null);
  protected readonly detailOpen = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detail = signal<CustomerDetail | null>(null);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.customers({ ...query }),
    initialFilters: {} as { search?: string; isActive?: string },
    pageSize: 20,
  });

  protected view(user: User): void {
    this.detail.set(null);
    this.detailLoading.set(true);
    this.detailOpen.set(true);
    this.admin.customer(user.id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.detailLoading.set(false);
      },
      error: (error: ApiError) => {
        this.toast.error(error.message);
        this.detailOpen.set(false);
      },
    });
  }

  protected async toggleActive(user: User): Promise<void> {
    if (user.isActive) {
      const ok = await this.confirm.confirm({
        title: 'Deactivate account?',
        message: `${user.firstName} ${user.lastName} will be signed out and unable to sign in until the account is reactivated. Their data is kept.`,
        confirmLabel: 'Deactivate',
        danger: true,
      });
      if (!ok) return;
    }
    this.busyId.set(user.id);
    this.admin.setCustomerActive(user.id, !user.isActive).subscribe({
      next: () => {
        this.toast.success(user.isActive ? 'Account deactivated.' : 'Account activated.');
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
