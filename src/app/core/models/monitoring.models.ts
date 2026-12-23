export type MonitoringRange = '1h' | '6h' | '24h' | '7d' | '30d';

export interface MonitoringFilters {
  range: MonitoringRange;
  module?: string;
  area?: 'public' | 'admin';
  method?: string;
}

export interface Aggregate {
  total: number;
  success: number;
  clientErrors: number;
  serverErrors: number;
  avgMs: number;
  maxMs: number;
  successRate: number;
  clientErrorRate: number;
  failureRate: number;
}

export interface AggregateRow extends Aggregate {
  module?: string;
  service?: string;
  method?: string;
  lastSeen?: string;
}

export interface SeriesPoint {
  time: string;
  bucket: number;
  success: number;
  clientErrors: number;
  serverErrors: number;
  avgMs: number;
}

export interface HealthLive {
  database: { ok: boolean; latencyMs: number | null; version: string | null; error: string | null };
  memory: { rssMb: number; heapUsedMb: number; heapLimitMb: number; heapPercent: number };
  uptimeSeconds: number;
  nodeVersion: string;
  environment: string;
  email: { enabled: boolean; sent: number; failed: number; suppressed: number; capped: number; lastError: string | null; lastSentAt: string | null };
  lastCheckAt: string | null;
}

export interface MonitoringOverview {
  range: MonitoringRange;
  from: string;
  to: string;
  health: HealthLive & { status: 'ok' | 'degraded' | 'down'; reasons: string[] };
  totals: Aggregate & { p95Ms: number; requestsPerMinute: number };
  previous: Aggregate;
  series: SeriesPoint[];
  bucketSeconds: number;
  byModule: AggregateRow[];
  byMethod: AggregateRow[];
  byStatus: { status: number; total: number }[];
  topFailingEndpoints: AggregateRow[];
  topErrors: { errorCode: string; status: number; total: number; lastSeen: string }[];
  modules: string[];
}

export type BreakdownBy = 'module' | 'service' | 'method' | 'endpoint';

export interface BreakdownQuery extends MonitoringFilters {
  by: BreakdownBy;
  search?: string;
  hasFailures?: boolean;
  sort: string;
  order: 'asc' | 'desc';
}

export interface RequestLogEntry {
  id: number;
  createdAt: string;
  method: string;
  area: 'public' | 'admin';
  module: string;
  service: string;
  path: string;
  status: number;
  outcome: 'success' | 'client_error' | 'server_error';
  durationMs: number;
  userId: number | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface RequestLogQuery extends MonitoringFilters {
  search?: string;
  outcome?: string;
  status?: number;
  sort: string;
  order: 'asc' | 'desc';
}

export interface HealthPoint {
  time: string;
  bucket: number;
  checks: number;
  failedChecks: number;
  avgLatencyMs: number | null;
  maxLatencyMs: number | null;
  avgHeap: number;
  maxHeap: number;
  avgRssMb: number;
  maxEventLoopMs: number;
}

export interface HealthHistory {
  range: MonitoringRange;
  live: HealthLive;
  uptimePercent: number | null;
  checks: number;
  failedChecks: number;
  avgLatencyMs: number | null;
  history: HealthPoint[];
  bucketSeconds: number;
}
