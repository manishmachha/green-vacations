import { env } from '../../config/env';
import { cachedMailboxes } from '../mail/routing';
import { logger } from '../utils/logger';
import { isMailConfigured, sendMail } from '../utils/mailer';
import { EmailType, emailPreferences } from './preferences';
import { render, Section, Severity } from './template';

export interface Notification {
  /** Which on/off switch controls this email. Test emails cannot be switched off. */
  type: EmailType | 'test';
  /** Short tag shown in the subject, e.g. "Booking", "Error", "Security". */
  category: string;
  subject: string;
  heading?: string;
  severity?: Severity;
  sections: Section[];
  link?: { label: string; url: string };
  /** Notifications with the same key are sent at most once per `dedupeWindowMs`. */
  dedupeKey?: string;
  dedupeWindowMs?: number;
  /** Critical alerts are exempt from the hourly cap. */
  bypassCap?: boolean;
}

const HOUR = 60 * 60 * 1000;
const subjectPrefix = () => `[Green Vacations${env.isProduction ? '' : ' dev'}]`;

/**
 * Emails system, security and administration events to the alerts mailbox.
 *
 * Design rules: sending is fire-and-forget and can never throw into the request that triggered it;
 * repeated identical alerts are collapsed; an hourly cap stops an incident from flooding the inbox;
 * and a failure to send is only logged, never turned into another alert (which would loop).
 */
class Notifier {
  private queue: Promise<unknown> = Promise.resolve();
  private pending = 0;
  private readonly dedupe = new Map<string, { sentAt: number; suppressed: number }>();
  private sentTimes: number[] = [];

  /** Counters shown in the daily digest. */
  readonly stats = { sent: 0, failed: 0, suppressed: 0, capped: 0, lastError: null as string | null, lastSentAt: null as Date | null };

  get enabled(): boolean {
    return env.notify.enabled && isMailConfigured() && Boolean(cachedMailboxes().alerts);
  }

  /** Queues a notification. Returns immediately. */
  notify(notification: Notification): void {
    if (!this.enabled) {
      logger.debug('Notification skipped (disabled or SMTP not configured)', { subject: notification.subject });
      return;
    }
    if (notification.type !== 'test' && !emailPreferences.isEnabled(notification.type)) return;
    const now = Date.now();
    let suppressedBefore = 0;
    if (notification.dedupeKey) {
      const seen = this.dedupe.get(notification.dedupeKey);
      if (seen && now - seen.sentAt < (notification.dedupeWindowMs ?? 15 * 60 * 1000)) {
        seen.suppressed += 1;
        this.stats.suppressed += 1;
        return;
      }
      suppressedBefore = seen?.suppressed ?? 0;
      this.dedupe.set(notification.dedupeKey, { sentAt: now, suppressed: 0 });
      this.pruneDedupe(now);
    }
    this.sentTimes = this.sentTimes.filter((time) => now - time < HOUR);
    if (!notification.bypassCap && this.sentTimes.length >= env.notify.maxPerHour) {
      this.stats.capped += 1;
      logger.warn('Notification held back: hourly email cap reached', { subject: notification.subject });
      return;
    }
    this.sentTimes.push(now);
    this.pending += 1;
    this.queue = this.queue.then(() => this.deliver(notification, suppressedBefore)).finally(() => {
      this.pending -= 1;
    });
  }

  /** Sends immediately, skipping the on/off switches, dedupe and the cap. Resolves true only when the mail was accepted. */
  async sendNow(notification: Notification): Promise<boolean> {
    if (!this.enabled) return false;
    return this.deliver(notification, 0);
  }

  /** Waits for queued messages, used before the process exits. */
  async flush(timeoutMs = 5000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (this.pending > 0 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  private pruneDedupe(now: number): void {
    if (this.dedupe.size < 500) return;
    for (const [key, value] of this.dedupe) {
      if (now - value.sentAt > 6 * HOUR) this.dedupe.delete(key);
    }
  }

  private async deliver(notification: Notification, suppressedBefore: number): Promise<boolean> {
    const sections = [...notification.sections];
    if (suppressedBefore > 0) {
      sections.push({ paragraphs: [`${suppressedBefore} similar alert(s) were suppressed since the previous email of this kind.`] });
    }
    if (this.stats.capped > 0 && !notification.dedupeKey?.startsWith('digest')) {
      sections.push({ paragraphs: [`${this.stats.capped} other notification(s) were held back by the hourly email cap since the last digest; they are summarised there.`] });
    }
    const { html, text } = render({
      severity: notification.severity ?? 'info',
      heading: notification.heading ?? notification.subject,
      sections,
      link: notification.link,
    });
    const subject = `${subjectPrefix()} ${notification.category}: ${notification.subject}`.replace(/[\r\n]+/g, ' ').slice(0, 200);
    // One retry covers a transient SMTP hiccup without delaying the queue for long.
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        await sendMail(cachedMailboxes().alerts, subject, html, { text });
        this.stats.sent += 1;
        this.stats.lastError = null;
        this.stats.lastSentAt = new Date();
        return true;
      } catch (error) {
        const cause = (error as { cause?: Error }).cause ?? (error as Error);
        this.stats.lastError = cause.message;
        if (attempt === 2) {
          this.stats.failed += 1;
          logger.warn('Could not send notification email', { subject: notification.subject, message: cause.message });
        } else {
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
    }
    return false;
  }
}

export const notifier = new Notifier();
