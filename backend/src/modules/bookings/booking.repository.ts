import { Executor, db, queryOne } from '../../database/connection';
import { BookingStatus } from '../../core/constants/catalog';
import { PageRequest, likePattern } from '../../core/utils/pagination';

export interface BookingRow {
  id: number;
  reference: string;
  userId: number;
  productId: number | null;
  productTitle: string;
  productSlug: string;
  destinationName: string;
  heroImageUrl: string | null;
  travelDate: string;
  travellers: number;
  adults: number | null;
  children: number | null;
  travellerNames: string[] | null;
  pricePerPerson: number;
  totalPrice: number;
  currency: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  status: BookingStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NewBooking = Omit<BookingRow, 'id' | 'heroImageUrl' | 'adminNotes' | 'createdAt' | 'updatedAt' | 'status'>;

/** Internal notes are selected only for staff views. */
const columns = (withNotes: boolean) => `
  SELECT b.id, b.reference, b.user_id, b.product_id, b.product_title, b.product_slug, b.destination_name,
         p.hero_image_url, b.travel_date, b.travellers, b.adults, b.children, b.traveller_names, b.price_per_person, b.total_price,
         b.currency, b.contact_name, b.contact_email, b.contact_phone, b.special_requests, b.status,
         ${withNotes ? 'b.admin_notes,' : ''} b.created_at, b.updated_at
    FROM bookings b LEFT JOIN products p ON p.id = b.product_id`;

export const bookingRepository = {
  async insert(data: NewBooking, executor: Executor): Promise<number> {
    const result = await executor.execute(
      `INSERT INTO bookings (reference, user_id, product_id, product_title, product_slug, destination_name, travel_date, travellers,
         adults, children, traveller_names, price_per_person, total_price, currency, contact_name, contact_email, contact_phone, special_requests)
       VALUES (?)`,
      [[data.reference, data.userId, data.productId, data.productTitle, data.productSlug, data.destinationName, data.travelDate, data.travellers,
        data.adults, data.children, JSON.stringify(data.travellerNames ?? []), data.pricePerPerson, data.totalPrice, data.currency,
        data.contactName, data.contactEmail, data.contactPhone, data.specialRequests]],
    );
    return result.insertId;
  },

  findByReference(reference: string): Promise<BookingRow | null> {
    return queryOne(db, `${columns(false)} WHERE b.reference = ?`, [reference]);
  },

  findById(id: number, withNotes = true): Promise<BookingRow | null> {
    return queryOne(db, `${columns(withNotes)} WHERE b.id = ?`, [id]);
  },

  listForUser(userId: number): Promise<BookingRow[]> {
    return db.query<BookingRow>(`${columns(false)} WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC LIMIT 100`, [userId]);
  },

  async list(filters: { search?: string; status?: string }, page: PageRequest): Promise<{ rows: BookingRow[]; total: number }> {
    const conditions = ['1 = 1'];
    const params: unknown[] = [];
    if (filters.search) {
      conditions.push('(b.reference LIKE ? OR b.contact_name LIKE ? OR b.contact_email LIKE ? OR b.product_title LIKE ?)');
      const pattern = likePattern(filters.search);
      params.push(pattern, pattern, pattern, pattern);
    }
    if (filters.status) { conditions.push('b.status = ?'); params.push(filters.status); }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM bookings b ${where}`, params);
    const rows = await db.query<BookingRow>(`${columns(true)} ${where} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`, [...params, page.pageSize, page.offset]);
    return { rows, total: count?.total ?? 0 };
  },

  async setStatus(id: number, status: BookingStatus, adminNotes: string | null | undefined, executor: Executor = db): Promise<void> {
    if (adminNotes === undefined) {
      await executor.execute('UPDATE bookings SET status = ? WHERE id = ?', [status, id]);
    } else {
      await executor.execute('UPDATE bookings SET status = ?, admin_notes = ? WHERE id = ?', [status, adminNotes, id]);
    }
  },

  async addEvent(bookingId: number, type: 'received' | 'status' | 'note', detail: string, actorId: number | null, executor: Executor = db): Promise<void> {
    await executor.execute('INSERT INTO booking_events (booking_id, actor_id, event_type, detail) VALUES (?, ?, ?, ?)', [bookingId, actorId, type, detail.slice(0, 500)]);
  },

  listEvents(bookingId: number) {
    return db.query<{ id: number; eventType: string; detail: string; actorName: string | null; createdAt: string }>(
      `SELECT ev.id, ev.event_type, ev.detail, NULLIF(CONCAT_WS(' ', u.first_name, u.last_name), '') AS actor_name, ev.created_at
         FROM booking_events ev LEFT JOIN users u ON u.id = ev.actor_id WHERE ev.booking_id = ? ORDER BY ev.id`,
      [bookingId],
    );
  },

  /** Requests still waiting for a decision. */
  async countPending(): Promise<number> {
    const row = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM bookings WHERE status IN ('requested', 'under_review')`);
    return row?.total ?? 0;
  },
};
