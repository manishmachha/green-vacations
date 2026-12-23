import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate, authenticateOptional } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { formRateLimiter } from '../../core/middleware/rate-limiters';
import { validate } from '../../core/middleware/validate';
import { sendSuccess } from '../../core/responses/api-response';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { reviewService } from './review.service';
import { adminReviewQuerySchema, reviewBodySchema, reviewFeaturedSchema, reviewListQuerySchema, reviewStatusSchema } from './review.validator';

/** Package reviews, mounted at /api/v1/products (paths: /:slug/reviews). */
export const reviewPublicRouter = Router();
reviewPublicRouter.get('/:slug/reviews', authenticateOptional, validate({ params: slugParamSchema, query: reviewListQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await reviewService.list(String(req.params['slug']), req.query as any, req.user?.id), 'Reviews retrieved successfully.');
});
reviewPublicRouter.put('/:slug/reviews/mine', authenticate, formRateLimiter, validate({ params: slugParamSchema, body: reviewBodySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await reviewService.saveMine(String(req.params['slug']), req.user!.id, req.user!.isAdmin, req.body), 'Thank you. Your review will appear once it has been approved.');
});
reviewPublicRouter.delete('/:slug/reviews/mine', authenticate, validate({ params: slugParamSchema }), async (req: Request, res: Response) => {
  await reviewService.removeMine(String(req.params['slug']), req.user!.id);
  sendSuccess(res, null, 'Your review was removed.');
});

/** Featured reviews for the home page, mounted at /api/v1/reviews. */
export const reviewFeaturedRouter = Router();
reviewFeaturedRouter.get('/featured', async (req: Request, res: Response) => {
  const limit = Math.min(Math.max(Number(req.query['limit']) || 6, 1), 12);
  sendSuccess(res, await reviewService.featured(limit), 'Featured reviews retrieved successfully.');
});

/** Moderation, mounted at /api/v1/admin/reviews. */
export const reviewAdminRouter = Router();
reviewAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.REVIEWS_MANAGE));
reviewAdminRouter.get('/', validate({ query: adminReviewQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await reviewService.adminList(req.query as any), 'Reviews retrieved successfully.');
});
reviewAdminRouter.patch('/:id/status', validate({ params: idParamSchema, body: reviewStatusSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await reviewService.adminSetStatus(Number(req.params['id']), req.body.status, req.user!.id), 'Review updated successfully.');
});
reviewAdminRouter.patch('/:id/featured', validate({ params: idParamSchema, body: reviewFeaturedSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await reviewService.adminSetFeatured(Number(req.params['id']), req.body.featured, req.user!.id), 'Review updated successfully.');
});
reviewAdminRouter.delete('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await reviewService.adminRemove(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Review deleted successfully.');
});
