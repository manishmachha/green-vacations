import { z } from 'zod';
import { REGIONS } from '../../core/constants/catalog';
import { csvOf, imageUrlSchema, optionalText, paginationQuerySchema, queryBoolean, slugSchema } from '../../core/utils/validators';

export const destinationListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  region: csvOf(z.enum(REGIONS)),
  featured: queryBoolean,
  trending: queryBoolean,
});

export const destinationBodySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  slug: slugSchema.optional(),
  country: z.string().trim().min(2, 'Country is required.').max(100),
  city: optionalText(100),
  shortDescription: z.string().trim().max(300).default(''),
  description: optionalText(20000),
  imageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  trendingRank: z.number().int().min(1).max(9999).nullish().transform((value) => value ?? null),
  isActive: z.boolean().default(true),
  region: z.enum(REGIONS, 'Choose a region.'),
  imageFocal: optionalText(20),
  bestTime: optionalText(120),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  focusRank: z.number().int().min(1).max(9999).nullish().transform((value) => value ?? null),
  seoTitle: optionalText(160),
  seoDescription: optionalText(320),
});

export type DestinationBody = z.infer<typeof destinationBodySchema>;
