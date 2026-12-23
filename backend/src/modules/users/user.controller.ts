import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { userService } from './user.service';

/** Endpoints for the signed-in customer's own account, mounted at /api/v1/users/me. */
export const userController = {
  async profile(req: Request, res: Response) {
    sendSuccess(res, await userService.getProfile(req.user!.id), 'Profile retrieved successfully.');
  },
  async summary(req: Request, res: Response) {
    sendSuccess(res, await userService.accountSummary(req.user!.id), 'Account summary retrieved successfully.');
  },
  async updateProfile(req: Request, res: Response) {
    sendSuccess(res, await userService.updateProfile(req.user!.id, req.body), 'Profile updated successfully.');
  },
  async changePassword(req: Request, res: Response) {
    await userService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
    sendSuccess(res, null, 'Password changed successfully.');
  },
  async favorites(req: Request, res: Response) {
    sendSuccess(res, await userService.listFavorites(req.user!.id), 'Saved packages retrieved successfully.');
  },
  async favoriteIds(req: Request, res: Response) {
    sendSuccess(res, await userService.favoriteIds(req.user!.id), 'Saved package ids retrieved successfully.');
  },
  async addFavorite(req: Request, res: Response) {
    await userService.addFavorite(req.user!.id, Number(req.params['productId']));
    sendCreated(res, null, 'Package saved.');
  },
  async removeFavorite(req: Request, res: Response) {
    await userService.removeFavorite(req.user!.id, Number(req.params['productId']));
    sendSuccess(res, null, 'Package removed from saved list.');
  },
  async recentlyViewed(req: Request, res: Response) {
    sendSuccess(res, await userService.recentlyViewed(req.user!.id, Number(req.query['limit'])), 'Recently viewed packages retrieved successfully.');
  },
  async clearViewed(req: Request, res: Response) {
    await userService.clearViews(req.user!.id);
    sendSuccess(res, null, 'Browsing history cleared.');
  },
  async searches(req: Request, res: Response) {
    sendSuccess(res, await userService.recentSearches(req.user!.id, Number(req.query['limit'])), 'Search history retrieved successfully.');
  },
  async clearSearches(req: Request, res: Response) {
    await userService.clearSearches(req.user!.id);
    sendSuccess(res, null, 'Search history cleared.');
  },
  async activity(req: Request, res: Response) {
    sendSuccess(res, await userService.activityTimeline(req.user!.id, Number(req.query['limit'])), 'Activity retrieved successfully.');
  },
};

/** Staff and customer management endpoints for the admin portal. */
export const userAdminController = {
  async listCustomers(req: Request, res: Response) {
    sendSuccess(res, await userService.listCustomers(req.query as any), 'Customers retrieved successfully.');
  },
  async getCustomer(req: Request, res: Response) {
    sendSuccess(res, await userService.getCustomer(Number(req.params['id'])), 'Customer retrieved successfully.');
  },
  async setCustomerActive(req: Request, res: Response) {
    sendSuccess(res, await userService.setCustomerActive(Number(req.params['id']), req.body.isActive, req.user!.id), 'Customer status updated successfully.');
  },
  async listStaff(req: Request, res: Response) {
    sendSuccess(res, await userService.listStaff(req.query as any), 'Staff retrieved successfully.');
  },
  async listRoles(_req: Request, res: Response) {
    sendSuccess(res, await userService.listRoles(), 'Roles retrieved successfully.');
  },
  async createStaff(req: Request, res: Response) {
    sendCreated(res, await userService.createStaff(req.body, req.user!.id), 'Staff account created successfully.');
  },
  async updateStaff(req: Request, res: Response) {
    sendSuccess(res, await userService.updateStaff(Number(req.params['id']), req.body, req.user!), 'Staff account updated successfully.');
  },
};
