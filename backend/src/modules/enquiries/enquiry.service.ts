import { randomInt } from 'node:crypto';
import { env } from '../../config/env';
import { DatabaseConstraintException, InvalidRequestException, ProductNotFoundException, ResourceNotFoundException } from '../../core/exceptions';
import { Department } from '../../core/constants/catalog';
import { outbox } from '../../core/mail/outbox';
import { departmentForRegion, loadMailboxes } from '../../core/mail/routing';
import { brandedEmail } from '../../core/mail/templates';
import { emailPreferences } from '../../core/notifications/preferences';
import { buildPagedResult } from '../../core/responses/api-response';
import { siteSettings } from '../../core/site/site-settings';
import { toPageRequest } from '../../core/utils/pagination';
import { queryOne, db, withTransaction } from '../../database/connection';
import { adminActivityService } from '../admin/admin-activity.service';
import { offeringRepository } from '../offerings/offering.repository';
import { EnquiryFilters, NewEnquiry, enquiryRepository } from './enquiry.repository';
import { CreateEnquiryBody, UpdateEnquiryBody } from './enquiry.validator';

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newReference = () => `GV-E-${Array.from({ length: 6 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join('')}`;

const TYPE_LABEL: Record<string, string> = {
  package: 'Package enquiry', contact: 'Contact message', event: 'Event enquiry', mice: 'MICE enquiry',
  charter: 'Charter request', custom: 'Tailor-made trip request',
};
const OFFERING_MODULE: Record<string, string> = { event: 'events', mice: 'mice', charter: 'charters' };

interface Context {
  department: Department;
  productId: number | null;
  offeringId: number | null;
  destinationId: number | null;
  /** What the visitor is asking about, for the email and subject. */
  about: string | null;
}

/** Checks referenced records and decides which team the enquiry belongs to. */
async function resolveContext(body: CreateEnquiryBody): Promise<Context> {
  const context: Context = { department: 'general', productId: null, offeringId: null, destinationId: null, about: null };

  if (body.type === 'package') {
    const product = await queryOne<{ id: number; title: string; destinationId: number; region: string }>(
      db,
      `SELECT p.id, p.title, p.destination_id, d.region FROM products p JOIN destinations d ON d.id = p.destination_id
        WHERE p.id = ? AND p.status = 'published' AND d.is_active = 1`,
      [body.productId],
    );
    if (!product) throw new ProductNotFoundException(body.productId);
    return { ...context, department: departmentForRegion(product.region), productId: product.id, destinationId: product.destinationId, about: product.title };
  }

  const serviceModule = OFFERING_MODULE[body.type];
  if (serviceModule) {
    if (body.offeringId !== undefined) {
      const offering = await offeringRepository.findById(body.offeringId);
      if (!offering || offering.status !== 'published' || offering.module !== serviceModule) {
        throw new ResourceNotFoundException('Service', body.offeringId);
      }
      context.offeringId = offering.id;
      context.about = offering.name;
    }
    // Events, MICE and charters are handled by the general desk.
    return context;
  }

  if (body.destinationId !== undefined) {
    const destination = await queryOne<{ id: number; name: string; region: string }>(db, 'SELECT id, name, region FROM destinations WHERE id = ? AND is_active = 1', [body.destinationId]);
    if (!destination) throw new ResourceNotFoundException('Destination', body.destinationId);
    return { ...context, department: departmentForRegion(destination.region), destinationId: destination.id, about: destination.name };
  }
  return { ...context, department: body.department ?? 'general', about: body.destinationText };
}

function detailRows(data: NewEnquiry, about: string | null): [string, string | number | null][] {
  return [
    ['Reference', data.reference],
    ['Type', TYPE_LABEL[data.type]],
    ['About', about],
    ['Name', data.name],
    ['Email', data.email],
    ['Phone', data.phone],
    ['Company', data.company],
    ['Departing from', data.departureLocation],
    ['Destination', data.destinationText],
    ['Travel date', data.travelDate],
    ['Return date', data.returnDate],
    ['Event date', data.preferredDate],
    ['Adults', data.adults],
    ['Children', data.children],
    ['Travellers', data.adults ? null : data.travellers],
    ['Guests or passengers', data.guestCount],
    ['Preferred location', data.preferredLocation],
    ['Budget', data.budgetRange],
  ];
}

export const enquiryService = {
  /**
   * Saves the enquiry, its history and its emails in one transaction, then delivers in the
   * background. A mail problem can therefore never lose an enquiry.
   */
  async create(body: CreateEnquiryBody, userId?: number) {
    const duplicate = await enquiryRepository.findRecentDuplicate(body.email, body.type, body.message);
    if (duplicate) return { reference: duplicate.reference };

    const context = await resolveContext(body);
    const [mailboxes, settings] = await Promise.all([loadMailboxes(), siteSettings.all()]);
    const contact = { phone: settings['contactPhone'], email: settings['contactEmail'] };
    const travellers = body.adults ? body.adults + (body.children ?? 0) : (body.travellers ?? null);

    const data: Omit<NewEnquiry, 'reference'> = {
      type: body.type,
      department: context.department,
      productId: context.productId,
      offeringId: context.offeringId,
      destinationId: context.destinationId,
      destinationText: body.destinationText,
      departureLocation: body.departureLocation,
      userId: userId ?? null,
      name: body.name,
      email: body.email,
      phone: body.phone,
      company: body.company,
      subject: body.subject ?? context.about,
      travelDate: body.travelDate ?? null,
      returnDate: body.returnDate ?? null,
      travellers,
      adults: body.adults ?? null,
      children: body.children ?? null,
      preferredDate: body.preferredDate ?? null,
      guestCount: body.guestCount ?? null,
      budgetRange: body.budgetRange,
      preferredLocation: body.preferredLocation,
      message: body.message,
    };

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const record: NewEnquiry = { ...data, reference: newReference() };
      try {
        await withTransaction(async (tx) => {
          const id = await enquiryRepository.insert(record, tx);
          await enquiryRepository.addEvent(id, 'received', `Received from the website and assigned to the ${context.department} desk`, null, tx);
          if (emailPreferences.isEnabled('enquiry')) {
            const mail = brandedEmail({
              heading: `${TYPE_LABEL[record.type]} from ${record.name}`,
              paragraphs: ['A new enquiry has arrived from the website. Reply to this email to answer the visitor.'],
              rows: detailRows(record, context.about),
              quote: record.message,
              cta: { label: 'Open in admin', url: `${env.appUrl}/admin/enquiries?search=${record.reference}` },
            }, contact);
            await outbox.enqueue({ kind: 'enquiry_team', to: mailboxes[context.department], replyTo: record.email,
              subject: `${TYPE_LABEL[record.type]} ${record.reference}: ${record.name}`, ...mail, relatedType: 'enquiry', relatedId: id }, tx);
          }
          if (emailPreferences.isEnabled('customerEnquiry')) {
            const mail = brandedEmail({
              heading: 'We have your enquiry',
              paragraphs: [`Hello ${record.name},`, 'Thank you for contacting Green Vacations. Our team will be in touch. Please keep your reference number handy.'],
              rows: [['Reference', record.reference], ['About', context.about ?? TYPE_LABEL[record.type]]],
              footnote: 'An enquiry is not a booking. Nothing has been reserved or charged.',
            }, contact);
            await outbox.enqueue({ kind: 'enquiry_ack', to: record.email, replyTo: mailboxes[context.department],
              subject: `Your Green Vacations enquiry ${record.reference}`, ...mail, relatedType: 'enquiry', relatedId: id }, tx);
          }
        });
        outbox.kick();
        return { reference: record.reference };
      } catch (error) {
        // Retry only for the (very unlikely) reference collision.
        if (!(error instanceof DatabaseConstraintException)) throw error;
      }
    }
    throw new InvalidRequestException('We could not save your enquiry. Please try again.');
  },

  async adminList(filters: EnquiryFilters & { page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await enquiryRepository.list(filters, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async adminGet(id: number) {
    const enquiry = await enquiryRepository.findById(id);
    if (!enquiry) throw new ResourceNotFoundException('Enquiry', id);
    const [events, emails] = await Promise.all([enquiryRepository.listEvents(id), outbox.listFor('enquiry', id)]);
    return { ...enquiry, events, emails };
  },

  assignees: () => enquiryRepository.listAssignees(),

  async adminUpdate(id: number, body: UpdateEnquiryBody, adminId: number) {
    const existing = await enquiryRepository.findById(id);
    if (!existing) throw new ResourceNotFoundException('Enquiry', id);
    const assignee = body.assignedTo ? (await enquiryRepository.listAssignees()).find((person) => person.id === body.assignedTo) : null;
    if (body.assignedTo && !assignee) throw new ResourceNotFoundException('Staff member', body.assignedTo);

    await withTransaction(async (tx) => {
      await enquiryRepository.update(id, body, tx);
      const label = (value: string) => value.replace('_', ' ');
      if (body.status !== existing.status) await enquiryRepository.addEvent(id, 'status', `Status changed from ${label(existing.status)} to ${label(body.status)}`, adminId, tx);
      if (body.department !== existing.department) await enquiryRepository.addEvent(id, 'department', `Moved from the ${existing.department} desk to the ${body.department} desk`, adminId, tx);
      if (body.assignedTo !== existing.assignedTo) await enquiryRepository.addEvent(id, 'assignment', assignee ? `Assigned to ${assignee.name}` : 'Assignment removed', adminId, tx);
      if (body.adminNotes !== existing.adminNotes && body.adminNotes) await enquiryRepository.addEvent(id, 'note', body.adminNotes, adminId, tx);
    });
    await adminActivityService.log(adminId, 'status', 'enquiry', id, `Updated enquiry ${existing.reference}`);
    return enquiryService.adminGet(id);
  },

  async adminRemove(id: number, adminId: number) {
    const existing = await enquiryRepository.findById(id);
    if (!existing) throw new ResourceNotFoundException('Enquiry', id);
    await withTransaction((tx) => enquiryRepository.remove(id, tx));
    await adminActivityService.log(adminId, 'delete', 'enquiry', id, `Deleted enquiry ${existing.reference}`);
  },
};
