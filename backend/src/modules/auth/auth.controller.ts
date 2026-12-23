import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { RequestContext } from '../../core/notifications';
import { authService } from './auth.service';

const contextOf = (req: Request): RequestContext => ({ ip: req.ip, userAgent: req.get('user-agent') });

export const authController = {
  async register(req: Request, res: Response) {
    sendCreated(res, await authService.register(req.body, contextOf(req)), 'Account created successfully.');
  },
  async login(req: Request, res: Response) {
    sendSuccess(res, await authService.login(req.body.email, req.body.password, 'customer', contextOf(req)), 'Signed in successfully.');
  },
  async adminLogin(req: Request, res: Response) {
    sendSuccess(res, await authService.login(req.body.email, req.body.password, 'admin', contextOf(req)), 'Signed in successfully.');
  },
  async me(req: Request, res: Response) {
    sendSuccess(res, await authService.currentUser(req.user!.id), 'Current user retrieved successfully.');
  },
  async forgotPassword(req: Request, res: Response) {
    await authService.requestPasswordReset(req.body.email, contextOf(req));
    sendSuccess(res, null, 'If an account exists for that email, a reset link has been sent.');
  },
  async resetPassword(req: Request, res: Response) {
    await authService.resetPassword(req.body.token, req.body.password);
    sendSuccess(res, null, 'Your password has been reset. You can now sign in.');
  },
};
