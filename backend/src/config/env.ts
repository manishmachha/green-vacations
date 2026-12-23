import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

/**
 * Centralised, validated environment configuration.
 *
 * Nothing else in the backend reads `process.env` directly, so every
 * environment-specific value (database, secrets, URLs) lives here.
 * On GoDaddy hosting the platform injects PORT and the DB_* variables;
 * locally they come from a git-ignored `.env` file.
 */
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const isProduction = process.env['NODE_ENV'] === 'production';

function readJwtSecret(): string {
  const secret = process.env['JWT_SECRET'];
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (isProduction) {
    // Fail loudly: a missing signing secret must never silently fall back.
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
  }
  // Development convenience only: sessions are invalidated on every restart.
  return randomBytes(48).toString('hex');
}

/**
 * TLS for a database on another machine: GoDaddy's managed MySQL can refuse sign-in without it.
 * The hostname is never checked, because the platform only gives an IP address.
 * DB_SSL=off turns TLS off; DB_SSL=no-verify keeps it but accepts any certificate.
 */
function databaseSsl(host: string) {
  const mode = process.env['DB_SSL'] || (['127.0.0.1', 'localhost', '::1'].includes(host) ? 'off' : 'verify');
  return mode === 'off' ? undefined : { rejectUnauthorized: mode !== 'no-verify' };
}

function readDatabaseConfig() {
  const e = process.env;
  if (e['DB_HOST']) {
    return {
      host: e['DB_HOST'],
      port: Number(e['DB_PORT'] || 3306),
      database: e['DB_NAME'],
      user: e['DB_USER'],
      password: e['DB_PASSWORD'],
      ssl: databaseSsl(e['DB_HOST']),
    };
  }
  if (e['DATABASE_URL']) {
    const url = new URL(e['DATABASE_URL']);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      database: url.pathname.replace(/^\//, ''),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      ssl: databaseSsl(url.hostname),
    };
  }
  return null;
}

export const env = {
  isProduction,
  port: Number(process.env['PORT']) || 3000,
  database: readDatabaseConfig(),
  jwtSecret: readJwtSecret(),
  jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '12h',
  corsOrigins: (process.env['CORS_ORIGINS'] || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  /** Public base URL of the site; used to build links in emails. */
  appUrl: (process.env['APP_URL'] || 'http://localhost:3000').replace(/\/$/, ''),
  /** Bootstrap super-admin, created on first start if no super admin exists. */
  adminEmail: process.env['ADMIN_EMAIL'] || '',
  adminPassword: process.env['ADMIN_PASSWORD'] || '',
  /**
   * Changing this value once re-applies ADMIN_EMAIL / ADMIN_PASSWORD to that account (created if
   * missing, password reset, role Super Admin, reactivated). Used to recover admin access.
   */
  adminResetKey: process.env['ADMIN_FORCE_RESET'] || '',
  seedSampleData: process.env['SEED_SAMPLE_DATA'] !== 'false',
  maxUploadBytes: Number(process.env['UPLOAD_MAX_MB'] || 5) * 1024 * 1024,
  /**
   * HTTPS email API (Resend). Preferred over SMTP when set, because some hosts block outbound SMTP ports.
   * The From address (SMTP_FROM) must belong to a domain verified with the provider.
   */
  resendApiKey: process.env['RESEND_API_KEY'] || '',
  smtp: {
    host: process.env['SMTP_HOST'] || '',
    port: Number(process.env['SMTP_PORT'] || 587),
    user: process.env['SMTP_USER'] || '',
    password: process.env['SMTP_PASSWORD'] || '',
    from: process.env['MAIL_FROM'] || process.env['SMTP_FROM'] || 'Green Vacations <info@greenvacations.co>',
    /** Where replies go when an email does not set its own reply address. */
    replyTo: process.env['MAIL_REPLY_TO'] || 'info@greenvacations.co',
  },
  /**
   * Team mailboxes used to route enquiries, bookings and alerts. These are the starting values;
   * an administrator can change them under Email settings.
   */
  mailboxes: {
    general: process.env['MAIL_GENERAL'] || 'info@greenvacations.co',
    domestic: process.env['MAIL_DOMESTIC'] || 'domestic@greenvacations.co',
    europe: process.env['MAIL_EUROPE'] || 'europe@greenvacations.co',
    international: process.env['MAIL_INTERNATIONAL'] || 'intl@greenvacations.co',
    alerts: process.env['NOTIFY_EMAIL'] || 'alerts@greenvacations.co',
  },
  /**
   * Operational notifications (bookings, sign-ups, errors, health, daily digest) are emailed to
   * NOTIFY_EMAIL. They need SMTP to be configured and can be switched off with NOTIFY_ENABLED=false.
   */
  /** How many days of request and health history the monitoring screens keep. */
  monitoringRetentionDays: Math.max(Number(process.env['MONITOR_RETENTION_DAYS'] || 30), 1),
  notify: {
    enabled: process.env['NOTIFY_ENABLED'] !== 'false',
    /** Upper bound on instant emails per hour, so an incident cannot flood the inbox. */
    maxPerHour: Number(process.env['NOTIFY_MAX_PER_HOUR'] || 40),
    /** Hour (0-23, India time) at which the daily digest is sent. */
    digestHour: Math.min(Math.max(Number(process.env['NOTIFY_DIGEST_HOUR'] || 8), 0), 23),
    /** Minutes between health checks. */
    healthIntervalMinutes: Math.max(Number(process.env['NOTIFY_HEALTH_MINUTES'] || 2), 1),
  },
};
