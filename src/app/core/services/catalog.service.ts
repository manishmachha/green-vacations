import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Paged } from '../models/api.models';
import {
  Category, DestinationDetail, Destination, DestinationIndex, ItinerarySummary, OfferWithProducts, ProductCard, ProductDetail,
  ProductFilterOptions, ProductQuery, SearchSuggestions,
} from '../models/catalog.models';
import { CmsPage, CollectionWithProducts, HomeContent, SiteMenus, SiteSettings, FeaturedReview } from '../models/cms.models';
import { AccountSummary, User, UserActivity } from '../models/user.models';
import { ApiService } from './api.service';

type PageParams = { page: number; pageSize: number };

/** Read-only endpoints of the public website. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  products(query: ProductQuery & PageParams): Observable<Paged<ProductCard>> {
    return this.api.get('/products', { ...query });
  }
  product(slug: string): Observable<ProductDetail> {
    return this.api.get(`/products/${slug}`);
  }
  relatedProducts(slug: string, limit = 4): Observable<ProductCard[]> {
    return this.api.get(`/products/${slug}/related`, { limit });
  }
  trendingProducts(limit = 8): Observable<ProductCard[]> {
    return this.api.get('/products/trending', { limit });
  }
  recommended(limit = 12): Observable<{ personalised: boolean; items: ProductCard[] }> {
    return this.api.get('/products/recommended', { limit });
  }
  filterOptions(): Observable<ProductFilterOptions> {
    return this.api.get('/products/filters');
  }
  suggestions(q: string): Observable<SearchSuggestions> {
    return this.api.get('/search/suggestions', { q });
  }

  categories(type?: 'category' | 'theme' | 'style'): Observable<Category[]> {
    return this.api.get('/categories', { type });
  }

  destinations(query: { search?: string; country?: string; region?: string; trending?: boolean; featured?: boolean } & PageParams): Observable<Paged<Destination>> {
    return this.api.get('/destinations', { ...query });
  }
  destination(slug: string): Observable<DestinationDetail> {
    return this.api.get(`/destinations/${slug}`);
  }
  private index$?: Observable<DestinationIndex[]>;
  /** Every destination in brief; fetched once and shared by the pickers. */
  destinationIndex(): Observable<DestinationIndex[]> {
    return (this.index$ ??= this.api.get<DestinationIndex[]>('/destinations/index').pipe(shareReplay({ bufferSize: 1, refCount: false })));
  }
  countries(): Observable<string[]> {
    return this.api.get('/destinations/countries');
  }

  featuredReviews(limit = 8): Observable<{ summary: { average: number; count: number }; items: FeaturedReview[] }> {
    return this.api.get('/reviews/featured', { limit });
  }

  featuredItineraries(limit = 6): Observable<ItinerarySummary[]> {
    return this.api.get('/itineraries/featured', { limit });
  }
  offers(limit = 12): Observable<OfferWithProducts[]> {
    return this.api.get('/offers', { limit });
  }

  home(): Observable<HomeContent> {
    return this.api.get('/cms/home');
  }
  menus(): Observable<SiteMenus> {
    return this.api.get('/cms/menus');
  }
  settings(): Observable<SiteSettings> {
    return this.api.get('/cms/settings');
  }
  page(slug: string): Observable<CmsPage> {
    return this.api.get(`/cms/pages/${slug}`);
  }
  collection(slug: string): Observable<CollectionWithProducts> {
    return this.api.get(`/cms/collections/${slug}`);
  }
}

/** The signed-in customer's own account endpoints. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(ApiService);

  summary(): Observable<AccountSummary> {
    return this.api.get('/users/me/summary');
  }
  saved(): Observable<ProductCard[]> {
    return this.api.get('/users/me/favorites');
  }
  recentlyViewed(limit = 20): Observable<ProductCard[]> {
    return this.api.get('/users/me/history/viewed', { limit });
  }
  clearViewed(): Observable<null> {
    return this.api.delete('/users/me/history/viewed');
  }
  searches(limit = 20): Observable<{ searchQuery: string; lastSearchedAt: string }[]> {
    return this.api.get('/users/me/history/searches', { limit });
  }
  clearSearches(): Observable<null> {
    return this.api.delete('/users/me/history/searches');
  }
  activity(limit = 30): Observable<UserActivity[]> {
    return this.api.get('/users/me/activity', { limit });
  }
  updateProfile(payload: { firstName?: string; lastName?: string; phone?: string | null; preferences?: { categoryIds: number[] } }): Observable<User> {
    return this.api.put('/users/me', payload);
  }
  changePassword(currentPassword: string, newPassword: string): Observable<null> {
    return this.api.put('/users/me/password', { currentPassword, newPassword });
  }
}
