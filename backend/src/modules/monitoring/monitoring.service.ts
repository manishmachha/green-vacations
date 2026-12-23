import { buildPagedResult } from '../../core/responses/api-response';
import { healthState, memorySnapshot, notifier } from '../../core/notifications';
import { toPageRequest } from '../../core/utils/pagination';
import { env } from '../../config/env';
import { pingDatabase } from '../../database/connection';
import { Aggregate, AggregateRow, Grouping, MonitoringFilters, monitoringRepository } from './monitoring.repository';

type Range = '1h' | '6h' | '24h' | '7d' | '30d';

/** Window length and chart resolution for each selectable range. */
const RANGES: Record<Range, { ms: number; bucketSeconds: number }> = {
  '1h': { ms: 60 * 60 * 1000, bucketSeconds: 60 },
  '6h': { ms: 6 * 60 * 60 * 1000, bucketSeconds: 5 * 60 },
  '24h': { ms: 24 * 60 * 60 * 1000, bucketSeconds: 15 * 60 },
  '7d': { ms: 7 * 24 * 60 * 60 * 1000, bucketSeconds: 2 * 60 * 60 },
  '30d': { ms: 30 * 24 * 60 * 60 * 1000, bucketSeconds: 8 * 60 * 60 },
};

interface CommonQuery { range: Range; module?: string; area?: string; method?: string }

function window(range: Range): { from: Date; to: Date } {
  const to = new Date();
  return { from: new Date(to.getTime() - RANGES[range].ms), to };
}

const filtersOf = (query: CommonQuery, extra: Partial<MonitoringFilters> = {}): MonitoringFilters => ({
  ...window(query.range),
  module: query.module,
  area: query.area,
  method: query.method,
  ...extra,
});

const percent = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 10000) / 100 : 0);

/** Adds the rates every table and card shows. Success + client errors + server errors always equals total. */
function withRates<T extends Aggregate>(row: T) {
  return {
    ...row,
    successRate: percent(row.success, row.total),
    clientErrorRate: percent(row.clientErrors, row.total),
    failureRate: percent(row.serverErrors, row.total),
  };
}

/** Fills quiet periods with zeros so charts show real gaps instead of joining distant points. */
function fillBuckets<T extends { bucket: number }>(rows: T[], from: Date, to: Date, bucketSeconds: number, empty: Omit<T, 'bucket'>): (T & { time: string })[] {
  const byBucket = new Map(rows.map((row) => [Number(row.bucket), row]));
  const start = Math.floor(from.getTime() / 1000 / bucketSeconds) * bucketSeconds;
  const end = Math.floor(to.getTime() / 1000 / bucketSeconds) * bucketSeconds;
  const filled: (T & { time: string })[] = [];
  for (let bucket = start; bucket <= end; bucket += bucketSeconds) {
    const row = byBucket.get(bucket) ?? ({ ...empty, bucket } as T);
    filled.push({ ...row, bucket, time: new Date(bucket * 1000).toISOString() });
  }
  return filled;
}

/** ok / degraded / down, from the database state, memory, and how the last 15 minutes of requests went. */
function overallStatus(recent: Aggregate, database: { ok: boolean }, heapPercent: number): { status: 'ok' | 'degraded' | 'down'; reasons: string[] } {
  const reasons: string[] = [];
  if (!database.ok) return { status: 'down', reasons: ['The database is unreachable.'] };
  if (heapPercent >= 85) reasons.push(`Memory use is high (${heapPercent}% of heap).`);
  if (recent.total >= 20 && percent(recent.serverErrors, recent.total) >= 5) reasons.push(`${percent(recent.serverErrors, recent.total)}% of requests failed in the last 15 minutes.`);
  if (recent.total >= 20 && recent.avgMs >= 2000) reasons.push(`Average response time is ${recent.avgMs} ms.`);
  return { status: reasons.length ? 'degraded' : 'ok', reasons };
}

async function liveHealth() {
  const started = Date.now();
  const database = env.database ? await pingDatabase() : { ok: false, error: 'NOT_CONFIGURED', version: undefined };
  const latencyMs = Date.now() - started;
  const memory = memorySnapshot();
  return {
    database: { ok: database.ok, latencyMs: database.ok ? latencyMs : null, version: database.version ?? null, error: database.ok ? null : database.error ?? null },
    memory,
    uptimeSeconds: Math.round(process.uptime()),
    nodeVersion: process.version,
    environment: env.isProduction ? 'production' : 'development',
    email: { enabled: notifier.enabled, ...notifier.stats },
    lastCheckAt: healthState.lastCheckAt,
  };
}

export const monitoringService = {
  async overview(query: CommonQuery) {
    const current = filtersOf(query);
    const span = current.to.getTime() - current.from.getTime();
    const previous = { ...current, from: new Date(current.from.getTime() - span), to: current.from };
    const fifteenMinutes = { ...current, from: new Date(Date.now() - 15 * 60 * 1000), to: new Date() };
    const moduleScope = { from: current.from, to: current.to };

    const [totals, prevTotals, recent, series, byModule, byMethod, byStatus, topFailing, topErrors, modules, health] = await Promise.all([
      monitoringRepository.totals(current),
      monitoringRepository.totals(previous),
      monitoringRepository.totals(fifteenMinutes),
      monitoringRepository.series(current, RANGES[query.range].bucketSeconds),
      monitoringRepository.grouped(current, 'module', 20),
      monitoringRepository.grouped(current, 'method', 10),
      monitoringRepository.byStatus(current, 8),
      monitoringRepository.groupedPage({ ...current }, 'endpoint', { hasFailures: true, sort: 'serverErrors', order: 'desc' }, toPageRequest(1, 6)),
      monitoringRepository.topErrorCodes(current, 8),
      monitoringRepository.modules(moduleScope.from, moduleScope.to),
      liveHealth(),
    ]);
    const p95 = await monitoringRepository.percentile95(current, totals.total);
    const state = overallStatus(recent, health.database, health.memory.heapPercent);

    return {
      range: query.range,
      from: current.from,
      to: current.to,
      health: { ...state, ...health },
      totals: { ...withRates(totals), p95Ms: p95, requestsPerMinute: Math.round((totals.total / (span / 60000)) * 100) / 100 },
      previous: withRates(prevTotals),
      series: fillBuckets(series, current.from, current.to, RANGES[query.range].bucketSeconds, { success: 0, clientErrors: 0, serverErrors: 0, avgMs: 0 }),
      bucketSeconds: RANGES[query.range].bucketSeconds,
      byModule: byModule.map(withRates),
      byMethod: byMethod.map(withRates),
      byStatus,
      topFailingEndpoints: topFailing.rows.map(withRates),
      topErrors,
      modules,
    };
  },

  async breakdown(query: CommonQuery & { by: Grouping; search?: string; hasFailures?: boolean; sort: string; order: 'asc' | 'desc'; page?: number; pageSize?: number }) {
    const page = toPageRequest(query.page, query.pageSize ?? 15);
    const { rows, total } = await monitoringRepository.groupedPage(filtersOf(query, { search: query.search }), query.by, { hasFailures: !!query.hasFailures, sort: query.sort, order: query.order }, page);
    return buildPagedResult(rows.map((row: AggregateRow) => withRates(row)), page.page, page.pageSize, total);
  },

  async requests(query: CommonQuery & { search?: string; outcome?: string; status?: number; sort: string; order: 'asc' | 'desc'; page?: number; pageSize?: number }) {
    const page = toPageRequest(query.page, query.pageSize ?? 20);
    const { rows, total } = await monitoringRepository.requestsPage(filtersOf(query, { search: query.search, outcome: query.outcome, status: query.status }), { sort: query.sort, order: query.order }, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async health(query: { range: Range }) {
    const { from, to } = window(query.range);
    const [live, history, totals] = await Promise.all([
      liveHealth(),
      monitoringRepository.healthSeries(from, to, RANGES[query.range].bucketSeconds),
      monitoringRepository.healthTotals(from, to),
    ]);
    const checks = totals?.checks ?? 0;
    return {
      range: query.range,
      live,
      uptimePercent: checks ? percent(checks - (totals?.failedChecks ?? 0), checks) : null,
      checks,
      failedChecks: totals?.failedChecks ?? 0,
      avgLatencyMs: totals?.avgLatencyMs ?? null,
      history: fillBuckets(history, from, to, RANGES[query.range].bucketSeconds, { checks: 0, failedChecks: 0, avgLatencyMs: null, maxLatencyMs: null, avgHeap: 0, maxHeap: 0, avgRssMb: 0, maxEventLoopMs: 0 }),
      bucketSeconds: RANGES[query.range].bucketSeconds,
    };
  },
};
