import { z } from 'zod';
import {
  ADVENTURE_LEVELS,
  HOLIDAY_TYPES,
  PRODUCT_SORTS,
  PRODUCT_STATUSES,
  REGIONS,
  TOUR_TYPES,
} from '../../core/constants/catalog';
import {
  csvOf,
  imageUrlSchema,
  optionalText,
  paginationQuerySchema,
  queryBoolean,
  slugSchema,
} from '../../core/utils/validators';

const slugList = csvOf(z.string().trim().min(1).max(150));

export const productListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  destination: slugList,
  country: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  region: csvOf(z.enum(REGIONS)),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minDays: z.coerce.number().int().min(1).optional(),
  maxDays: z.coerce.number().int().min(1).optional(),
  category: slugList,
  theme: slugList,
  style: slugList,
  holidayType: csvOf(z.enum(HOLIDAY_TYPES)),
  adventureLevel: csvOf(z.enum(ADVENTURE_LEVELS)),
  tourType: csvOf(z.enum(TOUR_TYPES)),
  hasOffer: queryBoolean,
  featured: queryBoolean,
  trending: queryBoolean,
  sort: z.enum(PRODUCT_SORTS).default('recommended'),
});

export const limitQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(24).default(8) });

export const adminProductQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  destinationId: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  /** Fetch specific products (used by pickers to label already-selected ids). */
  ids: csvOf(z.coerce.number().int().positive()),
  sort: z.enum(['updated', 'created', 'title', 'price_asc', 'price_desc', 'status']).default('updated'),
});

const textList = z.array(z.string().trim().min(1).max(300)).max(40).default([]);

export const productBodySchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
    slug: slugSchema.optional(),
    destinationId: z.number().int().positive('Select a destination.'),
    shortDescription: z.string().trim().max(400).default(''),
    description: z.string().max(60000).default(''),
    durationDays: z.number().int().min(1).max(180),
    durationNights: z.number().int().min(0).max(180).default(0),
    price: z.number().positive('Price must be greater than zero.').max(99999999),
    discountPrice: z.number().positive().max(99999999).nullish().transform((value) => value ?? null),
    holidayType: z.enum(HOLIDAY_TYPES).default('domestic'),
    adventureLevel: z.enum(ADVENTURE_LEVELS).default('easy'),
    tourType: z.enum(TOUR_TYPES).default('group'),
    highlights: textList,
    inclusions: textList,
    exclusions: textList,
    accommodation: optionalText(5000),
    travelInfo: optionalText(5000),
    heroImageUrl: imageUrlSchema.nullish().transform((value) => value ?? null),
    status: z.enum(PRODUCT_STATUSES).default('draft'),
    isFeatured: z.boolean().default(false),
    isTrending: z.boolean().default(false),
    trendingRank: z.number().int().min(1).max(9999).nullish().transform((value) => value ?? null),
    isRecommended: z.boolean().default(false),
  imageFocal: optionalText(20),
  seoTitle: optionalText(160),
  seoDescription: optionalText(320),
    categoryIds: z.array(z.number().int().positive()).max(30).default([]),
    images: z
      .array(z.object({ url: imageUrlSchema, altText: optionalText(200) }))
      .max(24)
      .default([]),
  })
  .refine((body) => body.discountPrice === null || body.discountPrice < body.price, {
    path: ['discountPrice'],
    message: 'Discounted price must be lower than the regular price.',
  });

export const productStatusBodySchema = z.object({ status: z.enum(PRODUCT_STATUSES) });

export type ProductBody = z.infer<typeof productBodySchema>;
