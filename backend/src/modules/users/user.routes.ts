import { Router } from 'express';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { idParamSchema } from '../../core/utils/validators';
import { userAdminController, userController } from './user.controller';
import {
  changePasswordSchema,
  createStaffSchema,
  historyQuerySchema,
  productIdParamSchema,
  updateProfileSchema,
  updateStaffSchema,
  userListQuerySchema,
  userStatusBodySchema, 
} from './user.validator';

/** Signed-in customer account endpoints, mounted at /api/v1/users/me. */
export const userRouter = Router();
userRouter.use(authenticate);
userRouter.get('/', userController.profile);
userRouter.get('/summary', userController.summary);
userRouter.put('/', validate({ body: updateProfileSchema }), userController.updateProfile);
userRouter.put('/password', validate({ body: changePasswordSchema }), userController.changePassword);
userRouter.get('/favorites', userController.favorites);
userRouter.get('/favorites/ids', userController.favoriteIds);
userRouter.put('/favorites/:productId', validate({ params: productIdParamSchema }), userController.addFavorite);
userRouter.delete('/favorites/:productId', validate({ params: productIdParamSchema }), userController.removeFavorite);
userRouter.get('/history/viewed', validate({ query: historyQuerySchema }), userController.recentlyViewed);
userRouter.delete('/history/viewed', userController.clearViewed);
userRouter.get('/history/searches', validate({ query: historyQuerySchema }), userController.searches);
userRouter.delete('/history/searches', userController.clearSearches);
userRouter.get('/activity', validate({ query: historyQuerySchema }), userController.activity);

/** Customer management, mounted at /api/v1/admin/customers. */
export const customerAdminRouter = Router();
customerAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.USERS_MANAGE));
customerAdminRouter.get('/', validate({ query: userListQuerySchema }), userAdminController.listCustomers);
customerAdminRouter.get('/:id', validate({ params: idParamSchema }), userAdminController.getCustomer);
customerAdminRouter.patch('/:id/status', validate({ params: idParamSchema, body: userStatusBodySchema }), userAdminController.setCustomerActive);

/** Staff and role management (Super Admin only), mounted at /api/v1/admin/staff. */
export const staffAdminRouter = Router();
staffAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE));
staffAdminRouter.get('/', validate({ query: userListQuerySchema }), userAdminController.listStaff);
staffAdminRouter.get('/roles', userAdminController.listRoles);
staffAdminRouter.post('/', validate({ body: createStaffSchema }), userAdminController.createStaff);
staffAdminRouter.put('/:id', validate({ params: idParamSchema, body: updateStaffSchema }), userAdminController.updateStaff);
