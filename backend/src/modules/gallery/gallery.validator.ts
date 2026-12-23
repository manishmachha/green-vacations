import { z } from 'zod';
import { GALLERY_ORIENTATIONS } from '../../core/constants/catalog';
import { imageUrlSchema, optionalText, paginationQuerySchema, slugSchema } from '../../core/utils/validators';

export const galleryQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().max(100).optional(),
  destination: z.string().trim().max(150).optional(),
});

export const galleryAdminQuerySchema = paginationQuerySchema.extend({
  categoryId: z.coerce.number().int().positive().optional(),
  destinationId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
});

const optionalId = z.number().int().positive().nullish().transform((value) => value ?? null);

export const galleryItemSchema = z.object({
  categoryId: optionalId,
  destinationId: optionalId,
  title: z.string().trim().min(2, 'Give the photo a short title.').max(160),
  caption: optionalText(300),
  altText: z.string().trim().min(3, 'Describe the photo for people who cannot see it.').max(200),
  imageUrl: imageUrlSchema,
  orientation: z.enum(GALLERY_ORIENTATIONS).default('landscape'),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

export const galleryCategorySchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(80),
  slug: slugSchema.optional(),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

export type GalleryItemBody = z.infer<typeof galleryItemSchema>;
export type GalleryCategoryBody = z.infer<typeof galleryCategorySchema>;
