import { z } from 'zod';
import { DISCOUNT_TYPES } from '../../core/constants/catalog';
import { imageUrlSchema, optionalText, paginationQuerySchema, queryBoolean, slugSchema } from '../../core/utils/validators';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.');

export const offerListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'scheduled', 'expired', 'inactive']).optional(),
  featured: queryBoolean,
});

export const offerBodySchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
    slug: slugSchema.optional(),
    description: optionalText(5000),
    bannerUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
    discountType: z.enum(DISCOUNT_TYPES).default('percentage'),
    discountValue: z.number().positive('Discount must be greater than zero.').max(99999999),
    startDate: dateSchema,
    endDate: dateSchema,
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    productIds: z.array(z.number().int().positive()).max(200).default([]),
  })
  .refine((offer) => offer.endDate >= offer.startDate, { path: ['endDate'], message: 'End date cannot be before the start date.' })
  .refine((offer) => offer.discountType !== 'percentage' || offer.discountValue <= 100, {
    path: ['discountValue'],
    message: 'A percentage discount cannot exceed 100.',
  });

export type OfferBody = z.infer<typeof offerBodySchema>;
