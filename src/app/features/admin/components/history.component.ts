import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HistoryEvent, OutboxEmail } from '../../../core/models/engage.models';

export const EMAIL_STATUS_TONE: Record<string, string> = {
  sent: 'bg-brand-50 text-brand-700', pending: 'bg-amber-50 text-amber-800', sending: 'bg-amber-50 text-amber-800',
  failed: 'bg-red-50 text-red-700', skipped: 'bg-slate-100 text-slate-600', none: 'bg-slate-100 text-slate-600',
};

export const EMAIL_STATUS_LABEL: Record<string, string> = {
  sent: 'Sent', pending: 'Queued', sending: 'Sending', failed: 'Failed', skipped: 'Not sent', none: 'No email',
};

/** Email delivery and change history of one enquiry or booking. */
@Component({
  selector: 'app-record-history',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6 sm:grid-cols-2' },
  template: `
    <section>
      <h3 class="field-label">Emails</h3>
      <ul class="divide-y divide-line border-y border-line text-sm">
        @for (email of emails(); track email.id) {
          <li class="py-2.5">
            <div class="flex items-start justify-between gap-2">
              <p class="min-w-0"><span class="block truncate font-medium">{{ email.subject }}</span><span class="block truncate text-xs text-muted">{{ email.toAddress }}</span></p>
              <span class="badge shrink-0" [class]="tone[email.status]">{{ label[email.status] }}</span>
            </div>
            @if (email.lastError) { <p class="mt-1 text-xs text-red-700">{{ email.lastError }}</p> }
            @if (canRetry() && (email.status === 'failed' || email.status === 'skipped')) {
              <button type="button" class="link-arrow mt-1 !text-xs" [disabled]="retrying() === email.id" (click)="retry.emit(email.id)">Send again</button>
            }
          </li>
        } @empty {
          <li class="py-2.5 text-muted">No emails were queued.</li>
        }
      </ul>
    </section>
    <section>
      <h3 class="field-label">History</h3>
      <ol class="divide-y divide-line border-y border-line text-sm">
        @for (event of events(); track event.id) {
          <li class="py-2.5">
            <p>{{ event.detail }}</p>
            <p class="text-xs text-muted">{{ event.createdAt | date: 'medium' }}@if (event.actorName) { · {{ event.actorName }} }</p>
          </li>
        } @empty {
          <li class="py-2.5 text-muted">Nothing recorded yet.</li>
        }
      </ol>
    </section>
  `,
})
export class RecordHistoryComponent {
  readonly emails = input.required<OutboxEmail[]>();
  readonly events = input.required<HistoryEvent[]>();
  readonly canRetry = input(false);
  readonly retrying = input<number | null>(null);
  readonly retry = output<number>();
  protected readonly tone = EMAIL_STATUS_TONE;
  protected readonly label = EMAIL_STATUS_LABEL;
}
