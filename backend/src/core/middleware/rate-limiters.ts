import { rateLimit } from 'express-rate-limit';
import { RateLimitExceededException } from '../exceptions';

const handler = () => {
  throw new RateLimitExceededException();
};

/** Brute-force protection for login, registration and password reset. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});

/** Generous general limit that still stops runaway clients. */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});

/** Public forms (enquiry, contact, booking) are limited per IP to discourage spam. */
export const formRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});
