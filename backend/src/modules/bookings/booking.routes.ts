import { Request, Response, Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { ForbiddenException } from '../../core/exceptions';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { formRateLimiter } from '../../core/middleware/rate-limiters';
import { validate } from '../../core/middleware/validate';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { idParamSchema } from '../../core/utils/validators';
import { bookingService } from './booking.service';
import { bookingListQuerySchema, createBookingSchema, referenceParamSchema, updateBookingSchema } from './booking.validator';

/** Customer bookings, mounted at /api/v1/bookings. Staff accounts cannot place bookings. */
export const bookingRouter = Router();
bookingRouter.use(authenticate, (req, _res, next) => {
  if (req.user!.isAdmin) throw new ForbiddenException('Bookings are placed from customer accounts.');
  next();
});
bookingRouter.post('/', formRateLimiter, validate({ body: createBookingSchema }), async (req: Request, res: Response) => {
  sendCreated(res, await bookingService.create(req.user!.id, req.body), 'Booking request received.');
});
bookingRouter.get('/', async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.listMine(req.user!.id), 'Bookings retrieved successfully.');
});
bookingRouter.get('/:reference', validate({ params: referenceParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.getMine(req.user!.id, String(req.params['reference'])), 'Booking retrieved successfully.');
});
bookingRouter.patch('/:reference/cancel', validate({ params: referenceParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.cancelMine(req.user!.id, String(req.params['reference'])), 'Booking cancelled.');
});

/** Booking management, mounted at /api/v1/admin/bookings. */
export const bookingAdminRouter = Router();
bookingAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.BOOKINGS_MANAGE));
bookingAdminRouter.get('/', validate({ query: bookingListQuerySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.adminList(req.query as any), 'Bookings retrieved successfully.');
});
bookingAdminRouter.get('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.adminGet(Number(req.params['id'])), 'Booking retrieved successfully.');
});
bookingAdminRouter.patch('/:id', validate({ params: idParamSchema, body: updateBookingSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await bookingService.adminUpdate(Number(req.params['id']), req.body.status, req.body.adminNotes, req.user!.id), 'Booking updated successfully.');
});
