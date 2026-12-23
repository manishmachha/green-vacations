import { Executor, db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../utils/pagination';
import { logger } from '../utils/logger';
import { isMailConfigured, sendMail } from '../utils/mailer';

export type OutboxStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';

export interface OutboxMessage {
  kind: string;
  to: string;
  replyTo?: string | null;
  subject: string;
  html: string;
  text?: string;
  relatedType?: 'enquiry' | 'booking';
  relatedId?: number;
}

export interface OutboxRow {
  id: number;
  kind: string;
  toAddress: string;
  subject: string;
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  relatedType: 'enquiry' | 'booking' | null;
  relatedId: number | null;
  sentAt: string | null;
  createdAt: string;
}

const MAX_ATTEMPTS = 5;
/** Minutes to wait after the 1st, 2nd, 3rd and 4th failure. */
const BACKOFF_MINUTES = [1, 5, 30, 120];
const BATCH = 10;
const PUBLIC_COLUMNS = 'id, kind, to_address, subject, status, attempts, last_error, related_type, related_id, sent_at, created_at';

/** Stores a message. Pass the transaction that saves the record it belongs to, so neither can exist without the other. */
async function enqueue(message: OutboxMessage, executor: Executor = db): Promise<void> {
  await executor.execute(
    `INSERT INTO email_outbox (kind, to_address, reply_to, subject, html, text_body, next_attempt_at, related_type, related_id)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), ?, ?)`,
    [message.kind, message.to, message.replyTo ?? null, message.subject.replace(/[\r\n]+/g, ' ').slice(0, 255), message.html,
     message.text ?? null, message.relatedType ?? null, message.relatedId ?? null],
  );
}

async function deliver(id: number): Promise<void> {
  // Claiming with a conditional update means two app instances can never send the same message.
  const claim = await db.execute(`UPDATE email_outbox SET status = 'sending' WHERE id = ? AND status = 'pending'`, [id]);
  if (claim.affectedRows !== 1) return;
  const row = await queryOne<{ toAddress: string; replyTo: string | null; subject: string; html: string; textBody: string | null; attempts: number }>(
    db,
    'SELECT to_address, reply_to, subject, html, text_body, attempts FROM email_outbox WHERE id = ?',
    [id],
  );
  if (!row) return;
  if (!isMailConfigured()) {
    await db.execute(`UPDATE email_outbox SET status = 'skipped', last_error = ? WHERE id = ?`, ['Email sending is not configured on the server.', id]);
    return;
  }
  try {
    await sendMail(row.toAddress, row.subject, row.html, { text: row.textBody ?? undefined, replyTo: row.replyTo ?? undefined });
    await db.execute(`UPDATE email_outbox SET status = 'sent', attempts = attempts + 1, sent_at = UTC_TIMESTAMP(), last_error = NULL WHERE id = ?`, [id]);
  } catch (error) {
    const cause = ((error as { cause?: Error }).cause ?? (error as Error)).message.slice(0, 500);
    const attempts = row.attempts + 1;
    const exhausted = attempts >= MAX_ATTEMPTS;
    await db.execute(
      'UPDATE email_outbox SET status = ?, attempts = ?, last_error = ?, next_attempt_at = UTC_TIMESTAMP() + INTERVAL ? MINUTE WHERE id = ?',
      [exhausted ? 'failed' : 'pending', attempts, cause, BACKOFF_MINUTES[attempts - 1] ?? 120, id],
    );
    logger.warn('Email delivery failed', { id, attempts, message: cause });
  }
}

let running = false;
let again = false;
let timer: NodeJS.Timeout | null = null;

/** Sends everything that is due. Calls made while it is running are folded into one more pass. */
async function processDue(): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      // A process that died mid-send leaves rows in "sending"; hand them back after five minutes.
      await db.execute(`UPDATE email_outbox SET status = 'pending' WHERE status = 'sending' AND updated_at < CURRENT_TIMESTAMP - INTERVAL 5 MINUTE`);
      const due = await db.query<{ id: number }>(
        `SELECT id FROM email_outbox WHERE status = 'pending' AND next_attempt_at <= UTC_TIMESTAMP() ORDER BY next_attempt_at, id LIMIT ?`,
        [BATCH],
      );
      for (const { id } of due) await deliver(id);
      if (due.length === BATCH) again = true;
    } while (again);
  } catch (error) {
    logger.debug('Email outbox pass failed', { message: (error as Error).message });
  } finally {
    running = false;
  }
}

export const outbox = {
  enqueue,

  /** Fire-and-forget delivery straight after a record is committed. */
  kick(): void {
    void processDue();
  },

  start(): void {
    if (timer) return;
    timer = setInterval(() => void processDue(), 30_000);
    timer.unref();
  },

  stop(): void {
    if (timer) clearInterval(timer);
    timer = null;
  },

  listFor(type: 'enquiry' | 'booking', id: number): Promise<OutboxRow[]> {
    return db.query<OutboxRow>(`SELECT ${PUBLIC_COLUMNS} FROM email_outbox WHERE related_type = ? AND related_id = ? ORDER BY id`, [type, id]);
  },

  async list(filters: { status?: string; search?: string }, page: PageRequest): Promise<{ rows: OutboxRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    if (filters.search) {
      conditions.push('(to_address LIKE ? OR subject LIKE ?)');
      params.push(likePattern(filters.search), likePattern(filters.search));
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM email_outbox ${where}`, params);
    const rows = await db.query<OutboxRow>(`SELECT ${PUBLIC_COLUMNS} FROM email_outbox ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  async counts(): Promise<Record<OutboxStatus, number>> {
    const rows = await db.query<{ status: OutboxStatus; total: number }>('SELECT status, COUNT(*) AS total FROM email_outbox GROUP BY status');
    const result: Record<OutboxStatus, number> = { pending: 0, sending: 0, sent: 0, failed: 0, skipped: 0 };
    rows.forEach((row) => (result[row.status] = row.total));
    return result;
  },

  /** Puts failed or skipped messages back in the queue. With no id, every one of them. */
  async retry(id?: number): Promise<number> {
    const result = await db.execute(
      `UPDATE email_outbox SET status = 'pending', attempts = 0, last_error = NULL, next_attempt_at = UTC_TIMESTAMP()
        WHERE status IN ('failed', 'skipped') ${id ? 'AND id = ?' : ''}`,
      id ? [id] : [],
    );
    outbox.kick();
    return result.affectedRows;
  },
};
