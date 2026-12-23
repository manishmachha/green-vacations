import { z } from 'zod';
import { BOOKING_STATUSES, MAX_TRAVELLERS } from '../../core/constants/catalog';
import { optionalText, paginationQuerySchema } from '../../core/utils/validators';
import { emailSchema, phoneSchema } from '../auth/auth.validator';

const tomorrowIso = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export const createBookingSchema = z
  .object({
    productId: z.number().int().positive(),
    travelDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.')
      .refine((value) => value >= tomorrowIso(), 'Choose a travel date from tomorrow onwards.'),
    adults: z.number().int().min(1, 'At least one adult is required.').max(MAX_TRAVELLERS),
    children: z.number().int().min(0).max(MAX_TRAVELLERS).default(0),
    /** Names of the travellers, as on passports or ID. Optional at request stage. */
    travellerNames: z.array(z.string().trim().max(120)).max(MAX_TRAVELLERS).default([]),
    contactName: z.string().trim().min(2, 'Please enter the lead traveller’s name.').max(120),
    contactEmail: emailSchema,
    contactPhone: phoneSchema,
    specialRequests: optionalText(2000),
  })
  .refine((body) => body.adults + body.children <= MAX_TRAVELLERS, {
    path: ['children'],
    message: `Online requests are limited to ${MAX_TRAVELLERS} travellers. Please send an enquiry for larger groups.`,
  });

export const referenceParamSchema = z.object({ reference: z.string().trim().min(6).max(16) });

export const bookingListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
});

export const updateBookingSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  adminNotes: optionalText(3000),
});

export type CreateBookingBody = z.infer<typeof createBookingSchema>;
