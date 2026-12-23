import { env } from './config/env';
import { createApp } from './app';
import { closePool } from './database/connection';
import { runMigrations } from './database/migrate';
import { runSeeds } from './database/seeds';
import { alerts, emailPreferences, notifier, startDigestScheduler, startHealthMonitor, stopDigestScheduler, stopHealthMonitor } from './core/notifications';
import { requestRecorder } from './modules/monitoring/request-recorder';
import { logger } from './core/utils/logger';
import { outbox } from './core/mail/outbox';
import { loadMailboxes } from './core/mail/routing';

/**
 * Entry point. The HTTP server starts first so the platform's health check
 * passes immediately; schema migration and seeding then run in the background.
 */
const startedAt = Date.now();

/** Tells the team the app is (back) up and whether the database came up with it. */
function announceStart(database: 'ready' | 'failed' | 'not configured', detail?: string): void {
  notifier.notify({
    type: database === 'failed' ? 'crash' : 'appRestart',
    category: 'System',
    subject: database === 'failed' ? 'App started, but the database is not ready' : 'App started',
    heading: database === 'failed' ? 'App started with a database problem' : 'App started',
    severity: database === 'failed' ? 'critical' : 'success',
    sections: [
      {
        rows: [
          ['Environment', env.isProduction ? 'production' : 'development'],
          ['Database', database],
          ['Startup took', `${((Date.now() - startedAt) / 1000).toFixed(1)} s`],
          ['Node.js', process.version],
          ['Site URL', env.appUrl],
        ],
      },
      { paragraphs: ['This is sent after every start or deploy. Several in a short time mean the app is restarting repeatedly.', ...(detail ? [detail] : [])] },
    ],
    dedupeKey: 'startup',
    dedupeWindowMs: 5 * 60 * 1000,
    bypassCap: true,
  });
}

async function prepareDatabase(): Promise<void> {
  if (!env.database) {
    logger.warn('No database configured (DB_HOST / DATABASE_URL); API endpoints that need data will return 503.');
    announceStart('not configured');
    return;
  }
  // Never log the password; host, port and name are enough to see which database is in use.
  logger.info('Database target', { host: env.database.host, port: env.database.port, database: env.database.database });
  try {
    await runMigrations();
    await runSeeds();
    logger.info('Database is ready');
    await Promise.all([emailPreferences.refresh(), loadMailboxes()]);
    outbox.start();
    outbox.kick();
    announceStart('ready');
  } catch (error) {
    logger.error('Database preparation failed', { message: (error as Error).message });
    await emailPreferences.refresh();
    alerts.databasePreparationFailed((error as Error).message);
    announceStart('failed');
  }
}

const server = createApp().listen(env.port, () => {
  logger.info(`Green Vacations listening on port ${env.port}`, { environment: env.isProduction ? 'production' : 'development' });
  void prepareDatabase();
  startHealthMonitor();
  requestRecorder.start();
  startDigestScheduler();
});

function shutdown(signal: string): void {
  logger.info(`${signal} received, shutting down`);
  stopHealthMonitor();
  stopDigestScheduler();
  outbox.stop();
  requestRecorder.stop();
  notifier.notify({
    type: 'appRestart',
    category: 'System',
    subject: `App is shutting down (${signal})`,
    severity: 'warning',
    sections: [{ rows: [['Signal', signal], ['Uptime', `${Math.round(process.uptime() / 60)} minute(s)`]] }, { paragraphs: ['Expected during a deploy or platform restart. If you did not deploy, check the hosting dashboard.'] }],
    bypassCap: true,
  });
  server.close(async () => {
    await notifier.flush(5000);
    await requestRecorder.flush();
    await closePool();
    process.exit(0);
  });
  // Force exit if connections refuse to close.
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) });
  alerts.processFailure('Unhandled promise rejection', String(reason), reason instanceof Error ? reason.stack : undefined);
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { message: error.message });
  alerts.processFailure('Uncaught exception', error.message, error.stack);
  // The process state is unreliable after this; give the alert a moment to leave, then let the platform restart us.
  void notifier.flush(6000).finally(() => process.exit(1));
});
