import { z } from 'zod';
import { CATEGORY_TYPES } from '../../core/constants/catalog';
import { imageUrlSchema, optionalText, paginationQuerySchema, slugSchema } from '../../core/utils/validators';

export const categoryListQuerySchema = paginationQuerySchema.extend({
  type: z.enum(CATEGORY_TYPES).optional(),
  search: z.string().trim().max(100).optional(),
});

export const categoryBodySchema = z.object({
  type: z.enum(CATEGORY_TYPES).default('category'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  slug: slugSchema.optional(),
  description: optionalText(2000),
  imageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

export type CategoryBody = z.infer<typeof categoryBodySchema>;
