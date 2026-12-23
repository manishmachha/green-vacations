import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paged } from '../models/api.models';
import { OutboxEmail } from '../models/engage.models';
import { ApiService } from './api.service';

export type MailboxKey = 'general' | 'domestic' | 'europe' | 'international' | 'alerts';

export interface MailOverview {
  configured: boolean;
  transport: string | null;
  from: string;
  replyTo: string;
  mailboxes: Record<MailboxKey, string>;
  counts: Record<string, number>;
}

/** Email delivery: status, department routing and the outbound queue. */
@Injectable({ providedIn: 'root' })
export class MailAdminService {
  private readonly api = inject(ApiService);

  overview(): Observable<MailOverview> {
    return this.api.get('/admin/mail');
  }
  saveRouting(mailboxes: Record<MailboxKey, string>): Observable<unknown> {
    return this.api.put('/admin/mail/routing', mailboxes);
  }
  outbox(query: { status?: string; search?: string; page: number; pageSize: number }): Observable<Paged<OutboxEmail>> {
    return this.api.get('/admin/mail/outbox', query);
  }
  retry(id: number): Observable<unknown> {
    return this.api.post(`/admin/mail/outbox/${id}/retry`, {});
  }
  retryAll(): Observable<unknown> {
    return this.api.post('/admin/mail/outbox/retry', {});
  }
  test(mailbox: MailboxKey): Observable<unknown> {
    return this.api.post('/admin/mail/test', { mailbox });
  }
}
