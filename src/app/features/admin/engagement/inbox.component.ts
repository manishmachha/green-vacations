import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/models/api.models';
import { AdminEnquiry, AdminEnquiryDetail, Department, EnquiryStatus, EnquiryType } from '../../../core/models/engage.models';
import { AdminEngagementService } from '../../../core/services/engagement.service';
import { MailAdminService } from '../../../core/services/mail-admin.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { EMAIL_STATUS_LABEL, EMAIL_STATUS_TONE, RecordHistoryComponent } from '../components/history.component';
import { SearchInputComponent } from '../components/search-input.component';

const TYPE_LABELS: Record<EnquiryType, string> = { package: 'Package', custom: 'Custom trip', event: 'Event', mice: 'MICE', charter: 'Charter', contact: 'Contact' };
const STATUS_LABELS: Record<EnquiryStatus, string> = { new: 'New', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' };
const DEPARTMENT_LABELS: Record<Department, string> = { general: 'General', domestic: 'Domestic', europe: 'Europe', international: 'International' };
const STATUS_TONE: Record<EnquiryStatus, string> = {
  new: 'bg-amber-50 text-amber-800', in_progress: 'bg-sky-50 text-sky-800', resolved: 'bg-brand-50 text-brand-700', closed: 'bg-slate-100 text-slate-600',
};

@Component({
  selector: 'app-inbox',
  imports: [
    DatePipe, FormsModule, RouterLink, IconComponent, PageHeaderComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent,
    EmptyStateComponent, ErrorStateComponent, ModalComponent, SpinnerComponent, RecordHistoryComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Enquiries" subtitle="Every enquiry is saved here, whether or not the notification email was delivered." />
    <div class="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
      <app-search-input placeholder="Search reference, name, email or subject" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input" aria-label="Type" (change)="list.setFilters({ type: value($event) })">
        <option value="">All types</option>@for (t of types; track t) { <option [value]="t">{{ typeLabels[t] }}</option> }
      </select>
      <select class="input" aria-label="Department" (change)="list.setFilters({ department: value($event) })">
        <option value="">All departments</option>@for (d of departments; track d) { <option [value]="d">{{ departmentLabels[d] }}</option> }
      </select>
      <select class="input" aria-label="Status" (change)="list.setFilters({ status: value($event) })">
        <option value="">All statuses</option>@for (s of statuses; track s) { <option [value]="s">{{ statusLabels[s] }}</option> }
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="mail" title="No enquiries found" message="Enquiries from the website appear here." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Reference</th><th>From</th><th>About</th><th>Department</th><th>Assigned to</th><th>Email</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (e of list.items(); track e.id) {
              <tr [class.font-semibold]="e.status === 'new'">
                <td class="whitespace-nowrap"><span class="font-mono text-xs">{{ e.reference }}</span><span class="block text-xs font-normal text-muted">{{ e.createdAt | date: 'd MMM, h:mm a' }}</span></td>
                <td><span class="block">{{ e.name }}</span><span class="block text-xs font-normal text-muted">{{ e.email }}</span></td>
                <td class="max-w-56"><span class="block truncate">{{ regarding(e) }}</span><span class="badge bg-sand text-ink">{{ typeLabels[e.type] }}</span></td>
                <td>{{ departmentLabels[e.department] }}</td>
                <td class="font-normal">{{ e.assigneeName || 'Unassigned' }}</td>
                <td><span class="badge" [class]="emailTone[e.emailStatus]">{{ emailLabels[e.emailStatus] }}</span></td>
                <td><span class="badge" [class]="statusTone[e.status]">{{ statusLabels[e.status] }}</span></td>
                <td><div class="flex justify-end gap-1">
                  <button type="button" class="btn-ghost btn-sm" (click)="open(e.id)">Open<span class="sr-only"> {{ e.reference }}</span></button>
                  <button type="button" class="btn-icon text-red-700" [attr.aria-label]="'Delete ' + e.reference" (click)="remove(e)"><app-icon name="trash" class="size-4" /></button>
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="selected() !== null" [title]="selected()?.reference ?? ''" [subtitle]="selected()?.name ?? ''" size="xl" [dismissible]="!saving()" (closed)="selected.set(null)">
      @if (selected(); as e) {
        <dl class="grid gap-4 text-sm sm:grid-cols-3">
          <div><dt class="field-label">Email</dt><dd class="break-all"><a [href]="'mailto:' + e.email + '?subject=' + e.reference" class="underline">{{ e.email }}</a></dd></div>
          <div><dt class="field-label">Phone</dt><dd>@if (e.phone) { <a [href]="'tel:' + e.phone" class="underline">{{ e.phone }}</a> } @else { Not given }</dd></div>
          <div><dt class="field-label">Type</dt><dd>{{ typeLabels[e.type] }}</dd></div>
          @if (e.productTitle) { <div class="sm:col-span-3"><dt class="field-label">Package</dt><dd><a [routerLink]="['/packages', e.productSlug]" class="underline" target="_blank">{{ e.productTitle }}</a></dd></div> }
          @for (field of details(e); track field.label) { <div><dt class="field-label">{{ field.label }}</dt><dd>{{ field.value }}</dd></div> }
        </dl>
        <div class="rounded-xl mt-4 border-l-2 border-brass-400 bg-canvas p-4 text-sm leading-relaxed whitespace-pre-line">{{ e.message }}</div>

        <div class="mt-5 grid gap-4 sm:grid-cols-3">
          <label class="block"><span class="field-label">Status</span><select class="input" [(ngModel)]="status">@for (s of statuses; track s) { <option [value]="s">{{ statusLabels[s] }}</option> }</select></label>
          <label class="block"><span class="field-label">Department</span><select class="input" [(ngModel)]="department">@for (d of departments; track d) { <option [value]="d">{{ departmentLabels[d] }}</option> }</select></label>
          <label class="block"><span class="field-label">Assigned to</span><select class="input" [(ngModel)]="assignedTo"><option [ngValue]="null">Unassigned</option>@for (person of assignees(); track person.id) { <option [ngValue]="person.id">{{ person.name }}</option> }</select></label>
          <label class="block sm:col-span-3"><span class="field-label">Internal notes</span><textarea class="input !min-h-20" [(ngModel)]="notes" maxlength="3000" placeholder="Visible to staff only"></textarea></label>
        </div>

        <app-record-history class="mt-6" [emails]="e.emails" [events]="e.events" [canRetry]="canRetry" [retrying]="retrying()" (retry)="retry($event)" />
      }
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="selected.set(null)">Close</button>
        <button type="button" class="btn-primary" [disabled]="saving()" (click)="save()">@if (saving()) { <app-spinner /> } Save changes</button>
      </div>
    </app-modal>
  `,
})
export class InboxComponent {
  private readonly admin = inject(AdminEngagementService);
  private readonly mail = inject(MailAdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  protected readonly canRetry = inject(AuthService).hasPermission('admins.manage');

  protected readonly types = Object.keys(TYPE_LABELS) as EnquiryType[];
  protected readonly statuses = Object.keys(STATUS_LABELS) as EnquiryStatus[];
  protected readonly departments = Object.keys(DEPARTMENT_LABELS) as Department[];
  protected readonly typeLabels = TYPE_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly departmentLabels = DEPARTMENT_LABELS;
  protected readonly statusTone = STATUS_TONE;
  protected readonly emailTone = EMAIL_STATUS_TONE;
  protected readonly emailLabels = EMAIL_STATUS_LABEL;

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.enquiries({ ...query }),
    initialFilters: {} as { search?: string; type?: string; status?: string; department?: string },
    pageSize: 20,
  });
  protected readonly selected = signal<AdminEnquiryDetail | null>(null);
  protected readonly assignees = signal<{ id: number; name: string }[]>([]);
  protected readonly saving = signal(false);
  protected readonly retrying = signal<number | null>(null);
  protected status: EnquiryStatus = 'new';
  protected department: Department = 'general';
  protected assignedTo: number | null = null;
  protected notes = '';

  constructor() {
    this.admin.assignees().subscribe({ next: (list) => this.assignees.set(list), error: () => undefined });
  }

  protected value(event: Event): string | undefined {
    return (event.target as HTMLSelectElement).value || undefined;
  }

  protected regarding(e: AdminEnquiry): string {
    return e.productTitle || e.offeringName || e.destinationName || e.destinationText || e.subject || 'General message';
  }

  /** The answers that were actually given, with a label for each. */
  protected details(e: AdminEnquiry): { label: string; value: string | number }[] {
    const date = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null);
    const people = e.adults != null ? `${e.adults} adults, ${e.children ?? 0} children` : null;
    const rows: [string, string | number | null][] = [
      ['Service', e.offeringName], ['Destination', e.destinationName], ['Other places', e.destinationText], ['Departing from', e.departureLocation],
      ['Company', e.company], ['Subject', e.subject], ['Travel date', date(e.travelDate)], ['Return date', date(e.returnDate)],
      ['Preferred date', date(e.preferredDate)], ['Travellers', people ?? e.travellers], ['People', e.guestCount],
      ['Preferred location', e.preferredLocation], ['Budget', e.budgetRange],
    ];
    return rows.filter((row) => row[1] !== null && row[1] !== '').map(([label, value]) => ({ label, value: value! }));
  }

  protected open(id: number): void {
    this.admin.enquiry(id).subscribe({
      next: (detail) => this.show(detail),
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  private show(detail: AdminEnquiryDetail): void {
    this.status = detail.status;
    this.department = detail.department;
    this.assignedTo = detail.assignedTo;
    this.notes = detail.adminNotes ?? '';
    this.selected.set(detail);
  }

  protected save(): void {
    const enquiry = this.selected();
    if (!enquiry) return;
    this.saving.set(true);
    this.admin
      .updateEnquiry(enquiry.id, { status: this.status, department: this.department, assignedTo: this.assignedTo, adminNotes: this.notes.trim() || null })
      .subscribe({
        next: (detail) => {
          this.saving.set(false);
          this.show(detail);
          this.toast.success('Enquiry updated.');
          this.list.reload();
        },
        error: (error: ApiError) => {
          this.saving.set(false);
          this.toast.error(error.message);
        },
      });
  }

  protected retry(emailId: number): void {
    const enquiry = this.selected();
    if (!enquiry) return;
    this.retrying.set(emailId);
    this.mail.retry(emailId).subscribe({
      next: () => {
        this.retrying.set(null);
        this.toast.success('Email queued to be sent again.');
        this.open(enquiry.id);
        this.list.reload();
      },
      error: (error: ApiError) => {
        this.retrying.set(null);
        this.toast.error(error.message);
      },
    });
  }

  protected async remove(enquiry: AdminEnquiry): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete enquiry?', message: `${enquiry.reference} from ${enquiry.name} and its history will be permanently deleted. Closing it instead keeps the record.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.admin.deleteEnquiry(enquiry.id).subscribe({
      next: () => {
        this.toast.success('Enquiry deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
