import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { imageUpload } from '../../core/middleware/upload';
import { validate } from '../../core/middleware/validate';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { idParamSchema, optionalText, paginationQuerySchema } from '../../core/utils/validators';
import { mediaService } from './media.service';

/** Serves stored files, mounted at /api/v1/media. Files are immutable per id, so they cache for a year. */
export const mediaPublicRouter = Router();
mediaPublicRouter.get('/:id/file', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  const file = await mediaService.getFile(Number(req.params['id']));
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Content-Security-Policy', "default-src 'none'");
  res.send(file.data);
});

/** Media library management, mounted at /api/v1/admin/media. */
export const mediaAdminRouter = Router();
mediaAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.MEDIA_MANAGE));
mediaAdminRouter.get(
  '/',
  validate({ query: paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() }) }),
  async (req: Request, res: Response) => sendSuccess(res, await mediaService.list(req.query as any), 'Media retrieved successfully.'),
);
mediaAdminRouter.post('/', imageUpload.array('files', 10), async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  sendCreated(res, await mediaService.upload(files, req.user!.id), 'Files uploaded successfully.');
});
mediaAdminRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: z.object({ altText: optionalText(200) }) }),
  async (req: Request, res: Response) =>
    sendSuccess(res, await mediaService.updateAltText(Number(req.params['id']), req.body.altText), 'Media updated successfully.'),
);
mediaAdminRouter.delete('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await mediaService.remove(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'File deleted successfully.');
});
