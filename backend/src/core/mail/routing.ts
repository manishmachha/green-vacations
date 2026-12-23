import { env } from '../../config/env';
import { Department } from '../constants/catalog';
import { siteSettings } from '../site/site-settings';

export const MAILBOX_KEYS = ['general', 'domestic', 'europe', 'international', 'alerts'] as const;
export type MailboxKey = (typeof MAILBOX_KEYS)[number];
export type Mailboxes = Record<MailboxKey, string>;

export const ROUTING_SETTING = 'email_routing';

/** Destination region → team: India is domestic, Europe has its own desk, the rest is international. */
export function departmentForRegion(region: string | null | undefined): Department {
  if (!region) return 'general';
  if (region === 'india') return 'domestic';
  return region === 'europe' ? 'europe' : 'international';
}

let current: Mailboxes = { ...env.mailboxes };

/** The addresses in force: saved admin choices over the environment defaults. */
export async function loadMailboxes(): Promise<Mailboxes> {
  let saved: Partial<Mailboxes> = {};
  try {
    saved = JSON.parse((await siteSettings.all())[ROUTING_SETTING] || '{}') as Partial<Mailboxes>;
  } catch {
    saved = {};
  }
  current = Object.fromEntries(MAILBOX_KEYS.map((key) => [key, saved[key] || env.mailboxes[key]])) as Mailboxes;
  return current;
}

/** Last loaded addresses, for callers that cannot wait (alerts raised while the database is down). */
export const cachedMailboxes = (): Mailboxes => current;
