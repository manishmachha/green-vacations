import { z } from 'zod';
import { DEPARTMENTS, ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../../core/constants/catalog';
import { optionalText, paginationQuerySchema } from '../../core/utils/validators';
import { emailSchema, phoneSchema } from '../auth/auth.validator';

const todayIso = () => new Date().toISOString().slice(0, 10);

const futureDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.')
  .refine((value) => value >= todayIso(), 'The date cannot be in the past.')
  .optional()
  .or(z.literal('').transform(() => undefined));

const SERVICE_TYPES = ['event', 'mice', 'charter'];

export const createEnquirySchema = z
  .object({
    type: z.enum(ENQUIRY_TYPES),
    productId: z.number().int().positive().optional(),
    offeringId: z.number().int().positive().optional(),
    destinationId: z.number().int().positive().optional(),
    /** For contact and tailor-made requests without a listed destination. */
    department: z.enum(DEPARTMENTS).optional(),
    destinationText: optionalText(160),
    departureLocation: optionalText(160),
    name: z.string().trim().min(2, 'Please enter your name.').max(120),
    email: emailSchema,
    phone: phoneSchema,
    company: optionalText(160),
    subject: optionalText(200),
    travelDate: futureDate,
    returnDate: futureDate,
    preferredDate: futureDate,
    adults: z.number().int().min(1, 'At least one adult.').max(500).optional(),
    children: z.number().int().min(0).max(500).optional(),
    travellers: z.number().int().min(1).max(1000).optional(),
    guestCount: z.number().int().min(1, 'Enter at least 1 guest.').max(20000).optional(),
    budgetRange: optionalText(60),
    preferredLocation: optionalText(160),
    message: z.string().trim().min(10, 'Please write at least 10 characters.').max(3000),
    /** Honeypot: real visitors never see or fill this field. */
    website: z.string().max(0).optional(),
  })
  .refine((body) => body.type !== 'package' || body.productId !== undefined, { path: ['productId'], message: 'Select a package.' })
  .refine((body) => body.type !== 'mice' || !!body.company, { path: ['company'], message: 'Tell us which company this is for.' })
  .refine((body) => !SERVICE_TYPES.includes(body.type) || body.guestCount !== undefined, { path: ['guestCount'], message: 'Roughly how many people?' })
  .refine((body) => !body.returnDate || !body.travelDate || body.returnDate >= body.travelDate, { path: ['returnDate'], message: 'Return date must be after the travel date.' });

export const enquiryListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  type: z.enum(ENQUIRY_TYPES).optional(),
  status: z.enum(ENQUIRY_STATUSES).optional(),
  department: z.enum(DEPARTMENTS).optional(),
  assignedTo: z.coerce.number().int().positive().optional(),
});

export const updateEnquirySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES),
  department: z.enum(DEPARTMENTS),
  assignedTo: z.number().int().positive().nullable().default(null),
  adminNotes: optionalText(3000),
});

export type CreateEnquiryBody = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryBody = z.infer<typeof updateEnquirySchema>;
