import { ADVENTURE_LEVELS, HOLIDAY_TYPES, PRODUCT_STATUSES, TOUR_TYPES } from '../../core/constants/catalog';

export type HolidayType = (typeof HOLIDAY_TYPES)[number];
export type AdventureLevel = (typeof ADVENTURE_LEVELS)[number];
export type TourType = (typeof TOUR_TYPES)[number];
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** Compact product used on cards and listings. */
export interface ProductCardDto {
  id: number;
  title: string;
  slug: string;
  shortDescription: string;
  heroImageUrl: string | null;
  imageFocal: string | null;
  destinationName: string;
  destinationSlug: string;
  country: string;
  city: string | null;
  durationDays: number;
  durationNights: number;
  price: number;
  finalPrice: number;
  discountPercent: number;
  offerTitle: string | null;
  rating: number;
  reviewCount: number;
  holidayType: HolidayType;
  adventureLevel: AdventureLevel;
  tourType: TourType;
  isFeatured: boolean;
  isTrending: boolean;
}

export interface ProductImageDto {
  id?: number;
  url: string;
  altText: string | null;
  sortOrder?: number;
}

export interface ProductCategoryDto {
  id: number;
  name: string;
  slug: string;
  type: 'category' | 'theme' | 'style';
}

export interface ItineraryDayDto {
  id?: number;
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  accommodation: string | null;
  imageUrl: string | null;
}

export interface ProductItineraryDto {
  id: number;
  title: string;
  summary: string;
  imageUrl: string | null;
  days: ItineraryDayDto[];
}

export interface ProductOfferDto {
  id: number;
  title: string;
  slug: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  endDate: string;
}

export interface ProductDetailDto extends ProductCardDto {
  description: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  accommodation: string | null;
  travelInfo: string | null;
  destination: { id: number; name: string; slug: string; country: string; city: string | null; imageUrl: string | null };
  images: ProductImageDto[];
  categories: ProductCategoryDto[];
  itinerary: ProductItineraryDto | null;
  offers: ProductOfferDto[];
  seoTitle: string | null;
  seoDescription: string | null;
}

/** Row shape returned by the listing query before it is mapped to a DTO. */
export interface ProductCardRow extends Omit<ProductCardDto, 'discountPercent'> {
  status: ProductStatus;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductDto extends ProductCardRow {
  description: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  accommodation: string | null;
  travelInfo: string | null;
  destinationId: number;
  discountPrice: number | null;
  isRecommended: boolean;
  trendingRank: number | null;
  publishedAt: string | null;
  categoryIds: number[];
  images: ProductImageDto[];
  imageFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ProductListFilters {
  search?: string;
  destination?: string[];
  country?: string;
  city?: string;
  region?: string[];
  minPrice?: number;
  maxPrice?: number;
  minDays?: number;
  maxDays?: number;
  category?: string[];
  theme?: string[];
  style?: string[];
  holidayType?: HolidayType[];
  adventureLevel?: AdventureLevel[];
  tourType?: TourType[];
  hasOffer?: boolean;
  featured?: boolean;
  trending?: boolean;
  /** Recommended order only: the focus places open the list, taking turns. */
  focusFirst?: boolean;
  sort: string;
  page?: number;
  pageSize?: number;
}

export interface AdminProductFilters {
  search?: string;
  status?: ProductStatus;
  destinationId?: number;
  categoryId?: number;
  ids?: number[];
  sort: string;
  page?: number;
  pageSize?: number;
}
