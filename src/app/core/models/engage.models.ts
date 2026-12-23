import { Paged } from './api.models';

export type EnquiryType = 'package' | 'contact' | 'event' | 'mice' | 'charter' | 'custom';
export type Department = 'general' | 'domestic' | 'europe' | 'international';
export type EnquiryStatus = 'new' | 'in_progress' | 'resolved' | 'closed';
export type EmailStatus = 'sent' | 'pending' | 'failed' | 'skipped' | 'none';

export interface EnquiryPayload {
  type: EnquiryType;
  productId?: number;
  offeringId?: number;
  destinationId?: number;
  department?: Department;
  destinationText?: string;
  departureLocation?: string;
  company?: string;
  preferredDate?: string;
  guestCount?: number;
  budgetRange?: string;
  preferredLocation?: string;
  name: string;
  email: string;
  phone: string;
  subject?: string | null;
  travelDate?: string;
  returnDate?: string;
  adults?: number;
  children?: number;
  message: string;
  /** Honeypot; always empty for real visitors. */
  website?: string;
}

export interface BookingPayload {
  productId: number;
  travelDate: string;
  adults: number;
  children: number;
  travellerNames: string[];
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
}

export type BookingStatus = 'requested' | 'under_review' | 'confirmed' | 'cancelled' | 'completed';

export interface Booking {
  id: number;
  reference: string;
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
  /** Price fields are absent for customers when prices are hidden. */
  pricePerPerson?: number;
  totalPrice?: number;
  currency: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  status: BookingStatus;
  adminNotes?: string | null;
  createdAt: string;
}

export interface HistoryEvent {
  id: number;
  eventType: string;
  detail: string;
  actorName: string | null;
  createdAt: string;
}

export interface OutboxEmail {
  id: number;
  kind: string;
  toAddress: string;
  subject: string;
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface AdminBookingDetail extends Booking {
  events: HistoryEvent[];
  emails: OutboxEmail[];
  nextStatuses: BookingStatus[];
}

export interface Review {
  id: number;
  rating: number;
  title: string | null;
  comment: string;
  authorName: string;
  createdAt: string;
  status?: ReviewStatus;
}

export interface ReviewList {
  summary: { average: number; count: number; distribution: Record<number, number> };
  mine: (Review & { status: ReviewStatus }) | null;
  items: Review[];
  pagination: Paged<Review>['pagination'];
}

export interface GalleryPhoto {
  /** Photographer and licence, shown with the picture. */
  credit?: string | null;
  sourceUrl?: string | null;
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  destinationId: number | null;
  destinationName: string | null;
  destinationSlug: string | null;
  title: string;
  caption: string | null;
  altText: string;
  imageUrl: string;
  orientation: 'landscape' | 'portrait' | 'square';
  sortOrder: number;
  isActive: boolean;
}

export interface GalleryFilters {
  categories: { name: string; slug: string; itemCount: number }[];
  destinations: { name: string; slug: string; country: string }[];
}

export interface GalleryCategory {
  id: number;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  itemCount: number;
}

export interface AdminEnquiry {
  id: number;
  reference: string;
  type: EnquiryType;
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
  status: EnquiryStatus;
  assignedTo: number | null;
  assigneeName: string | null;
  adminNotes: string | null;
  emailStatus: EmailStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminEnquiryDetail extends AdminEnquiry {
  events: HistoryEvent[];
  emails: OutboxEmail[];
}

export type ReviewStatus = 'pending' | 'published' | 'hidden' | 'rejected';

export interface AdminReview extends Review {
  productId: number;
  productTitle: string;
  productSlug: string;
  status: ReviewStatus;
  isFeatured: boolean;
}
