import { Router } from 'express';
import { z } from 'zod';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { offerController } from './offer.controller';
import { offerBodySchema, offerListQuerySchema } from './offer.validator';

/** Public endpoints, mounted at /api/v1/offers. */
export const offerPublicRouter = Router();
offerPublicRouter.get('/', validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(30).default(12) }) }), offerController.listPublic);
offerPublicRouter.get('/:slug', validate({ params: slugParamSchema }), offerController.getPublic);

/** Management endpoints, mounted at /api/v1/admin/offers. */
export const offerAdminRouter = Router();
offerAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.OFFERS_MANAGE));
offerAdminRouter.get('/', validate({ query: offerListQuerySchema }), offerController.adminList);
offerAdminRouter.post('/', validate({ body: offerBodySchema }), offerController.create);
offerAdminRouter.get('/:id', validate({ params: idParamSchema }), offerController.adminGet);
offerAdminRouter.put('/:id', validate({ params: idParamSchema, body: offerBodySchema }), offerController.update);
offerAdminRouter.patch('/:id/active', validate({ params: idParamSchema, body: z.object({ isActive: z.boolean() }) }), offerController.setActive);
offerAdminRouter.delete('/:id', validate({ params: idParamSchema }), offerController.remove);
