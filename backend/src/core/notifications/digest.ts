import { env } from '../../config/env';
import { db } from '../../database/connection';
import { logger } from '../utils/logger';
import { healthState, memorySnapshot } from './health-monitor';
import { metrics } from './metrics';
import { notifier } from './notifier';
import { emailPreferences } from './preferences';
import { Row, Section, formatIst } from './template';

const SETTING_KEY = 'notify_digest_last_sent';
const money = (value: number) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const num = (value: unknown) => Number(value ?? 0);

/** Calendar date and hour in India time, so the digest lands at a fixed local hour. */
function istNow(): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

const since = (column: string) => `${column} >= (NOW() - INTERVAL 24 HOUR)`;

async function one<T>(sql: string): Promise<T> {
  return (await db.query<T>(sql))[0] as T;
}

/** Builds the last-24-hours summary of customers, sales, activity and system health. */
export async function buildDigest(): Promise<Section[]> {
  const [users, bookings, bookingsOpen, enquiries, enquiriesOpen, reviews, activity, totals, searches, viewed, admin, logins] = await Promise.all([
    one<{ total: number }>(`SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code = 'customer' AND ${since('u.created_at')}`),
    one<{ total: number; value: number }>(`SELECT COUNT(*) AS total, COALESCE(SUM(total_price), 0) AS value FROM bookings WHERE ${since('created_at')}`),
    one<{ pending: number; value: number }>(`SELECT COUNT(*) AS pending, COALESCE(SUM(total_price), 0) AS value FROM bookings WHERE status IN ('requested', 'under_review')`),
    db.query<{ type: string; total: number }>(`SELECT type, COUNT(*) AS total FROM enquiries WHERE ${since('created_at')} GROUP BY type`),
    one<{ waiting: number }>(`SELECT COUNT(*) AS waiting FROM enquiries WHERE status = 'new' AND created_at < (NOW() - INTERVAL 24 HOUR)`),
    one<{ total: number; average: number | null }>(`SELECT COUNT(*) AS total, AVG(rating) AS average FROM reviews WHERE ${since('created_at')}`),
    db.query<{ activityType: string; total: number }>(`SELECT activity_type, COUNT(*) AS total FROM user_activity WHERE ${since('created_at')} GROUP BY activity_type`),
    one<{ customers: number; products: number }>(
      `SELECT (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code = 'customer') AS customers,
              (SELECT COUNT(*) FROM products WHERE status = 'published') AS products`,
    ),
    db.query<{ searchQuery: string; total: number }>(
      `SELECT search_query, COUNT(*) AS total FROM user_activity WHERE activity_type = 'search' AND search_query IS NOT NULL AND ${since('created_at')} GROUP BY search_query ORDER BY total DESC LIMIT 5`,
    ),
    db.query<{ title: string; total: number }>(
      `SELECT p.title, COUNT(*) AS total FROM user_activity a JOIN products p ON p.id = a.product_id WHERE a.activity_type = 'view_product' AND ${since('a.created_at')} GROUP BY p.id, p.title ORDER BY total DESC LIMIT 5`,
    ),
    db.query<{ summary: string; adminName: string | null; createdAt: string }>(
      `SELECT l.summary, CONCAT(u.first_name, ' ', u.last_name) AS admin_name, l.created_at FROM admin_activity_log l LEFT JOIN users u ON u.id = l.admin_id WHERE ${since('l.created_at')} ORDER BY l.created_at DESC LIMIT 15`,
    ),
    one<{ users: number }>(`SELECT COUNT(DISTINCT user_id) AS users FROM user_activity WHERE activity_type = 'login' AND ${since('created_at')}`),
  ]);

  const byType = (type: string) => num(activity.find((row) => row.activityType === type)?.total);
  const enquiryTotal = enquiries.reduce((sum, row) => sum + num(row.total), 0);
  const enquiryBreakdown = enquiries.map((row) => `${row.total} ${row.type}`).join(', ');
  const requests = metrics.snapshot();
  const memory = memorySnapshot();

  const attention: string[] = [];
  if (num(bookingsOpen.pending) > 0) attention.push(`${bookingsOpen.pending} booking request(s) are waiting for a decision (${money(num(bookingsOpen.value))} estimated).`);
  if (num(enquiriesOpen.waiting) > 0) attention.push(`${enquiriesOpen.waiting} enquiry(ies) have been waiting more than 24 hours with no status change.`);
  if (healthState.database === 'down') attention.push('The database is currently unreachable.');
  if (requests.serverErrors > 0) attention.push(`${requests.serverErrors} request(s) failed with a server error.`);

  const sections: Section[] = [
    { title: 'Needs attention', paragraphs: attention.length ? attention : ['Nothing needs attention. All quiet.'] },
    {
      title: 'Last 24 hours',
      rows: [
        ['New customers', num(users.total)],
        ['Booking requests', `${num(bookings.total)} (${money(num(bookings.value))} estimated)`],
        ['Enquiries', enquiryTotal ? `${enquiryTotal} (${enquiryBreakdown})` : 0],
        ['Reviews', num(reviews.total) ? `${reviews.total}, average ${Number(reviews.average).toFixed(1)}★` : 0],
        ['Customers signed in', `${num(logins.users)} (${byType('login')} sign-ins)`],
        ['Package views', byType('view_product')],
        ['Searches', byType('search')],
        ['Favourites added / removed', `${byType('favorite_added')} / ${byType('favorite_removed')}`],
        ['Profile / password changes', `${byType('profile_updated')} / ${byType('password_changed')}`],
      ] as Row[],
    },
    { title: 'Totals', rows: [['Registered customers', num(totals.customers)], ['Published packages', num(totals.products)]] },
  ];
  if (searches.length) sections.push({ title: 'Top searches', rows: searches.map((row) => [row.searchQuery, `${row.total}×`] as Row) });
  if (viewed.length) sections.push({ title: 'Most viewed packages', rows: viewed.map((row) => [row.title, `${row.total} views`] as Row) });
  if (admin.length) sections.push({ title: 'Admin changes', rows: admin.map((row) => [row.adminName ?? 'Unknown', row.summary] as Row) });

  sections.push({
    title: 'App health',
    rows: [
      ['Database', healthState.database],
      ['Uptime', `${(process.uptime() / 3600).toFixed(1)} hours`],
      ['API requests', `${requests.requests} (avg ${requests.averageMs} ms) since ${formatIst(requests.since)}`],
      ['Server errors (5xx)', requests.serverErrors],
      ['Client errors / rate limited', `${requests.clientErrors} / ${requests.rateLimited}`],
      ['Slow requests (over 3 s)', requests.slow],
      ['Failed sign-ins', requests.failedLogins],
      ['Memory', `${memory.rssMb} MB resident, heap ${memory.heapPercent}%`],
      ['Alert emails sent / suppressed / held back', `${notifier.stats.sent} / ${notifier.stats.suppressed} / ${notifier.stats.capped}`],
    ] as Row[],
  });
  return sections;
}

async function sendDigest(): Promise<boolean> {
  const sections = await buildDigest();
  const ok = await notifier.sendNow({
    type: 'dailyDigest',
    category: 'Daily digest',
    subject: `Activity and health summary for ${istNow().date}`,
    heading: 'Daily activity & health digest',
    severity: sections[0]?.paragraphs?.[0]?.startsWith('Nothing') ? 'info' : 'warning',
    sections,
    dedupeKey: 'digest',
  });
  if (ok) {
    metrics.reset();
    notifier.stats.suppressed = 0;
    notifier.stats.capped = 0;
  }
  return ok;
}

let timer: NodeJS.Timeout | null = null;
let running = false;

/** Checks every few minutes whether today's digest is due; the last-sent date is stored so restarts never repeat it. */
async function tick(): Promise<void> {
  if (running || !env.database || !notifier.enabled) return;
  await emailPreferences.refresh();
  if (!emailPreferences.isEnabled('dailyDigest')) return;
  const { date, hour } = istNow();
  if (hour < env.notify.digestHour) return;
  running = true;
  try {
    const rows = await db.query<{ settingValue: string | null }>('SELECT setting_value FROM site_settings WHERE setting_key = ?', [SETTING_KEY]);
    if (rows[0]?.settingValue === date) return;
    if (await sendDigest()) {
      await db.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [SETTING_KEY, date]);
      logger.info('Daily digest sent', { date });
    }
  } catch (error) {
    logger.warn('Daily digest failed', { message: (error as Error).message });
  } finally {
    running = false;
  }
}

export function startDigestScheduler(): void {
  if (timer) return;
  timer = setInterval(() => void tick(), 5 * 60 * 1000);
  timer.unref();
  // Catch up shortly after boot if today's digest has not gone out yet.
  setTimeout(() => void tick(), 90 * 1000).unref();
}

export function stopDigestScheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}

/** Sends the digest now, regardless of schedule (used by the admin test endpoint). */
export const sendDigestNow = sendDigest;
