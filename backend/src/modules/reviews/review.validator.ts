import { z } from 'zod';
import { REVIEW_STATUSES } from '../../core/constants/catalog';
import { optionalText, paginationQuerySchema } from '../../core/utils/validators';

export const reviewBodySchema = z.object({
  rating: z.number().int().min(1, 'Choose a rating from 1 to 5.').max(5),
  title: optionalText(120),
  comment: z.string().trim().min(10, 'Please write at least 10 characters.').max(3000),
});

export const reviewListQuerySchema = paginationQuerySchema;

export const adminReviewQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(REVIEW_STATUSES).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const reviewStatusSchema = z.object({ status: z.enum(REVIEW_STATUSES) });
export const reviewFeaturedSchema = z.object({ featured: z.boolean() });

export type ReviewBody = z.infer<typeof reviewBodySchema>;
