import { Router } from 'express';
import { authenticate } from '../../core/middleware/authenticate';
import { authRateLimiter } from '../../core/middleware/rate-limiters';
import { validate } from '../../core/middleware/validate';
import { authController } from './auth.controller';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from './auth.validator';

/** Mounted at /api/v1/auth. Credential endpoints share a strict rate limit. */
export const authRouter = Router();
authRouter.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);
authRouter.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post('/admin/login', authRateLimiter, validate({ body: loginSchema }), authController.adminLogin);
authRouter.post('/forgot-password', authRateLimiter, validate({ body: forgotPasswordSchema }), authController.forgotPassword);
authRouter.post('/reset-password', authRateLimiter, validate({ body: resetPasswordSchema }), authController.resetPassword);
authRouter.get('/me', authenticate, authController.me);
