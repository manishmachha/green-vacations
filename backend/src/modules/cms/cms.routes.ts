import { Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate, authenticateOptional } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { cmsController } from './cms.controller';
import {
  bannerBodySchema,
  collectionBodySchema,
  menuItemBodySchema,
  pageBodySchema,
  pageListQuerySchema,
  sectionBodySchema,
  sectionReorderSchema,
  settingsBodySchema,
} from './cms.validator';

/** Public content endpoints, mounted at /api/v1/cms. */
export const cmsPublicRouter = Router();
cmsPublicRouter.get('/home', authenticateOptional, cmsController.home);
cmsPublicRouter.get('/menus', cmsController.menus);
cmsPublicRouter.get('/settings', cmsController.settings);
cmsPublicRouter.get('/collections', cmsController.collections);
cmsPublicRouter.get('/collections/:slug', validate({ params: slugParamSchema }), cmsController.collection);
cmsPublicRouter.get('/pages/:slug', validate({ params: slugParamSchema }), cmsController.page);

/** Content management, mounted at /api/v1/admin/cms. */
export const cmsAdminRouter = Router();
cmsAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.CMS_MANAGE));

const idParams = validate({ params: idParamSchema });

cmsAdminRouter.get('/banners', cmsController.listBanners);
cmsAdminRouter.post('/banners', validate({ body: bannerBodySchema }), cmsController.createBanner);
cmsAdminRouter.put('/banners/:id', validate({ params: idParamSchema, body: bannerBodySchema }), cmsController.updateBanner);
cmsAdminRouter.delete('/banners/:id', idParams, cmsController.removeBanner);

cmsAdminRouter.get('/sections', cmsController.listSections);
cmsAdminRouter.post('/sections', validate({ body: sectionBodySchema }), cmsController.createSection);
cmsAdminRouter.put('/sections/order', validate({ body: sectionReorderSchema }), cmsController.reorderSections);
cmsAdminRouter.put('/sections/:id', validate({ params: idParamSchema, body: sectionBodySchema }), cmsController.updateSection);
cmsAdminRouter.delete('/sections/:id', idParams, cmsController.removeSection);

cmsAdminRouter.get('/pages', validate({ query: pageListQuerySchema }), cmsController.listPages);
cmsAdminRouter.post('/pages', validate({ body: pageBodySchema }), cmsController.createPage);
cmsAdminRouter.get('/pages/:id', idParams, cmsController.getPage);
cmsAdminRouter.put('/pages/:id', validate({ params: idParamSchema, body: pageBodySchema }), cmsController.updatePage);
cmsAdminRouter.delete('/pages/:id', idParams, cmsController.removePage);

cmsAdminRouter.get('/collections', cmsController.listCollections);
cmsAdminRouter.post('/collections', validate({ body: collectionBodySchema }), cmsController.createCollection);
cmsAdminRouter.get('/collections/:id', idParams, cmsController.getCollection);
cmsAdminRouter.put('/collections/:id', validate({ params: idParamSchema, body: collectionBodySchema }), cmsController.updateCollection);
cmsAdminRouter.delete('/collections/:id', idParams, cmsController.removeCollection);

cmsAdminRouter.get('/menu-items', cmsController.listMenuItems);
cmsAdminRouter.post('/menu-items', validate({ body: menuItemBodySchema }), cmsController.createMenuItem);
cmsAdminRouter.put('/menu-items/:id', validate({ params: idParamSchema, body: menuItemBodySchema }), cmsController.updateMenuItem);
cmsAdminRouter.delete('/menu-items/:id', idParams, cmsController.removeMenuItem);

cmsAdminRouter.get('/settings', cmsController.settings);
cmsAdminRouter.put('/settings', validate({ body: settingsBodySchema }), cmsController.saveSettings);
