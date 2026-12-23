import { z } from 'zod';
import { BANNER_PLACEMENTS, MENU_LOCATIONS, MENU_MODULES, PRODUCT_STATUSES, SECTION_TYPES } from '../../core/constants/catalog';
import { imageUrlSchema, linkSchema, optionalText, paginationQuerySchema, slugSchema } from '../../core/utils/validators';

const nullableImage = imageUrlSchema.nullish().transform((value) => value ?? null);

export const bannerBodySchema = z.object({
  placement: z.enum(BANNER_PLACEMENTS).default('hero'),
  title: z.string().trim().min(2, 'Title is required.').max(200),
  subtitle: optionalText(400),
  imageUrl: imageUrlSchema,
  ctaLabel: optionalText(60),
  ctaUrl: linkSchema.nullish().transform((value) => value ?? null),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

export const sectionBodySchema = z.object({
  sectionType: z.enum(SECTION_TYPES),
  title: optionalText(200),
  subtitle: optionalText(400),
  config: z
    .object({
      limit: z.number().int().min(1).max(24).optional(),
      collectionId: z.number().int().positive().optional(),
      /** Hand-picked packages or destinations, in display order. Empty means "use the featured ones". */
      productIds: z.array(z.number().int().positive()).max(24).optional(),
      destinationIds: z.array(z.number().int().positive()).max(24).optional(),
      eyebrow: z.string().trim().max(80).optional(),
      body: z.string().trim().max(3000).optional(),
      imageUrl: imageUrlSchema.optional().or(z.literal('').transform(() => undefined)),
      ctaLabel: z.string().trim().max(60).optional(),
      ctaUrl: linkSchema.optional().or(z.literal('').transform(() => undefined)),
      /** Cards or steps written directly into the section. */
      items: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            text: z.string().trim().max(500).optional(),
            imageUrl: imageUrlSchema.optional().or(z.literal('').transform(() => undefined)),
            url: linkSchema.optional().or(z.literal('').transform(() => undefined)),
            videoUrl: imageUrlSchema.optional().or(z.literal('').transform(() => undefined)),
          }),
        )
        .max(12)
        .optional(),
    })
    .default({}),
  isActive: z.boolean().default(true),
});

export const sectionReorderSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(100) });

export const pageListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
});

export const pageBodySchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(200),
  slug: slugSchema.optional(),
  content: z.string().max(200000).default(''),
  eyebrow: optionalText(80),
  subtitle: optionalText(400),
  heroImageUrl: nullableImage,
  heroFocal: optionalText(20),
  seoTitle: optionalText(160),
  seoDescription: optionalText(320),
  status: z.enum(PRODUCT_STATUSES).default('draft'),
});

export const collectionBodySchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(200),
  slug: slugSchema.optional(),
  description: optionalText(500),
  imageUrl: nullableImage,
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
  // Array order is the display order.
  productIds: z.array(z.number().int().positive()).max(100).default([]),
});

export const menuItemBodySchema = z.object({
  location: z.enum(MENU_LOCATIONS),
  /** Which module's navigation a header item belongs to; ignored for footer items. */
  module: z.enum(MENU_MODULES).default('home'),
  label: z.string().trim().min(1, 'Label is required.').max(80),
  url: linkSchema,
  sortOrder: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

const settingText = (max: number) => z.string().trim().max(max).default('');

export const settingsBodySchema = z.object({
  siteName: settingText(80),
  tagline: settingText(200),
  contactEmail: settingText(190),
  contactPhone: settingText(40),
  address: settingText(300),
  footerText: settingText(400),
  instagramUrl: settingText(300),
  facebookUrl: settingText(300),
  twitterUrl: settingText(300),
  youtubeUrl: settingText(300),
  linkedinUrl: settingText(300),
  whatsapp: settingText(20),
  businessHours: settingText(200),
  currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Use a three-letter currency code.').default('INR'),
  announcementEnabled: z.enum(['true', 'false']).default('false'),
  announcementText: settingText(200),
  announcementUrl: linkSchema.or(z.literal('')).default(''),
  /** Master switch: 'false' hides every price on the public site. */
  showPrices: z.enum(['true', 'false']).default('true'),
});

export const homeQuerySchema = z.object({}).passthrough();

export type BannerBody = z.infer<typeof bannerBodySchema>;
export type SectionBody = z.infer<typeof sectionBodySchema>;
export type PageBody = z.infer<typeof pageBodySchema>;
export type CollectionBody = z.infer<typeof collectionBodySchema>;
export type MenuItemBody = z.infer<typeof menuItemBodySchema>;
export type SettingsBody = z.infer<typeof settingsBodySchema>;
