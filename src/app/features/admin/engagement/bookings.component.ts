import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../../core/models/api.models';
import { AuthService } from '../../../core/auth/auth.service';
import { AdminBookingDetail, Booking, BookingStatus } from '../../../core/models/engage.models';
import { MailAdminService } from '../../../core/services/mail-admin.service';
import { RecordHistoryComponent } from '../components/history.component';
import { AdminEngagementService } from '../../../core/services/engagement.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-admin-bookings',
  imports: [DatePipe, FormsModule, IconComponent, MoneyPipe, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, SpinnerComponent, RecordHistoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Bookings" subtitle="Booking requests. A request is only a confirmed booking once you mark it confirmed." />
    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search reference, name, email, package…" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-48" aria-label="Status" (change)="list.setFilters({ status: $any($event.target).value || undefined })">
        <option value="">All statuses</option>@for (s of statuses; track s) { <option [value]="s">{{ labels[s] }}</option> }
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="calendar" title="No bookings yet" message="Booking requests will appear here." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Reference</th><th>Customer</th><th>Package</th><th>Travel</th><th>Total</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (b of list.items(); track b.id) {
              <tr>
                <td class="font-mono text-xs font-semibold whitespace-nowrap">{{ b.reference }}</td>
                <td><p class="font-medium">{{ b.contactName }}</p><p class="text-xs text-muted">{{ b.contactEmail }}</p></td>
                <td class="max-w-[14rem] truncate">{{ b.productTitle }}</td>
                <td class="whitespace-nowrap text-slate-600">{{ b.travelDate | date: 'mediumDate' }}<span class="block text-xs text-muted">{{ b.travellers }} traveller(s)</span></td>
                <td class="whitespace-nowrap font-medium">{{ b.totalPrice | money }}</td>
                <td><app-status-badge [status]="statusTone(b.status)" [label]="labels[b.status]" /></td>
                <td><div class="flex justify-end"><button type="button" class="btn-ghost btn-sm" (click)="open(b)"><app-icon name="eye" class="size-4" /> Manage</button></div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="selected() !== null" [title]="'Booking ' + (selected()?.reference ?? '')" [subtitle]="selected()?.productTitle ?? ''" size="xl" [dismissible]="!saving()" (closed)="selected.set(null)">
      @if (selected(); as b) {
        <dl class="grid gap-4 text-sm sm:grid-cols-3">
          <div><dt class="text-xs text-muted">Lead traveller</dt><dd class="font-medium">{{ b.contactName }}</dd></div>
          <div><dt class="text-xs text-muted">Email</dt><dd class="font-medium break-all">{{ b.contactEmail }}</dd></div>
          <div><dt class="text-xs text-muted">Phone</dt><dd class="font-medium">{{ b.contactPhone }}</dd></div>
          <div><dt class="text-xs text-muted">Travel date</dt><dd class="font-medium">{{ b.travelDate | date: 'fullDate' }}</dd></div>
          <div><dt class="text-xs text-muted">Travellers</dt><dd class="font-medium">{{ b.adults ?? b.travellers }} adults, {{ b.children ?? 0 }} children × {{ b.pricePerPerson | money }}</dd></div>
          @if (b.travellerNames?.length) { <div class="sm:col-span-3"><dt class="text-xs text-muted">Also travelling</dt><dd class="font-medium">{{ b.travellerNames!.join(', ') }}</dd></div> }
          <div><dt class="text-xs text-muted">Estimated total</dt><dd class="font-display text-lg font-semibold text-brand-700">{{ b.totalPrice | money }}</dd></div>
          @if (b.specialRequests) { <div class="sm:col-span-3"><dt class="text-xs text-muted">Special requests</dt><dd class="bg-slate-50 p-3 whitespace-pre-line">{{ b.specialRequests }}</dd></div> }
        </dl>
        <div class="mt-5 grid gap-4 sm:grid-cols-[12rem_1fr]">
          <div><label class="mb-1.5 block text-sm font-medium" for="bk-status">Status</label>
            <select id="bk-status" class="input" [(ngModel)]="status">
              <option [value]="b.status">{{ labels[b.status] }} (current)</option>
              @for (next of b.nextStatuses; track next) { <option [value]="next">{{ labels[next] }}</option> }
            </select></div>
          <div><label class="mb-1.5 block text-sm font-medium" for="bk-notes">Note for the customer</label>
            <textarea id="bk-notes" class="input !min-h-20" [(ngModel)]="notes" placeholder="Shown on the customer’s booking page"></textarea></div>
        </div>
        <app-record-history class="mt-6" [emails]="b.emails" [events]="b.events" [canRetry]="canRetry" [retrying]="retrying()" (retry)="retry($event)" />
      }
      <div modal-footer class="contents">
        <a [href]="'mailto:' + selected()?.contactEmail" class="btn-secondary"><app-icon name="mail" class="size-4" /> Email customer</a>
        <button type="button" class="btn-primary" [disabled]="saving()" (click)="save()">@if (saving()) { <app-spinner /> } Save changes</button>
      </div>
    </app-modal>
  `,
})
export class AdminBookingsComponent {
  private readonly admin = inject(AdminEngagementService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.bookings({ ...query }),
    initialFilters: {} as { search?: string; status?: string },
    pageSize: 20,
  });
  private readonly mail = inject(MailAdminService);
  protected readonly canRetry = inject(AuthService).hasPermission('admins.manage');
  protected readonly labels: Record<BookingStatus, string> = {
    requested: 'Requested', under_review: 'Under review', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed',
  };
  protected readonly statuses = Object.keys(this.labels) as BookingStatus[];
  protected readonly selected = signal<AdminBookingDetail | null>(null);
  protected readonly saving = signal(false);
  protected readonly retrying = signal<number | null>(null);
  protected status: BookingStatus = 'requested';
  protected notes = '';

  protected statusTone(status: BookingStatus): string {
    return { requested: 'scheduled', under_review: 'info', confirmed: 'active', completed: 'info', cancelled: 'inactive' }[status];
  }

  protected open(booking: Booking): void {
    this.admin.adminBooking(booking.id).subscribe({
      next: (detail) => this.show(detail),
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  private show(detail: AdminBookingDetail): void {
    this.status = detail.status;
    this.notes = detail.adminNotes ?? '';
    this.selected.set(detail);
  }

  protected save(): void {
    const booking = this.selected();
    if (!booking) return;
    this.saving.set(true);
    this.admin.updateBooking(booking.id, this.status, this.notes.trim() || null).subscribe({
      next: (detail) => {
        this.saving.set(false);
        this.show(detail);
        this.toast.success('Booking updated.');
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error(error.message);
      },
    });
  }

  protected retry(emailId: number): void {
    const booking = this.selected();
    if (!booking) return;
    this.retrying.set(emailId);
    this.mail.retry(emailId).subscribe({
      next: () => {
        this.retrying.set(null);
        this.toast.success('Email queued to be sent again.');
        this.open(booking);
      },
      error: (error: ApiError) => {
        this.retrying.set(null);
        this.toast.error(error.message);
      },
    });
  }
}
