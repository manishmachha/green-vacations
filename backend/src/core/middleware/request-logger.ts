import { NextFunction, Request, Response } from 'express';
import { classifyRoute, outcomeOf } from '../../modules/monitoring/route-classifier';
import { requestRecorder } from '../../modules/monitoring/request-recorder';
import { metrics } from '../notifications';
import { logger } from '../utils/logger';

/** Logs one line per API request: method, path, status and duration. No bodies or headers. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startedAt = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    metrics.recordRequest(res.statusCode, durationMs);
    recordForMonitoring(req, res, durationMs);
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'debug';
    logger[level](`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });
  next();
}

/** Queues one monitoring event per request; the monitoring screens' own polling is left out so it does not skew the numbers. */
function recordForMonitoring(req: Request, res: Response, durationMs: number): void {
  try {
    const label = classifyRoute(res.locals['mountPath'] as string | undefined, (req.route as { path?: unknown } | undefined)?.path as string | undefined, Boolean(req.route));
    if (label.module === 'Health' || label.module === 'Monitoring') return;
    requestRecorder.record({
      at: new Date(),
      method: req.method,
      area: label.area,
      module: label.module,
      service: label.service,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      outcome: outcomeOf(res.statusCode),
      durationMs,
      userId: req.user?.id ?? null,
      errorCode: (res.locals['errorCode'] as string | undefined) ?? null,
      errorMessage: (res.locals['errorMessage'] as string | undefined) ?? null,
    });
  } catch {
    // Monitoring must never affect the request it observes.
  }
}
