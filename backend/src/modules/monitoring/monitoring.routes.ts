import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { sendSuccess } from '../../core/responses/api-response';
import { monitoringService } from './monitoring.service';
import { breakdownQuerySchema, healthQuerySchema, overviewQuerySchema, requestsQuerySchema } from './monitoring.validator';

/** System monitoring, mounted at /api/v1/admin/monitoring. */
export const monitoringAdminRouter = Router();
monitoringAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.MONITORING_VIEW));

monitoringAdminRouter.get('/overview', validate({ query: overviewQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await monitoringService.overview(req.query as any), 'Monitoring overview retrieved successfully.');
});
monitoringAdminRouter.get('/breakdown', validate({ query: breakdownQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await monitoringService.breakdown(req.query as any), 'Monitoring breakdown retrieved successfully.');
});
monitoringAdminRouter.get('/requests', validate({ query: requestsQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await monitoringService.requests(req.query as any), 'Request log retrieved successfully.');
});
monitoringAdminRouter.get('/health', validate({ query: healthQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await monitoringService.health(req.query as any), 'Health history retrieved successfully.');
});
