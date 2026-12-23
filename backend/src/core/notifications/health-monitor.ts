import { monitorEventLoopDelay } from 'node:perf_hooks';
import { getHeapStatistics } from 'node:v8';
import { env } from '../../config/env';
import { pingDatabase } from '../../database/connection';
import { logger } from '../utils/logger';
import { HealthSample, monitoringRepository } from '../../modules/monitoring/monitoring.repository';
import { notifier } from './notifier';

/**
 * Watches the things that fail quietly: the database connection, memory and a blocked event loop.
 * Emails only on a change of state (down, recovered) or a sustained problem, never every check.
 * If the whole app is down it cannot email: the missing daily digest is the signal for that.
 */
const eventLoop = monitorEventLoopDelay({ resolution: 20 });
let timer: NodeJS.Timeout | null = null;
let databaseDownSince: Date | null = null;
let consecutiveFailures = 0;
const unsavedSamples: HealthSample[] = [];
let pendingSample: { databaseOk: boolean; databaseLatencyMs: number | null } | null = null;

export const healthState = {
  database: 'unknown' as 'unknown' | 'ok' | 'down',
  lastCheckAt: null as Date | null,
  lastError: null as string | null,
};

const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);

export function memorySnapshot() {
  const heap = getHeapStatistics();
  return {
    rssMb: mb(process.memoryUsage().rss),
    heapUsedMb: mb(heap.used_heap_size),
    heapLimitMb: mb(heap.heap_size_limit),
    heapPercent: Math.round((heap.used_heap_size / heap.heap_size_limit) * 100),
  };
}

async function check(): Promise<void> {
  healthState.lastCheckAt = new Date();
  if (env.database) {
    const pingStarted = Date.now();
    const database = await pingDatabase();
    const databaseLatencyMs = Date.now() - pingStarted;
    pendingSample = { databaseOk: database.ok, databaseLatencyMs: database.ok ? databaseLatencyMs : null };
    if (!database.ok) {
      consecutiveFailures += 1;
      healthState.lastError = database.error ?? 'UNKNOWN';
      // Two misses in a row filters out a single dropped connection.
      if (consecutiveFailures >= 2 && !databaseDownSince) {
        databaseDownSince = new Date();
        healthState.database = 'down';
        notifier.notify({
          type: 'databaseHealth',
          category: 'Health',
          subject: 'Database is unreachable',
          heading: 'The app cannot reach its database',
          severity: 'critical',
          sections: [
            { rows: [['Error code', database.error], ['Failed checks in a row', consecutiveFailures], ['Database host', env.database.host]] },
            { paragraphs: ['Pages that need data (packages, bookings, sign-in) will fail until the database is back. You will get another email when it recovers.'] },
          ],
          dedupeKey: 'health:db-down',
          dedupeWindowMs: 60 * 60 * 1000,
          bypassCap: true,
        });
      }
    } else {
      if (databaseDownSince) {
        const minutes = Math.max(1, Math.round((Date.now() - databaseDownSince.getTime()) / 60000));
        notifier.notify({
          type: 'databaseHealth',
          category: 'Health',
          subject: 'Database recovered',
          heading: 'Database connection is back',
          severity: 'success',
          sections: [{ rows: [['Downtime', `about ${minutes} minute(s)`], ['Database version', database.version]] }],
          bypassCap: true,
        });
      }
      databaseDownSince = null;
      consecutiveFailures = 0;
      healthState.database = 'ok';
      healthState.lastError = null;
    }
  }

  const memory = memorySnapshot();
  if (memory.heapPercent >= 85) {
    notifier.notify({
      type: 'performance',
      category: 'Health',
      subject: `High memory use (${memory.heapPercent}% of heap)`,
      severity: 'warning',
      sections: [
        { rows: [['Heap used', `${memory.heapUsedMb} MB of ${memory.heapLimitMb} MB`], ['Resident memory', `${memory.rssMb} MB`]] },
        { paragraphs: ['The app may be leaking memory or under unusual load. The platform will restart it if it runs out.'] },
      ],
      dedupeKey: 'health:memory',
      dedupeWindowMs: 6 * 60 * 60 * 1000,
    });
  }

  // monitorEventLoopDelay reports nanoseconds.
  const p99 = eventLoop.percentile(99) / 1e6;
  eventLoop.reset();
  if (pendingSample) {
    // History for the admin monitoring screen; a failed write must not disturb the check itself.
    unsavedSamples.push({ at: new Date(), ...pendingSample, heapPercent: Math.min(memory.heapPercent, 100), rssMb: memory.rssMb, eventLoopMs: Math.round(p99), uptimeSeconds: Math.round(process.uptime()) });
    if (unsavedSamples.length > 720) unsavedSamples.splice(0, unsavedSamples.length - 720);
    pendingSample = null;
    // While the database is down the samples (including the failed checks) wait here and are written on recovery.
    const batch = unsavedSamples.splice(0);
    monitoringRepository.insertHealth(batch).catch((error) => {
      unsavedSamples.unshift(...batch);
      logger.debug('Could not store health samples yet', { message: (error as Error).message });
    });
  }
  if (p99 >= 1000) {
    notifier.notify({
      type: 'performance',
      category: 'Health',
      subject: `Slow event loop (p99 ${Math.round(p99)} ms)`,
      severity: 'warning',
      sections: [{ paragraphs: ['Requests were delayed because the server was busy. This is usually a heavy query or CPU-bound task.'] }],
      dedupeKey: 'health:event-loop',
      dedupeWindowMs: 3 * 60 * 60 * 1000,
    });
  }
}

export function startHealthMonitor(): void {
  if (timer) return;
  eventLoop.enable();
  timer = setInterval(() => {
    check().catch((error) => logger.warn('Health check failed', { message: (error as Error).message }));
  }, env.notify.healthIntervalMinutes * 60 * 1000);
  timer.unref();
  // First reading shortly after boot, so the digest and status endpoint are not 'unknown' for minutes.
  setTimeout(() => {
    check().catch((error) => logger.warn('Health check failed', { message: (error as Error).message }));
  }, 20 * 1000).unref();
}

export function stopHealthMonitor(): void {
  if (timer) clearInterval(timer);
  timer = null;
  eventLoop.disable();
}
