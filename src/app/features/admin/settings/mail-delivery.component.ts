import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { MailAdminService, MailOverview, MailboxKey } from '../../../core/services/mail-admin.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { createPagedList } from '../../../shared/utils/paged-list';
import { EMAIL_STATUS_LABEL, EMAIL_STATUS_TONE } from '../components/history.component';

const MAILBOXES: { key: MailboxKey; label: string; hint: string }[] = [
  { key: 'general', label: 'General', hint: 'Contact form, events, MICE and charters' },
  { key: 'domestic', label: 'Domestic holidays', hint: 'Destinations in India' },
  { key: 'europe', label: 'Europe', hint: 'Destinations in Europe' },
  { key: 'international', label: 'Other international', hint: 'All other destinations' },
  { key: 'alerts', label: 'Alerts', hint: 'System errors and administrator alerts' },
];

/** Where enquiries are emailed, whether sending works, and every queued email. */
@Component({
  selector: 'app-mail-delivery',
  imports: [
    DatePipe, ReactiveFormsModule, PageHeaderComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent, TableSkeletonComponent,
    EmptyStateComponent, FormFieldComponent, PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Email delivery" subtitle="Department routing and the outbound email queue." />

    @if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else if (overview(); as o) {
      <div class="mb-6 border-l-4 p-4 text-sm" [class]="o.configured ? 'border-brand-600 bg-brand-50' : 'border-amber-500 bg-amber-50'" role="status">
        @if (o.configured) {
          <p class="font-semibold">Email sending is set up ({{ o.transport === 'resend-https' ? 'Resend API' : 'SMTP' }}).</p>
          <p class="mt-1">Messages are sent from {{ o.from }} and replies go to {{ o.replyTo }}.</p>
        } @else {
          <p class="font-semibold">Email sending is not set up on the server yet.</p>
          <p class="mt-1">Enquiries and bookings are still saved. Add RESEND_API_KEY, or SMTP_HOST, SMTP_USER and SMTP_PASSWORD, to the server environment, restart, then use “Send all again” below.</p>
        }
      </div>

      <form class="card mb-8 p-5 sm:p-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 class="title-sub">Routing</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          @for (box of mailboxes; track box.key) {
            <app-form-field [label]="box.label" [for]="'mb-' + box.key" [hint]="box.hint" [control]="form.controls[box.key]">
              <div class="flex gap-2">
                <input [id]="'mb-' + box.key" class="input" type="email" [formControlName]="box.key" />
                <button type="button" class="btn-secondary btn-sm shrink-0" [disabled]="!o.configured" (click)="test(box.key)">Test</button>
              </div>
            </app-form-field>
          }
        </div>
        <div class="mt-5 flex justify-end"><button type="submit" class="btn-primary" [disabled]="saving() || form.pristine">@if (saving()) { <app-spinner /> } Save routing</button></div>
      </form>

      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 class="title-sub">Queue</h2>
        <div class="flex gap-2">
          <select class="input !w-auto" aria-label="Status" (change)="list.setFilters({ status: value($event) })">
            <option value="">All</option><option value="pending">Queued</option><option value="sent">Sent</option><option value="failed">Failed</option><option value="skipped">Not sent</option>
          </select>
          <button type="button" class="btn-secondary" [disabled]="!o.configured" (click)="retryAll()">Send all again</button>
        </div>
      </div>
    } @else {
      <app-skeleton class="h-96 w-full" />
    }

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="mail" title="No emails" message="Emails queued by enquiries and bookings appear here." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Subject</th><th>To</th><th>Queued</th><th>Attempts</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (e of list.items(); track e.id) {
              <tr>
                <td class="max-w-64"><span class="block truncate">{{ e.subject }}</span>@if (e.lastError) { <span class="block truncate text-xs text-red-700" [title]="e.lastError">{{ e.lastError }}</span> }</td>
                <td>{{ e.toAddress }}</td>
                <td class="whitespace-nowrap">{{ e.createdAt | date: 'd MMM, h:mm a' }}</td>
                <td>{{ e.attempts }}</td>
                <td><span class="badge" [class]="tone[e.status]">{{ labels[e.status] }}</span></td>
                <td class="text-right">@if (e.status === 'failed' || e.status === 'skipped') { <button type="button" class="btn-ghost btn-sm" (click)="retry(e.id)">Send again</button> }</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class MailDeliveryComponent {
  private readonly api = inject(MailAdminService);
  private readonly toast = inject(ToastService);

  protected readonly mailboxes = MAILBOXES;
  protected readonly tone = EMAIL_STATUS_TONE;
  protected readonly labels = EMAIL_STATUS_LABEL;
  protected readonly overview = signal<MailOverview | null>(null);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly saving = signal(false);
  protected readonly list = createPagedList({
    fetch: (query) => this.api.outbox(query),
    initialFilters: {} as { status?: string },
    pageSize: 20,
  });
  protected readonly form = inject(FormBuilder).nonNullable.group({
    general: ['', [Validators.required, Validators.email]],
    domestic: ['', [Validators.required, Validators.email]],
    europe: ['', [Validators.required, Validators.email]],
    international: ['', [Validators.required, Validators.email]],
    alerts: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set(null);
    this.api.overview().subscribe({
      next: (overview) => {
        this.overview.set(overview);
        this.form.reset(overview.mailboxes);
      },
      error: (error: ApiError) => this.error.set(error),
    });
  }

  protected value(event: Event): string | undefined {
    return (event.target as HTMLSelectElement).value || undefined;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.api.saveRouting(this.form.getRawValue()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.form.markAsPristine();
        this.toast.success('Email routing saved.');
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }

  protected test(mailbox: MailboxKey): void {
    this.run(this.api.test(mailbox), 'Test email queued. Check its status in the queue.');
  }
  protected retry(id: number): void {
    this.run(this.api.retry(id), 'Email queued to be sent again.');
  }
  protected retryAll(): void {
    this.run(this.api.retryAll(), 'Unsent emails queued to be sent again.');
  }

  private run(request$: ReturnType<MailAdminService['retry']>, message: string): void {
    request$.subscribe({
      next: () => {
        this.toast.success(message);
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
