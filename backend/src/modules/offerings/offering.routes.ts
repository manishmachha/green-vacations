import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { idParamSchema, slugParamSchema } from '../../core/utils/validators';
import { offeringService } from './offering.service';
import { offeringBodySchema, offeringListQuerySchema, showcaseBodySchema, showcaseQuerySchema } from './offering.validator';

/** Public endpoints for the Events and MICE modules, mounted at /api/v1/offerings. */
export const offeringPublicRouter = Router();
offeringPublicRouter.get('/', validate({ query: offeringListQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.listPublic(req.query as any), 'Services retrieved successfully.');
});
// Declared before "/:slug" so "showcase" is not read as a slug.
offeringPublicRouter.get('/showcase', validate({ query: showcaseQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.listShowcasePublic(req.query as any), 'Inspiration retrieved successfully.');
});
offeringPublicRouter.get('/:slug', validate({ params: slugParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.getPublic(String(req.params['slug'])), 'Service retrieved successfully.');
});

/** Management endpoints, mounted at /api/v1/admin/offerings. One admin portal serves every module. */
export const offeringAdminRouter = Router();
offeringAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.OFFERINGS_MANAGE));
offeringAdminRouter.get('/', validate({ query: offeringListQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.adminList(req.query as any), 'Services retrieved successfully.');
});
offeringAdminRouter.get('/showcase', validate({ query: showcaseQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.adminListShowcase(req.query as any), 'Inspiration retrieved successfully.');
});
offeringAdminRouter.post('/showcase', validate({ body: showcaseBodySchema }), async (req: Request, res: Response) => {
  sendCreated(res, await offeringService.createShowcase(req.body, req.user!.id), 'Photo added successfully.');
});
offeringAdminRouter.put('/showcase/:id', validate({ params: idParamSchema, body: showcaseBodySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.updateShowcase(Number(req.params['id']), req.body, req.user!.id), 'Photo updated successfully.');
});
offeringAdminRouter.delete('/showcase/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await offeringService.removeShowcase(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Photo deleted successfully.');
});
offeringAdminRouter.get('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.adminGet(Number(req.params['id'])), 'Service retrieved successfully.');
});
offeringAdminRouter.post('/', validate({ body: offeringBodySchema }), async (req: Request, res: Response) => {
  sendCreated(res, await offeringService.create(req.body, req.user!.id), 'Service created successfully.');
});
offeringAdminRouter.put('/:id', validate({ params: idParamSchema, body: offeringBodySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await offeringService.update(Number(req.params['id']), req.body, req.user!.id), 'Service updated successfully.');
});
offeringAdminRouter.delete('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await offeringService.remove(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Service deleted successfully.');
});
