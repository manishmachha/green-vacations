import { env } from '../../config/env';
import { db } from '../../database/connection';
import { logger } from '../../core/utils/logger';
import { Outcome } from './route-classifier';

export interface RequestEvent {
  at: Date;
  method: string;
  area: 'public' | 'admin';
  module: string;
  service: string;
  path: string;
  status: number;
  outcome: Outcome;
  durationMs: number;
  userId: number | null;
  errorCode: string | null;
  errorMessage: string | null;
}

const MAX_BUFFER = 5000;
const FLUSH_MS = 10_000;
const PRUNE_MS = 60 * 60 * 1000;

/**
 * Collects one event per API request in memory and writes them to the database in batches,
 * so monitoring adds no database round trip to a customer's request. If the database is
 * unavailable the events are kept (up to a cap) and retried on the next flush.
 */
class RequestRecorder {
  private buffer: RequestEvent[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private pruneTimer: NodeJS.Timeout | null = null;
  private flushing = false;
  private lastWarningAt = 0;

  record(event: RequestEvent): void {
    if (!env.database) return;
    this.buffer.push(event);
    if (this.buffer.length > MAX_BUFFER) this.buffer.splice(0, this.buffer.length - MAX_BUFFER);
  }

  start(): void {
    if (this.flushTimer) return;
    this.flushTimer = setInterval(() => void this.flush(), FLUSH_MS);
    this.flushTimer.unref();
    this.pruneTimer = setInterval(() => void this.prune(), PRUNE_MS);
    this.pruneTimer.unref();
  }

  stop(): void {
    if (this.flushTimer) clearInterval(this.flushTimer);
    if (this.pruneTimer) clearInterval(this.pruneTimer);
    this.flushTimer = this.pruneTimer = null;
  }

  async flush(): Promise<void> {
    if (this.flushing || this.buffer.length === 0 || !env.database) return;
    this.flushing = true;
    const batch = this.buffer.splice(0, 1000);
    try {
      await db.execute(
        `INSERT INTO api_request_log (created_at, method, area, module, service, path, status, outcome, duration_ms, user_id, error_code, error_message) VALUES ?`,
        [batch.map((e) => [e.at, e.method, e.area, e.module, e.service, e.path.slice(0, 255), e.status, e.outcome, e.durationMs, e.userId, e.errorCode, e.errorMessage?.slice(0, 255) ?? null])],
      );
    } catch (error) {
      this.buffer.unshift(...batch);
      if (this.buffer.length > MAX_BUFFER) this.buffer.length = MAX_BUFFER;
      if (Date.now() - this.lastWarningAt > 5 * 60 * 1000) {
        this.lastWarningAt = Date.now();
        logger.warn('Could not store request log; will retry', { message: (error as Error).message, queued: this.buffer.length });
      }
    } finally {
      this.flushing = false;
    }
  }

  /** Drops history older than the retention window. Deletes in slices to keep locks short. */
  private async prune(): Promise<void> {
    if (!env.database) return;
    const cutoff = new Date(Date.now() - env.monitoringRetentionDays * 24 * 60 * 60 * 1000);
    try {
      for (const table of ['api_request_log', 'system_health_log']) {
        for (let i = 0; i < 20; i += 1) {
          const result = await db.execute(`DELETE FROM ${table} WHERE created_at < ? LIMIT 5000`, [cutoff]);
          if (result.affectedRows < 5000) break;
        }
      }
    } catch (error) {
      logger.warn('Could not prune monitoring history', { message: (error as Error).message });
    }
  }
}

export const requestRecorder = new RequestRecorder();
