import { z } from 'zod';
import { Role } from '../../core/constants/access';
import { imageUrlSchema, optionalText, paginationQuerySchema, queryBoolean } from '../../core/utils/validators';
import { emailSchema, nameSchema, passwordSchema, phoneSchema } from '../auth/auth.validator';

export const updateProfileSchema = z.object({
  firstName: nameSchema('First name').optional(),
  lastName: nameSchema('Last name').optional(),
  // Optional only so that preference-only updates still work; when sent it must be a real number.
  phone: phoneSchema.optional(),
  avatarUrl: imageUrlSchema.nullish(),
  preferences: z.object({ categoryIds: z.array(z.number().int().positive()).max(20).default([]) }).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(200),
  newPassword: passwordSchema,
});

export const productIdParamSchema = z.object({ productId: z.coerce.number().int().positive() });

export const historyQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) });

export const userListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  isActive: queryBoolean,
  roleCode: z.string().trim().max(40).optional(),
});

export const userStatusBodySchema = z.object({ isActive: z.boolean() });

export const createStaffSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: nameSchema('First name'),
  lastName: nameSchema('Last name'),
  phone: phoneSchema,
  roleCode: z.enum([Role.SUPER_ADMIN, Role.ADMINISTRATOR, Role.CONTENT_MANAGER, Role.PRODUCT_MANAGER, Role.MARKETING_MANAGER]),
});

export const updateStaffSchema = z.object({
  firstName: nameSchema('First name').optional(),
  lastName: nameSchema('Last name').optional(),
  phone: phoneSchema.optional(),
  roleCode: z.enum([Role.SUPER_ADMIN, Role.ADMINISTRATOR, Role.CONTENT_MANAGER, Role.PRODUCT_MANAGER, Role.MARKETING_MANAGER]).optional(),
  isActive: z.boolean().optional(),
  password: passwordSchema.optional(),
});

export { optionalText };
