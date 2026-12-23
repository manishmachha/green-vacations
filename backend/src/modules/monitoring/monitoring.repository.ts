import { PageRequest, likePattern } from '../../core/utils/pagination';
import { db, queryOne } from '../../database/connection';

export interface MonitoringFilters {
  from: Date;
  to: Date;
  module?: string;
  area?: string;
  method?: string;
  outcome?: string;
  status?: number;
  search?: string;
}

export interface HealthSample {
  at: Date;
  databaseOk: boolean;
  databaseLatencyMs: number | null;
  heapPercent: number;
  rssMb: number;
  eventLoopMs: number;
  uptimeSeconds: number;
}

export interface Aggregate {
  total: number;
  success: number;
  clientErrors: number;
  serverErrors: number;
  avgMs: number;
  maxMs: number;
}

export interface AggregateRow extends Aggregate {
  module?: string;
  service?: string;
  method?: string;
  status?: number;
  lastSeen?: string;
}

/** Whitelisted, so a sort name from the browser can never reach the SQL text. */
const AGGREGATE_AS = `COUNT(*) AS total,
       COALESCE(SUM(outcome = 'success'), 0) AS success,
       COALESCE(SUM(outcome = 'client_error'), 0) AS client_errors,
       COALESCE(SUM(outcome = 'server_error'), 0) AS server_errors,
       COALESCE(ROUND(AVG(duration_ms)), 0) AS avg_ms,
       COALESCE(MAX(duration_ms), 0) AS max_ms,
       MAX(created_at) AS last_seen`;

const AGGREGATE_SORTS: Record<string, string> = {
  name: 'name_sort',
  total: 'total',
  success: 'success',
  clientErrors: 'client_errors',
  serverErrors: 'server_errors',
  successRate: '(success / total)',
  failureRate: '(server_errors / total)',
  avgMs: 'avg_ms',
  maxMs: 'max_ms',
  lastSeen: 'last_seen',
};

const REQUEST_SORTS: Record<string, string> = {
  time: 'created_at',
  status: 'status',
  duration: 'duration_ms',
  method: 'method',
  module: 'module',
  service: 'service',
};

export const GROUPINGS = {
  module: { select: 'module', group: 'module', name: 'module' },
  service: { select: 'module, service', group: 'module, service', name: 'service' },
  method: { select: 'method', group: 'method', name: 'method' },
  endpoint: { select: 'module, service, method', group: 'module, service, method', name: "CONCAT(method, ' ', service)" },
} as const;
export type Grouping = keyof typeof GROUPINGS;

function where(filters: MonitoringFilters): { clause: string; params: unknown[] } {
  const conditions = ['created_at >= ?', 'created_at < ?'];
  const params: unknown[] = [filters.from, filters.to];
  if (filters.module) { conditions.push('module = ?'); params.push(filters.module); }
  if (filters.area) { conditions.push('area = ?'); params.push(filters.area); }
  if (filters.method) { conditions.push('method = ?'); params.push(filters.method); }
  if (filters.outcome) { conditions.push('outcome = ?'); params.push(filters.outcome); }
  if (filters.status) { conditions.push('status = ?'); params.push(filters.status); }
  if (filters.search) {
    const pattern = likePattern(filters.search);
    conditions.push('(service LIKE ? OR path LIKE ? OR module LIKE ? OR error_code LIKE ? OR error_message LIKE ?)');
    params.push(pattern, pattern, pattern, pattern, pattern);
  }
  return { clause: `WHERE ${conditions.join(' AND ')}`, params };
}

export const monitoringRepository = {
  async totals(filters: MonitoringFilters): Promise<Aggregate> {
    const w = where(filters);
    const row = await queryOne<Aggregate>(db, `SELECT ${AGGREGATE_AS} FROM api_request_log ${w.clause}`, w.params);
    return row ?? { total: 0, success: 0, clientErrors: 0, serverErrors: 0, avgMs: 0, maxMs: 0 };
  },

  /** 95th percentile response time in milliseconds. */
  async percentile95(filters: MonitoringFilters, total: number): Promise<number> {
    if (total === 0) return 0;
    const w = where(filters);
    const row = await queryOne<{ durationMs: number }>(
      db,
      `SELECT duration_ms FROM api_request_log ${w.clause} ORDER BY duration_ms LIMIT 1 OFFSET ?`,
      [...w.params, Math.floor((total - 1) * 0.95)],
    );
    return row?.durationMs ?? 0;
  },

  /** Counts per time bucket; the bucket is epoch seconds computed without touching time zones. */
  async series(filters: MonitoringFilters, bucketSeconds: number) {
    const w = where(filters);
    return db.query<{ bucket: number; success: number; clientErrors: number; serverErrors: number; avgMs: number }>(
      `SELECT FLOOR(TIMESTAMPDIFF(SECOND, '1970-01-01 00:00:00', created_at) / ?) * ? AS bucket,
              COALESCE(SUM(outcome = 'success'), 0) AS success,
              COALESCE(SUM(outcome = 'client_error'), 0) AS client_errors,
              COALESCE(SUM(outcome = 'server_error'), 0) AS server_errors,
              COALESCE(ROUND(AVG(duration_ms)), 0) AS avg_ms
         FROM api_request_log ${w.clause}
        GROUP BY bucket ORDER BY bucket`,
      [bucketSeconds, bucketSeconds, ...w.params],
    );
  },

  async grouped(filters: MonitoringFilters, by: Grouping, limit: number): Promise<AggregateRow[]> {
    const w = where(filters);
    const g = GROUPINGS[by];
    return db.query<AggregateRow>(
      `SELECT ${g.select}, ${AGGREGATE_AS} FROM api_request_log ${w.clause} GROUP BY ${g.group} ORDER BY total DESC LIMIT ?`,
      [...w.params, limit],
    );
  },

  async byStatus(filters: MonitoringFilters, limit: number): Promise<{ status: number; total: number }[]> {
    const w = where(filters);
    return db.query(`SELECT status, COUNT(*) AS total FROM api_request_log ${w.clause} GROUP BY status ORDER BY total DESC LIMIT ?`, [...w.params, limit]);
  },

  async topErrorCodes(filters: MonitoringFilters, limit: number): Promise<{ errorCode: string; status: number; total: number; lastSeen: string }[]> {
    const w = where({ ...filters, outcome: undefined });
    return db.query(
      `SELECT error_code, MAX(status) AS status, COUNT(*) AS total, MAX(created_at) AS last_seen
         FROM api_request_log ${w.clause} AND error_code IS NOT NULL
        GROUP BY error_code ORDER BY total DESC LIMIT ?`,
      [...w.params, limit],
    );
  },

  async modules(from: Date, to: Date): Promise<string[]> {
    const rows = await db.query<{ module: string }>('SELECT DISTINCT module FROM api_request_log WHERE created_at >= ? AND created_at < ? ORDER BY module', [from, to]);
    return rows.map((row) => row.module);
  },

  /** Paged aggregate table for the module / service / method / endpoint views. */
  async groupedPage(
    filters: MonitoringFilters,
    by: Grouping,
    options: { hasFailures: boolean; sort: string; order: 'asc' | 'desc' },
    page: PageRequest,
  ): Promise<{ rows: AggregateRow[]; total: number }> {
    const w = where(filters);
    const g = GROUPINGS[by];
    const having = options.hasFailures ? 'HAVING server_errors > 0' : '';
    const orderColumn = AGGREGATE_SORTS[options.sort] ?? 'total';
    const direction = options.order === 'asc' ? 'ASC' : 'DESC';
    const inner = `SELECT ${g.select}, ${g.name} AS name_sort, ${AGGREGATE_AS} FROM api_request_log ${w.clause} GROUP BY ${g.group} ${having}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM (${inner}) grouped`, w.params);
    const rows = await db.query<AggregateRow>(
      `${inner} ORDER BY ${orderColumn} ${direction}, name_sort ASC LIMIT ? OFFSET ?`,
      [...w.params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },

  async requestsPage(filters: MonitoringFilters, options: { sort: string; order: 'asc' | 'desc' }, page: PageRequest) {
    const w = where(filters);
    const orderColumn = REQUEST_SORTS[options.sort] ?? 'created_at';
    const direction = options.order === 'asc' ? 'ASC' : 'DESC';
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM api_request_log ${w.clause}`, w.params);
    const rows = await db.query<{
      id: number; createdAt: string; method: string; area: string; module: string; service: string; path: string; status: number;
      outcome: string; durationMs: number; userId: number | null; errorCode: string | null; errorMessage: string | null;
    }>(
      `SELECT id, created_at, method, area, module, service, path, status, outcome, duration_ms, user_id, error_code, error_message
         FROM api_request_log ${w.clause} ORDER BY ${orderColumn} ${direction}, id DESC LIMIT ? OFFSET ?`,
      [...w.params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },

  // -- Health history -------------------------------------------------------
  async insertHealth(samples: HealthSample[]): Promise<void> {
    await db.execute(
      `INSERT INTO system_health_log (created_at, database_ok, database_latency_ms, heap_percent, rss_mb, event_loop_ms, uptime_seconds) VALUES ?`,
      [samples.map((s) => [s.at, Number(s.databaseOk), s.databaseLatencyMs, s.heapPercent, s.rssMb, s.eventLoopMs, s.uptimeSeconds])],
    );
  },

  async healthSeries(from: Date, to: Date, bucketSeconds: number) {
    return db.query<{ bucket: number; checks: number; failedChecks: number; avgLatencyMs: number | null; maxLatencyMs: number | null; avgHeap: number; maxHeap: number; avgRssMb: number; maxEventLoopMs: number }>(
      `SELECT FLOOR(TIMESTAMPDIFF(SECOND, '1970-01-01 00:00:00', created_at) / ?) * ? AS bucket,
              COUNT(*) AS checks,
              COALESCE(SUM(database_ok = 0), 0) AS failed_checks,
              ROUND(AVG(database_latency_ms)) AS avg_latency_ms,
              MAX(database_latency_ms) AS max_latency_ms,
              ROUND(AVG(heap_percent)) AS avg_heap,
              MAX(heap_percent) AS max_heap,
              ROUND(AVG(rss_mb)) AS avg_rss_mb,
              MAX(event_loop_ms) AS max_event_loop_ms
         FROM system_health_log WHERE created_at >= ? AND created_at < ?
        GROUP BY bucket ORDER BY bucket`,
      [bucketSeconds, bucketSeconds, from, to],
    );
  },

  async healthTotals(from: Date, to: Date) {
    return queryOne<{ checks: number; failedChecks: number; avgLatencyMs: number | null }>(
      db,
      `SELECT COUNT(*) AS checks, COALESCE(SUM(database_ok = 0), 0) AS failed_checks, ROUND(AVG(database_latency_ms)) AS avg_latency_ms
         FROM system_health_log WHERE created_at >= ? AND created_at < ?`,
      [from, to],
    );
  },
};
