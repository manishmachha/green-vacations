import { z } from 'zod';
import { paginationQuerySchema, queryBoolean } from '../../core/utils/validators';

export const RANGES = ['1h', '6h', '24h', '7d', '30d'] as const;

const baseFilters = {
  range: z.enum(RANGES).default('24h'),
  module: z.string().trim().max(40).optional(),
  area: z.enum(['public', 'admin']).optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
};

export const overviewQuerySchema = z.object(baseFilters);

export const healthQuerySchema = z.object({ range: baseFilters.range });

export const breakdownQuerySchema = paginationQuerySchema.extend({
  ...baseFilters,
  by: z.enum(['module', 'service', 'method', 'endpoint']).default('module'),
  search: z.string().trim().max(100).optional(),
  hasFailures: queryBoolean,
  sort: z.enum(['name', 'total', 'success', 'clientErrors', 'serverErrors', 'successRate', 'failureRate', 'avgMs', 'maxMs', 'lastSeen']).default('total'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const requestsQuerySchema = paginationQuerySchema.extend({
  ...baseFilters,
  search: z.string().trim().max(100).optional(),
  outcome: z.enum(['success', 'client_error', 'server_error']).optional(),
  status: z.coerce.number().int().min(100).max(599).optional(),
  sort: z.enum(['time', 'status', 'duration', 'method', 'module', 'service']).default('time'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
