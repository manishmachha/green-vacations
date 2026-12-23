import { env } from '../../config/env';
import { db } from '../../database/connection';
import { logger } from '../utils/logger';

/**
 * Which emails are switched on. The admin "Email notifications" screen is built from this list,
 * so adding an entry here (and tagging the email with its key) is all a new email type needs.
 * Everything is on until an admin turns it off.
 */
export const EMAIL_GROUPS = [
  {
    id: 'business',
    title: 'Bookings and customers',
    description: 'Sent to the team desk that handles the destination.',
    items: [
      { key: 'newUser', label: 'New customer registrations', description: 'Someone creates an account.' },
      { key: 'bookingCreated', label: 'New booking requests', description: 'A customer asks to book a package.' },
      { key: 'bookingCancelled', label: 'Booking cancellations', description: 'A customer cancels their booking.' },
      { key: 'enquiry', label: 'Enquiries and contact messages', description: 'Package, contact, event, MICE, charter and tailor-made enquiries.' },
      { key: 'review', label: 'Reviews', description: 'A review is posted or updated.' },
    ],
  },
  {
    id: 'security',
    title: 'Security and admin activity',
    description: 'Sent to the alerts mailbox about accounts and the admin portal.',
    items: [
      { key: 'staffSignIn', label: 'Staff sign-ins', description: 'Someone signs in to the admin portal.' },
      { key: 'failedSignIn', label: 'Repeated failed sign-ins', description: 'Possible password guessing.' },
      { key: 'passwordActivity', label: 'Password resets and changes', description: 'An account asks for a reset link or changes its password.' },
      { key: 'adminChange', label: 'Sensitive admin changes', description: 'Deletions, staff changes and other important edits.' },
    ],
  },
  {
    id: 'system',
    title: 'System health',
    description: 'Sent to the alerts mailbox about the website itself.',
    items: [
      { key: 'appRestart', label: 'App started or shutting down', description: 'Every deploy and every restart by the hosting platform.' },
      { key: 'serverError', label: 'Server errors', description: 'A request fails because of a problem in the app.' },
      { key: 'crash', label: 'Crashes and startup failures', description: 'The app crashes or cannot prepare its database.' },
      { key: 'databaseHealth', label: 'Database down or recovered', description: 'The app loses or regains its database connection.' },
      { key: 'performance', label: 'Performance warnings', description: 'High memory use or a slow server.' },
      { key: 'dailyDigest', label: 'Daily summary', description: 'One email each morning with activity and health.' },
    ],
  },
  {
    id: 'customer',
    title: 'Emails to customers',
    description: 'Sent to the customer’s own email address. Password reset links are always sent, so nobody gets locked out.',
    items: [
      { key: 'customerBooking', label: 'Booking request confirmation', description: 'Confirms to the customer that you received their booking request.' },
      { key: 'customerEnquiry', label: 'Enquiry acknowledgement', description: 'Tells the customer you received their message.' },
    ],
  },
] as const;

export type EmailType = (typeof EMAIL_GROUPS)[number]['items'][number]['key'];
export const EMAIL_TYPES = EMAIL_GROUPS.flatMap((group) => group.items.map((item) => item.key)) as [EmailType, ...EmailType[]];

type Overrides = Partial<Record<EmailType, boolean>>;

const SETTING_KEY = 'email_preferences';
/** Another running copy of the app may have saved a change, so the cache is re-read after this long. */
const REFRESH_MS = 60 * 1000;
let cache: Overrides = {};
let loadedAt = 0;

async function read(): Promise<Overrides> {
  const rows = await db.query<{ settingValue: string | null }>('SELECT setting_value FROM site_settings WHERE setting_key = ?', [SETTING_KEY]);
  try {
    return JSON.parse(rows[0]?.settingValue || '{}') as Overrides;
  } catch {
    return {};
  }
}

export const emailPreferences = {
  /** Synchronous so it can be asked from anywhere; answers from the cache and refreshes it in the background. */
  isEnabled(type: EmailType): boolean {
    if (Date.now() - loadedAt > REFRESH_MS) void emailPreferences.refresh();
    return cache[type] ?? true;
  },

  /** Re-reads the saved choices. If the database is unavailable the last known choices stay in force. */
  async refresh(): Promise<void> {
    if (!env.database) return;
    loadedAt = Date.now();
    try {
      cache = await read();
    } catch (error) {
      logger.debug('Could not load email preferences', { message: (error as Error).message });
    }
  },

  /** The full list with current on/off state, for the admin screen. */
  async list() {
    cache = await read();
    loadedAt = Date.now();
    return EMAIL_GROUPS.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item, enabled: cache[item.key] ?? true })) }));
  },

  async save(changes: Overrides): Promise<void> {
    const next = { ...(await read()), ...changes };
    await db.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [SETTING_KEY, JSON.stringify(next)]);
    cache = next;
    loadedAt = Date.now();
  },
};
