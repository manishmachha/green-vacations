import { Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema } from '../../core/utils/validators';
import { itineraryController } from './itinerary.controller';
import { featuredQuerySchema, itineraryBodySchema, itineraryListQuerySchema } from './itinerary.validator';

/** Public endpoints, mounted at /api/v1/itineraries. Day-wise detail is part of the product page. */
export const itineraryPublicRouter = Router();
itineraryPublicRouter.get('/featured', validate({ query: featuredQuerySchema }), itineraryController.featured);

/** Management endpoints, mounted at /api/v1/admin/itineraries. */
export const itineraryAdminRouter = Router();
itineraryAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.ITINERARIES_MANAGE));
itineraryAdminRouter.get('/', validate({ query: itineraryListQuerySchema }), itineraryController.adminList);
itineraryAdminRouter.get('/product-options', itineraryController.productOptions);
itineraryAdminRouter.post('/', validate({ body: itineraryBodySchema }), itineraryController.create);
itineraryAdminRouter.get('/:id', validate({ params: idParamSchema }), itineraryController.adminGet);
itineraryAdminRouter.put('/:id', validate({ params: idParamSchema, body: itineraryBodySchema }), itineraryController.update);
itineraryAdminRouter.delete('/:id', validate({ params: idParamSchema }), itineraryController.remove);
