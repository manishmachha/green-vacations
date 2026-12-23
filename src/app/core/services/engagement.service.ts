import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminBookingDetail, AdminEnquiry, AdminEnquiryDetail, AdminReview, Booking, BookingPayload, BookingStatus, Department, EnquiryPayload,
  EnquiryStatus, GalleryCategory, GalleryFilters, GalleryPhoto, Review, ReviewList, ReviewStatus,
} from '../models/engage.models';
import { Paged } from '../models/api.models';
import { ApiService } from './api.service';

type PageParams = { page: number; pageSize: number };
type Query = Record<string, string | number | boolean | undefined | null>;

/** Enquiries, bookings, reviews and gallery: the customer-facing engagement endpoints. */
@Injectable({ providedIn: 'root' })
export class EngagementService {
  private readonly api = inject(ApiService);

  sendEnquiry(payload: EnquiryPayload): Observable<{ reference: string }> {
    return this.api.post('/enquiries', payload);
  }

  createBooking(payload: BookingPayload): Observable<Booking> {
    return this.api.post('/bookings', payload);
  }
  myBookings(): Observable<Booking[]> {
    return this.api.get('/bookings');
  }
  booking(reference: string): Observable<Booking> {
    return this.api.get(`/bookings/${reference}`);
  }
  cancelBooking(reference: string): Observable<Booking> {
    return this.api.patch(`/bookings/${reference}/cancel`);
  }

  reviews(slug: string, page = 1, pageSize = 5): Observable<ReviewList> {
    return this.api.get(`/products/${slug}/reviews`, { page, pageSize });
  }
  saveReview(slug: string, payload: { rating: number; title: string | null; comment: string }): Observable<Review> {
    return this.api.put(`/products/${slug}/reviews/mine`, payload);
  }
  deleteMyReview(slug: string): Observable<null> {
    return this.api.delete(`/products/${slug}/reviews/mine`);
  }

  gallery(query: { destination?: string; category?: string } & PageParams): Observable<Paged<GalleryPhoto>> {
    return this.api.get('/gallery', query);
  }
  galleryFilters(): Observable<GalleryFilters> {
    return this.api.get('/gallery/filters');
  }
}

/** Inbox, booking and review moderation for the admin portal. */
@Injectable({ providedIn: 'root' })
export class AdminEngagementService {
  private readonly api = inject(ApiService);

  enquiries(query: Query & PageParams): Observable<Paged<AdminEnquiry>> {
    return this.api.get('/admin/enquiries', query);
  }
  enquiry(id: number): Observable<AdminEnquiryDetail> {
    return this.api.get(`/admin/enquiries/${id}`);
  }
  assignees(): Observable<{ id: number; name: string }[]> {
    return this.api.get('/admin/enquiries/assignees');
  }
  updateEnquiry(id: number, body: { status: EnquiryStatus; department: Department; assignedTo: number | null; adminNotes: string | null }): Observable<AdminEnquiryDetail> {
    return this.api.patch(`/admin/enquiries/${id}`, body);
  }
  deleteEnquiry(id: number): Observable<null> {
    return this.api.delete(`/admin/enquiries/${id}`);
  }

  bookings(query: Query & PageParams): Observable<Paged<Booking>> {
    return this.api.get('/admin/bookings', query);
  }
  adminBooking(id: number): Observable<AdminBookingDetail> {
    return this.api.get(`/admin/bookings/${id}`);
  }
  updateBooking(id: number, status: BookingStatus, adminNotes: string | null): Observable<AdminBookingDetail> {
    return this.api.patch(`/admin/bookings/${id}`, { status, adminNotes });
  }

  reviews(query: Query & PageParams): Observable<Paged<AdminReview>> {
    return this.api.get('/admin/reviews', query);
  }
  setReviewStatus(id: number, status: ReviewStatus): Observable<AdminReview> {
    return this.api.patch(`/admin/reviews/${id}/status`, { status });
  }
  setReviewFeatured(id: number, featured: boolean): Observable<AdminReview> {
    return this.api.patch(`/admin/reviews/${id}/featured`, { featured });
  }
  deleteReview(id: number): Observable<null> {
    return this.api.delete(`/admin/reviews/${id}`);
  }

  galleryPhotos(query: Query & PageParams): Observable<Paged<GalleryPhoto>> {
    return this.api.get('/admin/gallery', query);
  }
  saveGalleryPhoto(body: Partial<GalleryPhoto>, id?: number): Observable<GalleryPhoto> {
    return id ? this.api.put(`/admin/gallery/${id}`, body) : this.api.post('/admin/gallery', body);
  }
  deleteGalleryPhoto(id: number): Observable<null> {
    return this.api.delete(`/admin/gallery/${id}`);
  }
  galleryCategories(): Observable<GalleryCategory[]> {
    return this.api.get('/admin/gallery/categories');
  }
  saveGalleryCategory(body: { name: string; sortOrder: number; isActive: boolean }, id?: number): Observable<GalleryCategory[]> {
    return id ? this.api.put(`/admin/gallery/categories/${id}`, body) : this.api.post('/admin/gallery/categories', body);
  }
  deleteGalleryCategory(id: number): Observable<null> {
    return this.api.delete(`/admin/gallery/categories/${id}`);
  }
}
