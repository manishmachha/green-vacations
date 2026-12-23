import { Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate, authenticateOptional } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { productController } from './product.controller';
import {
  adminProductQuerySchema,
  limitQuerySchema,
  productBodySchema,
  productListQuerySchema,
  productStatusBodySchema,
} from './product.validator';

/** Public catalogue endpoints, mounted at /api/v1/products. */
export const productPublicRouter = Router();
productPublicRouter.get('/', authenticateOptional, validate({ query: productListQuerySchema }), productController.list);
productPublicRouter.get('/filters', productController.filterOptions);
productPublicRouter.get('/featured', validate({ query: limitQuerySchema }), productController.featured);
productPublicRouter.get('/trending', validate({ query: limitQuerySchema }), productController.trending);
productPublicRouter.get('/popular', validate({ query: limitQuerySchema }), productController.popular);
productPublicRouter.get('/recommended', authenticateOptional, validate({ query: limitQuerySchema }), productController.recommended);
productPublicRouter.get('/:slug/related', validate({ params: slugParamSchema, query: limitQuerySchema }), productController.related);
productPublicRouter.get('/:slug', authenticateOptional, validate({ params: slugParamSchema }), productController.getBySlug);

/** Product management, mounted at /api/v1/admin/products. */
export const productAdminRouter = Router();
productAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.PRODUCTS_MANAGE));
productAdminRouter.get('/', validate({ query: adminProductQuerySchema }), productController.adminList);
productAdminRouter.post('/', validate({ body: productBodySchema }), productController.create);
productAdminRouter.get('/:id', validate({ params: idParamSchema }), productController.adminGet);
productAdminRouter.put('/:id', validate({ params: idParamSchema, body: productBodySchema }), productController.update);
productAdminRouter.patch('/:id/status', validate({ params: idParamSchema, body: productStatusBodySchema }), productController.changeStatus);
productAdminRouter.delete('/:id', validate({ params: idParamSchema }), productController.remove);
