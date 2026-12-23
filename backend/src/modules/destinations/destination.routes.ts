import { Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { destinationController } from './destination.controller';
import { destinationBodySchema, destinationListQuerySchema } from './destination.validator';

/** Public endpoints, mounted at /api/v1/destinations. */
export const destinationPublicRouter = Router();
destinationPublicRouter.get('/', validate({ query: destinationListQuerySchema }), destinationController.listPublic);
destinationPublicRouter.get('/countries', destinationController.countries);
destinationPublicRouter.get('/index', destinationController.index);
destinationPublicRouter.get('/:slug', validate({ params: slugParamSchema }), destinationController.getPublic);

/** Management endpoints, mounted at /api/v1/admin/destinations. */
export const destinationAdminRouter = Router();
destinationAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.DESTINATIONS_MANAGE, Permission.PRODUCTS_MANAGE));
destinationAdminRouter.get('/', validate({ query: destinationListQuerySchema }), destinationController.adminList);
destinationAdminRouter.get('/options', destinationController.adminOptions);
destinationAdminRouter.get('/:id', validate({ params: idParamSchema }), destinationController.adminGet);
// Writes need the destination permission specifically.
destinationAdminRouter.post('/', requirePermission(Permission.DESTINATIONS_MANAGE), validate({ body: destinationBodySchema }), destinationController.create);
destinationAdminRouter.put('/:id', requirePermission(Permission.DESTINATIONS_MANAGE), validate({ params: idParamSchema, body: destinationBodySchema }), destinationController.update);
destinationAdminRouter.delete('/:id', requirePermission(Permission.DESTINATIONS_MANAGE), validate({ params: idParamSchema }), destinationController.remove);
