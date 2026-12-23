import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate, authenticateOptional } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { formRateLimiter } from '../../core/middleware/rate-limiters';
import { validate } from '../../core/middleware/validate';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { idParamSchema } from '../../core/utils/validators';
import { enquiryService } from './enquiry.service';
import { createEnquirySchema, enquiryListQuerySchema, updateEnquirySchema } from './enquiry.validator';

/** Public enquiry and contact form, mounted at /api/v1/enquiries. */
export const enquiryPublicRouter = Router();
enquiryPublicRouter.post('/', formRateLimiter, authenticateOptional, validate({ body: createEnquirySchema }), async (req: Request, res: Response) => {
  sendCreated(res, await enquiryService.create(req.body, req.user?.id), 'Thank you. Your enquiry has been received.');
});

/** Inbox management, mounted at /api/v1/admin/enquiries. */
export const enquiryAdminRouter = Router();
enquiryAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.ENQUIRIES_MANAGE));
enquiryAdminRouter.get('/', validate({ query: enquiryListQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await enquiryService.adminList(req.query as any), 'Enquiries retrieved successfully.');
});
enquiryAdminRouter.get('/assignees', async (_req: Request, res: Response) => {
  sendSuccess(res, await enquiryService.assignees(), 'Staff retrieved successfully.');
});
enquiryAdminRouter.get('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await enquiryService.adminGet(Number(req.params['id'])), 'Enquiry retrieved successfully.');
});
enquiryAdminRouter.patch('/:id', validate({ params: idParamSchema, body: updateEnquirySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await enquiryService.adminUpdate(Number(req.params['id']), req.body, req.user!.id), 'Enquiry updated successfully.');
});
enquiryAdminRouter.delete('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await enquiryService.adminRemove(Number(req.params['id']), req.user!.id);
  sendSuccess(res, null, 'Enquiry deleted successfully.');
});
