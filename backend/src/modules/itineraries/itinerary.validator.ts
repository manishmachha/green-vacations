import { z } from 'zod';
import { imageUrlSchema, optionalText, paginationQuerySchema, queryBoolean } from '../../core/utils/validators';

export const itineraryListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  featured: queryBoolean,
});

export const featuredQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(24).default(6) });

const daySchema = z.object({
  title: z.string().trim().min(2, 'Day title is required.').max(200),
  description: optionalText(5000),
  activities: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  accommodation: optionalText(255),
  imageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
});

export const itineraryBodySchema = z.object({
  productId: z.number().int().positive('Select a product.'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
  summary: z.string().trim().max(500).default(''),
  imageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
  isFeatured: z.boolean().default(false),
  // The array order is the day order; day numbers are assigned on save.
  days: z.array(daySchema).min(1, 'Add at least one day.').max(60),
});

export type ItineraryBody = z.infer<typeof itineraryBodySchema>;
