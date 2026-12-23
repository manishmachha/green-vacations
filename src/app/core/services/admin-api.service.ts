import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminItinerary, AdminItineraryRow, AdminOffer, AdminProduct, AdminProductRow, BannerPayload, CategoryPayload, CollectionPayload,
  CustomerDetail, DashboardData, DestinationOption, DestinationPayload, ItineraryPayload, MediaFile, MenuItemPayload,
  OfferPayload, PagePayload, ProductPayload, RoleOption, SectionPayload, StaffPayload,
} from '../models/admin.models';
import { Paged } from '../models/api.models';
import { Category, Destination, Offer, PublishStatus } from '../models/catalog.models';
import { Banner, CmsPage, Collection, HomeSection, MenuItem, SiteSettings } from '../models/cms.models';
import { User } from '../models/user.models';
import { ApiService } from './api.service';

type PageParams = { page: number; pageSize: number };
type Query = Record<string, string | number | boolean | undefined | null>;

/** Every call the admin portal makes. All endpoints are authorised server-side by role permissions. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly api = inject(ApiService);

  dashboard(): Observable<DashboardData> {
    return this.api.get('/admin/dashboard');
  }

  // -- Products -----------------------------------------------------------------
  products(query: Query & PageParams): Observable<Paged<AdminProductRow>> {
    return this.api.get('/admin/products', query);
  }
  product(id: number): Observable<AdminProduct> {
    return this.api.get(`/admin/products/${id}`);
  }
  createProduct(payload: ProductPayload): Observable<AdminProduct> {
    return this.api.post('/admin/products', payload);
  }
  updateProduct(id: number, payload: ProductPayload): Observable<AdminProduct> {
    return this.api.put(`/admin/products/${id}`, payload);
  }
  setProductStatus(id: number, status: PublishStatus): Observable<AdminProduct> {
    return this.api.patch(`/admin/products/${id}/status`, { status });
  }
  deleteProduct(id: number): Observable<null> {
    return this.api.delete(`/admin/products/${id}`);
  }

  // -- Categories -------------------------------------------------------------------
  categories(query: Query & PageParams): Observable<Paged<Category>> {
    return this.api.get('/admin/categories', query);
  }
  saveCategory(payload: CategoryPayload, id?: number): Observable<Category> {
    return id ? this.api.put(`/admin/categories/${id}`, payload) : this.api.post('/admin/categories', payload);
  }
  deleteCategory(id: number): Observable<null> {
    return this.api.delete(`/admin/categories/${id}`);
  }

  // -- Destinations ---------------------------------------------------------------------
  destinations(query: Query & PageParams): Observable<Paged<Destination>> {
    return this.api.get('/admin/destinations', query);
  }
  destinationOptions(): Observable<DestinationOption[]> {
    return this.api.get('/admin/destinations/options');
  }
  saveDestination(payload: DestinationPayload, id?: number): Observable<Destination> {
    return id ? this.api.put(`/admin/destinations/${id}`, payload) : this.api.post('/admin/destinations', payload);
  }
  deleteDestination(id: number): Observable<null> {
    return this.api.delete(`/admin/destinations/${id}`);
  }

  // -- Itineraries ---------------------------------------------------------------------------
  itineraries(query: Query & PageParams): Observable<Paged<AdminItineraryRow>> {
    return this.api.get('/admin/itineraries', query);
  }
  itinerary(id: number): Observable<AdminItinerary> {
    return this.api.get(`/admin/itineraries/${id}`);
  }
  itineraryProductOptions(): Observable<{ id: number; title: string; itineraryId: number | null }[]> {
    return this.api.get('/admin/itineraries/product-options');
  }
  saveItinerary(payload: ItineraryPayload, id?: number): Observable<AdminItinerary> {
    return id ? this.api.put(`/admin/itineraries/${id}`, payload) : this.api.post('/admin/itineraries', payload);
  }
  deleteItinerary(id: number): Observable<null> {
    return this.api.delete(`/admin/itineraries/${id}`);
  }

  // -- Offers -------------------------------------------------------------------------------------
  offers(query: Query & PageParams): Observable<Paged<Offer>> {
    return this.api.get('/admin/offers', query);
  }
  offer(id: number): Observable<AdminOffer> {
    return this.api.get(`/admin/offers/${id}`);
  }
  saveOffer(payload: OfferPayload, id?: number): Observable<AdminOffer> {
    return id ? this.api.put(`/admin/offers/${id}`, payload) : this.api.post('/admin/offers', payload);
  }
  setOfferActive(id: number, isActive: boolean): Observable<AdminOffer> {
    return this.api.patch(`/admin/offers/${id}/active`, { isActive });
  }
  deleteOffer(id: number): Observable<null> {
    return this.api.delete(`/admin/offers/${id}`);
  }

  // -- CMS ----------------------------------------------------------------------------------------------
  banners(): Observable<Banner[]> {
    return this.api.get('/admin/cms/banners');
  }
  saveBanner(payload: BannerPayload, id?: number): Observable<Banner> {
    return id ? this.api.put(`/admin/cms/banners/${id}`, payload) : this.api.post('/admin/cms/banners', payload);
  }
  deleteBanner(id: number): Observable<null> {
    return this.api.delete(`/admin/cms/banners/${id}`);
  }

  sections(): Observable<Omit<HomeSection, 'data'>[]> {
    return this.api.get('/admin/cms/sections');
  }
  saveSection(payload: SectionPayload, id?: number): Observable<Omit<HomeSection, 'data'>> {
    return id ? this.api.put(`/admin/cms/sections/${id}`, payload) : this.api.post('/admin/cms/sections', payload);
  }
  reorderSections(ids: number[]): Observable<Omit<HomeSection, 'data'>[]> {
    return this.api.put('/admin/cms/sections/order', { ids });
  }
  deleteSection(id: number): Observable<null> {
    return this.api.delete(`/admin/cms/sections/${id}`);
  }

  pages(query: Query & PageParams): Observable<Paged<CmsPage>> {
    return this.api.get('/admin/cms/pages', query);
  }
  page(id: number): Observable<CmsPage> {
    return this.api.get(`/admin/cms/pages/${id}`);
  }
  savePage(payload: PagePayload, id?: number): Observable<CmsPage> {
    return id ? this.api.put(`/admin/cms/pages/${id}`, payload) : this.api.post('/admin/cms/pages', payload);
  }
  deletePage(id: number): Observable<null> {
    return this.api.delete(`/admin/cms/pages/${id}`);
  }

  collections(): Observable<Collection[]> {
    return this.api.get('/admin/cms/collections');
  }
  collection(id: number): Observable<Collection & { productIds: number[] }> {
    return this.api.get(`/admin/cms/collections/${id}`);
  }
  saveCollection(payload: CollectionPayload, id?: number): Observable<Collection> {
    return id ? this.api.put(`/admin/cms/collections/${id}`, payload) : this.api.post('/admin/cms/collections', payload);
  }
  deleteCollection(id: number): Observable<null> {
    return this.api.delete(`/admin/cms/collections/${id}`);
  }

  menuItems(): Observable<MenuItem[]> {
    return this.api.get('/admin/cms/menu-items');
  }
  saveMenuItem(payload: MenuItemPayload, id?: number): Observable<MenuItem> {
    return id ? this.api.put(`/admin/cms/menu-items/${id}`, payload) : this.api.post('/admin/cms/menu-items', payload);
  }
  deleteMenuItem(id: number): Observable<null> {
    return this.api.delete(`/admin/cms/menu-items/${id}`);
  }

  settings(): Observable<SiteSettings> {
    return this.api.get('/admin/cms/settings');
  }
  saveSettings(payload: SiteSettings): Observable<SiteSettings> {
    return this.api.put('/admin/cms/settings', payload);
  }

  // -- Media ----------------------------------------------------------------------------------------------------
  media(query: Query & PageParams): Observable<Paged<MediaFile>> {
    return this.api.get('/admin/media', query);
  }
  uploadMedia(files: File[]): Observable<MediaFile[]> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    return this.api.upload('/admin/media', form);
  }
  deleteMedia(id: number): Observable<null> {
    return this.api.delete(`/admin/media/${id}`);
  }

  // -- Customers and staff -----------------------------------------------------------------------------------------
  customers(query: Query & PageParams): Observable<Paged<User>> {
    return this.api.get('/admin/customers', query);
  }
  customer(id: number): Observable<CustomerDetail> {
    return this.api.get(`/admin/customers/${id}`);
  }
  setCustomerActive(id: number, isActive: boolean): Observable<User> {
    return this.api.patch(`/admin/customers/${id}/status`, { isActive });
  }
  staff(query: Query & PageParams): Observable<Paged<User>> {
    return this.api.get('/admin/staff', query);
  }
  roles(): Observable<RoleOption[]> {
    return this.api.get('/admin/staff/roles');
  }
  createStaff(payload: StaffPayload): Observable<User> {
    return this.api.post('/admin/staff', payload);
  }
  updateStaff(id: number, payload: Partial<StaffPayload>): Observable<User> {
    return this.api.put(`/admin/staff/${id}`, payload);
  }
}
