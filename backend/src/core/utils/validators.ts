import { z } from 'zod';

/** Reusable zod building blocks shared by all module validators. */

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const slugParamSchema = z.object({ slug: z.string().trim().min(1).max(220) });

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(220)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens only.');

/** Image references are either an absolute http(s) URL or a site-relative path. */
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => /^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value), 'Provide an http(s) URL or a site path.');

/** Internal links may be relative paths or absolute http(s) URLs. */
export const linkSchema = imageUrlSchema;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

/** Accepts "a,b,c" or repeated query keys and yields a validated array. */
export function csvOf<T extends z.ZodType>(item: T) {
  return z
    .preprocess((value) => {
      if (value === undefined || value === '') return undefined;
      const parts = Array.isArray(value) ? value : String(value).split(',');
      return parts.map((part) => String(part).trim()).filter(Boolean);
    }, z.array(item).max(30))
    .optional();
}

/** "true"/"1" -> true, "false"/"0" -> false, missing -> undefined. */
export const queryBoolean = z.preprocess((value) => {
  if (value === undefined || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  return value === 'true' || value === '1';
}, z.boolean().optional());

export const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((value) => value || null);
