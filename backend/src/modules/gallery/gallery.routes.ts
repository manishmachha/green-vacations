import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { idParamSchema } from '../../core/utils/validators';
import { galleryService } from './gallery.service';
import { galleryAdminQuerySchema, galleryCategorySchema, galleryItemSchema, galleryQuerySchema } from './gallery.validator';

/** Public photo gallery, mounted at /api/v1/gallery. */
export const galleryRouter = Router();
galleryRouter.get('/', validate({ query: galleryQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await galleryService.listPublic(req.query as any), 'Gallery retrieved successfully.');
});
galleryRouter.get('/filters', async (_req: Request, res: Response) => {
  sendSuccess(res, await galleryService.filters(), 'Gallery filters retrieved successfully.');
});

/** Gallery management, mounted at /api/v1/admin/gallery. */
export const galleryAdminRouter = Router();
galleryAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.MEDIA_MANAGE));
galleryAdminRouter.get('/', validate({ query: galleryAdminQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await galleryService.adminList(req.query as any), 'Gallery retrieved successfully.');
});
galleryAdminRouter.get('/categories', async (_req: Request, res: Response) => {
  sendSuccess(res, await galleryService.listCategories(), 'Categories retrieved successfully.');
});
galleryAdminRouter.post('/categories', validate({ body: galleryCategorySchema }), async (req: Request, res: Response) => {
  sendCreated(res, await galleryService.createCategory(req.body, req.user!.id), 'Category added successfully.');
});
galleryAdminRouter.put('/categories/:id', validate({ params: idParamSchema, body: galleryCategorySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await galleryService.updateCategory(Number(req.params['id']), req.body, req.user!.id), 'Category updated successfully.');
});
galleryAdminRouter.delete('/categories/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await galleryService.removeCategory(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Category deleted successfully.');
});
galleryAdminRouter.post('/', validate({ body: galleryItemSchema }), async (req: Request, res: Response) => {
  sendCreated(res, await galleryService.createItem(req.body, req.user!.id), 'Photo added successfully.');
});
galleryAdminRouter.put('/:id', validate({ params: idParamSchema, body: galleryItemSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await galleryService.updateItem(Number(req.params['id']), req.body, req.user!.id), 'Photo updated successfully.');
});
galleryAdminRouter.delete('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await galleryService.removeItem(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Photo deleted successfully.');
});
