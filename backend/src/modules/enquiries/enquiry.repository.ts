import { Executor, db, queryOne } from '../../database/connection';
import { Department } from '../../core/constants/catalog';
import { PageRequest, likePattern } from '../../core/utils/pagination';
import { UpdateEnquiryBody } from './enquiry.validator';

export interface EnquiryRow {
  id: number;
  reference: string;
  type: 'package' | 'contact' | 'event' | 'mice' | 'charter' | 'custom';
  department: Department;
  productId: number | null;
  productTitle: string | null;
  productSlug: string | null;
  offeringId: number | null;
  offeringName: string | null;
  offeringSlug: string | null;
  destinationId: number | null;
  destinationName: string | null;
  destinationText: string | null;
  departureLocation: string | null;
  userId: number | null;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  subject: string | null;
  travelDate: string | null;
  returnDate: string | null;
  travellers: number | null;
  adults: number | null;
  children: number | null;
  preferredDate: string | null;
  guestCount: number | null;
  budgetRange: string | null;
  preferredLocation: string | null;
  message: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  assignedTo: number | null;
  assigneeName: string | null;
  adminNotes: string | null;
  emailStatus: 'sent' | 'pending' | 'failed' | 'skipped' | 'none';
  createdAt: string;
  updatedAt: string;
}

export type NewEnquiry = Pick<EnquiryRow,
  'reference' | 'type' | 'department' | 'productId' | 'offeringId' | 'destinationId' | 'destinationText' | 'departureLocation' | 'userId'
  | 'name' | 'email' | 'phone' | 'company' | 'subject' | 'travelDate' | 'returnDate' | 'travellers' | 'adults' | 'children'
  | 'preferredDate' | 'guestCount' | 'budgetRange' | 'preferredLocation' | 'message'>;

const FROM = `
    FROM enquiries e
    LEFT JOIN products p ON p.id = e.product_id
    LEFT JOIN service_offerings o ON o.id = e.offering_id
    LEFT JOIN destinations d ON d.id = e.destination_id
    LEFT JOIN users a ON a.id = e.assigned_to`;

/** Summarises delivery of every email belonging to the enquiry; served by idx_outbox_related. */
const EMAIL_STATUS = `
  (SELECT CASE WHEN COUNT(*) = 0 THEN 'none' WHEN SUM(m.status = 'failed') > 0 THEN 'failed'
               WHEN SUM(m.status IN ('pending', 'sending')) > 0 THEN 'pending' WHEN SUM(m.status = 'skipped') > 0 THEN 'skipped' ELSE 'sent' END
     FROM email_outbox m WHERE m.related_type = 'enquiry' AND m.related_id = e.id)`;

const SELECT = `
  SELECT e.id, e.reference, e.type, e.department, e.product_id, p.title AS product_title, p.slug AS product_slug,
         e.offering_id, o.name AS offering_name, o.slug AS offering_slug, e.destination_id, d.name AS destination_name,
         e.destination_text, e.departure_location, e.user_id, e.name, e.email, e.phone, e.company, e.subject, e.travel_date,
         e.return_date, e.travellers, e.adults, e.children, e.preferred_date, e.guest_count, e.budget_range,
         e.preferred_location, e.message, e.status, e.assigned_to, NULLIF(CONCAT_WS(' ', a.first_name, a.last_name), '') AS assignee_name,
         e.admin_notes, ${EMAIL_STATUS} AS email_status, e.created_at, e.updated_at
  ${FROM}`;

export interface EnquiryEvent {
  id: number;
  eventType: string;
  detail: string;
  actorName: string | null;
  createdAt: string;
}

export interface EnquiryFilters {
  search?: string;
  type?: string;
  status?: string;
  department?: string;
  assignedTo?: number;
}

export const enquiryRepository = {
  async insert(data: NewEnquiry, executor: Executor): Promise<number> {
    const result = await executor.execute(
      `INSERT INTO enquiries (reference, type, department, product_id, offering_id, destination_id, destination_text, departure_location, user_id,
         name, email, phone, company, subject, travel_date, return_date, travellers, adults, children, preferred_date, guest_count,
         budget_range, preferred_location, message)
       VALUES (?)`,
      [[data.reference, data.type, data.department, data.productId, data.offeringId, data.destinationId, data.destinationText,
        data.departureLocation, data.userId, data.name, data.email, data.phone, data.company, data.subject, data.travelDate, data.returnDate,
        data.travellers, data.adults, data.children, data.preferredDate, data.guestCount, data.budgetRange, data.preferredLocation, data.message]],
    );
    return result.insertId;
  },

  /** An identical submission in the last ten minutes, e.g. a double click or a resubmitted form. */
  async findRecentDuplicate(email: string, type: string, message: string): Promise<{ reference: string } | null> {
    return queryOne(
      db,
      `SELECT reference FROM enquiries WHERE email = ? AND type = ? AND message = ? AND created_at > CURRENT_TIMESTAMP - INTERVAL 10 MINUTE LIMIT 1`,
      [email, type, message],
    );
  },

  async list(filters: EnquiryFilters, page: PageRequest): Promise<{ rows: EnquiryRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('(e.reference LIKE ? OR e.name LIKE ? OR e.email LIKE ? OR e.phone LIKE ? OR e.company LIKE ? OR e.subject LIKE ? OR p.title LIKE ? OR o.name LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(...Array(8).fill(pattern));
    }
    if (filters.type) { conditions.push('e.type = ?'); params.push(filters.type); }
    if (filters.status) { conditions.push('e.status = ?'); params.push(filters.status); }
    if (filters.department) { conditions.push('e.department = ?'); params.push(filters.department); }
    if (filters.assignedTo) { conditions.push('e.assigned_to = ?'); params.push(filters.assignedTo); }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total ${FROM} ${where}`, params);
    const rows = await db.query<EnquiryRow>(`${SELECT} ${where} ORDER BY e.created_at DESC, e.id DESC LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  findById(id: number): Promise<EnquiryRow | null> {
    return queryOne(db, `${SELECT} WHERE e.id = ?`, [id]);
  },

  async update(id: number, body: UpdateEnquiryBody, executor: Executor): Promise<void> {
    await executor.execute('UPDATE enquiries SET status = ?, department = ?, assigned_to = ?, admin_notes = ? WHERE id = ?', [
      body.status, body.department, body.assignedTo, body.adminNotes, id,
    ]);
  },

  async addEvent(enquiryId: number, type: string, detail: string, actorId: number | null, executor: Executor = db): Promise<void> {
    await executor.execute('INSERT INTO enquiry_events (enquiry_id, actor_id, event_type, detail) VALUES (?, ?, ?, ?)', [
      enquiryId, actorId, type, detail.slice(0, 500),
    ]);
  },

  listEvents(enquiryId: number): Promise<EnquiryEvent[]> {
    return db.query(
      `SELECT ev.id, ev.event_type, ev.detail, NULLIF(CONCAT_WS(' ', u.first_name, u.last_name), '') AS actor_name, ev.created_at
         FROM enquiry_events ev LEFT JOIN users u ON u.id = ev.actor_id WHERE ev.enquiry_id = ? ORDER BY ev.id`,
      [enquiryId],
    );
  },

  /** Staff who may be assigned an enquiry. */
  listAssignees(): Promise<{ id: number; name: string }[]> {
    return db.query(
      `SELECT DISTINCT u.id, CONCAT(u.first_name, ' ', u.last_name) AS name FROM users u
         JOIN role_permissions rp ON rp.role_id = u.role_id JOIN permissions pm ON pm.id = rp.permission_id
        WHERE pm.code = 'enquiries.manage' AND u.is_active = 1 ORDER BY name`,
    );
  },

  async remove(id: number, executor: Executor): Promise<void> {
    await executor.execute(`DELETE FROM email_outbox WHERE related_type = 'enquiry' AND related_id = ?`, [id]);
    await executor.execute('DELETE FROM enquiries WHERE id = ?', [id]);
  },

  async countNew(): Promise<number> {
    const row = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM enquiries WHERE status = 'new'`);
    return row?.total ?? 0;
  },

  /** New enquiries per service line (general messages and tailor-made requests count towards holidays). */
  async countNewByModule(): Promise<{ holidays: number; events: number; mice: number; charters: number }> {
    const row = await queryOne<Record<string, number | null>>(
      db,
      `SELECT SUM(type IN ('package', 'contact', 'custom')) AS holidays, SUM(type = 'event') AS events, SUM(type = 'mice') AS mice,
              SUM(type = 'charter') AS charters FROM enquiries WHERE status = 'new'`,
    );
    return { holidays: Number(row?.holidays ?? 0), events: Number(row?.events ?? 0), mice: Number(row?.mice ?? 0), charters: Number(row?.charters ?? 0) };
  },
};
