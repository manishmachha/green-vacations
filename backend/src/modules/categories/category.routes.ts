import { Router } from 'express';
import { z } from 'zod';
import { Permission } from '../../core/constants/access';
import { CATEGORY_TYPES } from '../../core/constants/catalog';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { categoryController } from './category.controller';
import { categoryBodySchema, categoryListQuerySchema } from './category.validator';

/** Public endpoints, mounted at /api/v1/categories. */
export const categoryPublicRouter = Router();
categoryPublicRouter.get('/', validate({ query: z.object({ type: z.enum(CATEGORY_TYPES).optional() }) }), categoryController.listPublic);
categoryPublicRouter.get('/:slug', validate({ params: slugParamSchema }), categoryController.getPublic);

/** Management endpoints, mounted at /api/v1/admin/categories. */
export const categoryAdminRouter = Router();
categoryAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.CATEGORIES_MANAGE));
categoryAdminRouter.get('/', validate({ query: categoryListQuerySchema }), categoryController.adminList);
categoryAdminRouter.post('/', validate({ body: categoryBodySchema }), categoryController.create);
categoryAdminRouter.get('/:id', validate({ params: idParamSchema }), categoryController.adminGet);
categoryAdminRouter.put('/:id', validate({ params: idParamSchema, body: categoryBodySchema }), categoryController.update);
categoryAdminRouter.delete('/:id', validate({ params: idParamSchema }), categoryController.remove);
