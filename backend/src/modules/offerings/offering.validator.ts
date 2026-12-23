import { z } from 'zod';
import { OFFERING_MODULES, PRODUCT_STATUSES } from '../../core/constants/catalog';
import { imageUrlSchema, optionalText, queryBoolean, slugSchema } from '../../core/utils/validators';

export const offeringListQuerySchema = z.object({
  module: z.enum(OFFERING_MODULES).optional(),
  featured: queryBoolean,
});

export const showcaseQuerySchema = z.object({
  module: z.enum(OFFERING_MODULES).optional(),
  offering: z.string().trim().max(140).optional(),
  limit: z.coerce.number().int().min(1).max(24).optional(),
});

export const offeringBodySchema = z.object({
  module: z.enum(OFFERING_MODULES),
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  slug: slugSchema.optional(),
  tagline: optionalText(200),
  shortDescription: z.string().trim().min(10, 'Write at least a short sentence.').max(500),
  description: optionalText(20000),
  icon: optionalText(40),
  heroImageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
  highlights: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  status: z.enum(PRODUCT_STATUSES).default('published'),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  seoTitle: optionalText(160),
  seoDescription: optionalText(320),
});

export const showcaseBodySchema = z.object({
  module: z.enum(OFFERING_MODULES),
  offeringId: z.number().int().positive().nullish().transform((value) => value ?? null),
  title: z.string().trim().min(2, 'Give the photo a short title.').max(160),
  caption: optionalText(300),
  imageUrl: imageUrlSchema,
  location: optionalText(120),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export type OfferingBody = z.infer<typeof offeringBodySchema>;
export type ShowcaseBody = z.infer<typeof showcaseBodySchema>;
