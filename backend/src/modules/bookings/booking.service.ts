import { randomInt } from 'node:crypto';
import { env } from '../../config/env';
import {
  DatabaseConstraintException, ForbiddenException, InvalidRequestException, ProductNotFoundException, ResourceNotFoundException,
} from '../../core/exceptions';
import { BookingStatus } from '../../core/constants/catalog';
import { outbox } from '../../core/mail/outbox';
import { departmentForRegion, loadMailboxes } from '../../core/mail/routing';
import { brandedEmail } from '../../core/mail/templates';
import { emailPreferences } from '../../core/notifications/preferences';
import { buildPagedResult } from '../../core/responses/api-response';
import { siteSettings } from '../../core/site/site-settings';
import { toPageRequest } from '../../core/utils/pagination';
import { db, queryOne, withTransaction } from '../../database/connection';
import { adminActivityService } from '../admin/admin-activity.service';
import { productRepository } from '../products/product.repository';
import { BookingRow, NewBooking, bookingRepository } from './booking.repository';
import { CreateBookingBody } from './booking.validator';

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Short, readable booking code such as GV-B-7K3QX9 (no look-alike characters). */
const newReference = () => `GV-B-${Array.from({ length: 6 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join('')}`;

export const STATUS_LABEL: Record<BookingStatus, string> = {
  requested: 'Booking request received', under_review: 'Under review', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed',
};

/** A request is never confirmed by itself: staff move it forward, and only along these paths. */
const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['under_review', 'confirmed', 'cancelled'],
  under_review: ['requested', 'confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  cancelled: ['under_review'],
  completed: [],
};

const STATUS_EMAIL: Partial<Record<BookingStatus, string>> = {
  under_review: 'Our team is checking availability for your request. It is not confirmed yet.',
  confirmed: 'Your booking is confirmed. Our team will share the documents and payment details separately.',
  cancelled: 'This booking has been cancelled. Contact us if you were not expecting this.',
  completed: 'We hope you had a good journey. You can leave a review from the package page.',
};

async function contactDetails() {
  const settings = await siteSettings.all();
  return { phone: settings['contactPhone'], email: settings['contactEmail'] };
}

/** The team desk that looks after a booked package's destination. */
async function deskFor(productId: number | null) {
  const row = productId
    ? await queryOne<{ region: string }>(db, 'SELECT d.region FROM products p JOIN destinations d ON d.id = p.destination_id WHERE p.id = ?', [productId])
    : null;
  return (await loadMailboxes())[departmentForRegion(row?.region)];
}

function bookingRows(booking: NewBooking, showPrices: boolean): [string, string | number | null][] {
  const money = (value: number) => `${booking.currency} ${value.toLocaleString('en-IN')}`;
  return [
    ['Reference', booking.reference],
    ['Package', booking.productTitle],
    ['Destination', booking.destinationName],
    ['Travel date', booking.travelDate],
    ['Adults', booking.adults],
    ['Children', booking.children],
    ['Indicative total', showPrices ? money(booking.totalPrice) : null],
  ];
}

export const bookingService = {
  /**
   * Creates a booking request. The price is taken from the server (including active
   * offers) at the moment of the request, never from the browser.
   */
  async create(userId: number, body: CreateBookingBody) {
    const [product] = await productRepository.findPublishedByIds([body.productId]);
    if (!product) throw new ProductNotFoundException(body.productId);

    const travellers = body.adults + body.children;
    const [settings, contact, desk] = await Promise.all([siteSettings.all(), contactDetails(), deskFor(product.id)]);
    const showPrices = settings['showPrices'] !== 'false';

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const booking: NewBooking = {
        reference: newReference(), userId, productId: product.id, productTitle: product.title, productSlug: product.slug,
        destinationName: product.destinationName, travelDate: body.travelDate, travellers, adults: body.adults, children: body.children,
        travellerNames: body.travellerNames.filter(Boolean), pricePerPerson: product.finalPrice,
        totalPrice: Math.round(product.finalPrice * travellers * 100) / 100, currency: settings['currencyCode'] || 'INR',
        contactName: body.contactName, contactEmail: body.contactEmail, contactPhone: body.contactPhone, specialRequests: body.specialRequests,
      };
      try {
        await withTransaction(async (tx) => {
          const id = await bookingRepository.insert(booking, tx);
          await bookingRepository.addEvent(id, 'received', 'Booking request received from the website', null, tx);
          if (emailPreferences.isEnabled('bookingCreated')) {
            const mail = brandedEmail({
              heading: `Booking request from ${booking.contactName}`,
              paragraphs: ['A new booking request needs checking. It is not confirmed until you change its status.'],
              rows: [...bookingRows(booking, true), ['Email', booking.contactEmail], ['Phone', booking.contactPhone], ['Travellers', booking.travellerNames?.join(', ') || null]],
              quote: booking.specialRequests ?? undefined,
              cta: { label: 'Open in admin', url: `${env.appUrl}/admin/bookings?search=${booking.reference}` },
            }, contact);
            await outbox.enqueue({ kind: 'booking_team', to: desk, replyTo: booking.contactEmail,
              subject: `Booking request ${booking.reference}: ${booking.productTitle}`, ...mail, relatedType: 'booking', relatedId: id }, tx);
          }
          if (emailPreferences.isEnabled('customerBooking')) {
            const mail = brandedEmail({
              heading: 'Booking request received',
              paragraphs: [`Hello ${booking.contactName},`, 'We have your booking request. Our team will check availability and contact you.'],
              rows: bookingRows(booking, showPrices),
              footnote: 'This is a request, not a confirmed or paid booking. Nothing has been charged.',
              cta: { label: 'View your bookings', url: `${env.appUrl}/account/bookings` },
            }, contact);
            await outbox.enqueue({ kind: 'booking_ack', to: booking.contactEmail, replyTo: desk,
              subject: `Booking request ${booking.reference} received`, ...mail, relatedType: 'booking', relatedId: id }, tx);
          }
        });
        outbox.kick();
        return (await bookingRepository.findByReference(booking.reference))!;
      } catch (error) {
        // A reference collision is very unlikely, but retry instead of failing the customer.
        if (!(error instanceof DatabaseConstraintException)) throw error;
      }
    }
    throw new InvalidRequestException('We could not create the booking request. Please try again.');
  },

  listMine: (userId: number) => bookingRepository.listForUser(userId),

  async getMine(userId: number, reference: string) {
    const booking = await bookingRepository.findByReference(reference);
    // Same answer for "missing" and "someone else's" so references cannot be probed.
    if (!booking || booking.userId !== userId) throw new ResourceNotFoundException('Booking', reference);
    return booking;
  },

  async cancelMine(userId: number, reference: string) {
    const booking = await bookingService.getMine(userId, reference);
    if (!TRANSITIONS[booking.status].includes('cancelled')) {
      throw new ForbiddenException(`A ${booking.status.replace('_', ' ')} booking cannot be cancelled.`);
    }
    const [contact, desk] = await Promise.all([contactDetails(), deskFor(booking.productId)]);
    await withTransaction(async (tx) => {
      await bookingRepository.setStatus(booking.id, 'cancelled', undefined, tx);
      await bookingRepository.addEvent(booking.id, 'status', 'Cancelled by the customer', userId, tx);
      if (emailPreferences.isEnabled('bookingCancelled')) {
        const mail = brandedEmail({
          heading: `Booking ${booking.reference} cancelled by the customer`,
          paragraphs: [`${booking.contactName} cancelled their ${booking.status.replace('_', ' ')} booking for ${booking.productTitle}.`],
          rows: [['Email', booking.contactEmail], ['Phone', booking.contactPhone], ['Travel date', booking.travelDate]],
        }, contact);
        await outbox.enqueue({ kind: 'booking_cancelled_team', to: desk, replyTo: booking.contactEmail,
          subject: `Booking ${booking.reference} cancelled`, ...mail, relatedType: 'booking', relatedId: booking.id }, tx);
      }
    });
    outbox.kick();
    return (await bookingRepository.findById(booking.id, false))!;
  },

  async adminList(filters: { search?: string; status?: string; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await bookingRepository.list(filters, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async adminGet(id: number) {
    const booking = await bookingRepository.findById(id);
    if (!booking) throw new ResourceNotFoundException('Booking', id);
    const [events, emails] = await Promise.all([bookingRepository.listEvents(id), outbox.listFor('booking', id)]);
    return { ...booking, events, emails, nextStatuses: TRANSITIONS[booking.status] };
  },

  async adminUpdate(id: number, status: BookingStatus, adminNotes: string | null, adminId: number) {
    const booking = await bookingRepository.findById(id);
    if (!booking) throw new ResourceNotFoundException('Booking', id);
    const changed = status !== booking.status;
    if (changed && !TRANSITIONS[booking.status].includes(status)) {
      throw new InvalidRequestException(`A booking cannot move from "${STATUS_LABEL[booking.status]}" to "${STATUS_LABEL[status]}".`);
    }
    const [contact, desk] = await Promise.all([contactDetails(), deskFor(booking.productId)]);
    await withTransaction(async (tx) => {
      await bookingRepository.setStatus(id, status, adminNotes, tx);
      if (adminNotes && adminNotes !== booking.adminNotes) await bookingRepository.addEvent(id, 'note', adminNotes, adminId, tx);
      if (!changed) return;
      await bookingRepository.addEvent(id, 'status', `${STATUS_LABEL[booking.status]} → ${STATUS_LABEL[status]}`, adminId, tx);
      const message = STATUS_EMAIL[status];
      if (message && emailPreferences.isEnabled('customerBooking')) {
        const mail = brandedEmail({
          heading: `Booking ${booking.reference}: ${STATUS_LABEL[status]}`,
          paragraphs: [`Hello ${booking.contactName},`, message],
          rows: [['Package', booking.productTitle], ['Travel date', booking.travelDate], ['Travellers', booking.travellers]],
        }, contact);
        await outbox.enqueue({ kind: 'booking_status', to: booking.contactEmail, replyTo: desk,
          subject: `Booking ${booking.reference}: ${STATUS_LABEL[status]}`, ...mail, relatedType: 'booking', relatedId: id }, tx);
      }
    });
    outbox.kick();
    await adminActivityService.log(adminId, 'status', 'booking', id, `Booking ${booking.reference} set to ${status.replace('_', ' ')}`);
    return bookingService.adminGet(id);
  },
};
