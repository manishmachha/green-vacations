import { z } from 'zod';

/** Shared rules so registration, reset and change-password all agree. */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(190)
  .pipe(z.email('Please provide a valid email address.'));

const nameSchema = (label: string) => z.string().trim().min(1, `${label} is required.`).max(80);

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required.')
  .regex(/^[+0-9()\-\s]{7,30}$/, 'Please provide a valid phone number.');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: nameSchema('First name'),
  lastName: nameSchema('Last name'),
  phone: phoneSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.').max(200),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

export { nameSchema };
