export type HolidayType = 'domestic' | 'international';
export type AdventureLevel = 'easy' | 'moderate' | 'challenging';
export type TourType = 'group' | 'private';
export type PublishStatus = 'draft' | 'published';
export type Region = 'india' | 'europe' | 'asia' | 'middle_east' | 'americas' | 'africa' | 'oceania';

export interface ProductCard {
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

export interface ProductImage {
  url: string;
  altText: string | null;
}

export interface CategorySummary {
  id: number;
  name: string;
  slug: string;
  type: 'category' | 'theme' | 'style';
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  accommodation: string | null;
  imageUrl: string | null;
}

export interface ProductDetail extends ProductCard {
  description: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  accommodation: string | null;
  travelInfo: string | null;
  destination: { id: number; name: string; slug: string; country: string; city: string | null; imageUrl: string | null };
  images: ProductImage[];
  categories: CategorySummary[];
  itinerary: { id: number; title: string; summary: string; imageUrl: string | null; days: ItineraryDay[] } | null;
  seoTitle: string | null;
  seoDescription: string | null;
  offers: { id: number; title: string; slug: string; discountType: 'percentage' | 'fixed'; discountValue: number; endDate: string }[];
}

export interface Category {
  id: number;
  type: 'category' | 'theme' | 'style';
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export type DestinationIndex = Pick<Destination, 'id' | 'name' | 'slug' | 'country' | 'region' | 'imageUrl' | 'bestTime' | 'isFeatured' | 'isTrending' | 'focusRank' | 'productCount'>;

export interface Destination {
  id: number;
  name: string;
  slug: string;
  country: string;
  city: string | null;
  shortDescription: string;
  description: string | null;
  imageUrl: string | null;
  isFeatured: boolean;
  isTrending: boolean;
  trendingRank: number | null;
  isActive: boolean;
  productCount: number;
  region: Region;
  imageFocal: string | null;
  bestTime: string | null;
  sortOrder: number;
  /** Set on the places the company leads with; lowest first. */
  focusRank: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  rating: number;
  reviewCount: number;
  /** Absent when prices are hidden. */
  minPrice?: number | null;
}

export interface DestinationDetail extends Destination {
  similarDestinations: Destination[];
}

export interface Offer {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isFeatured: boolean;
  productCount: number;
  status: 'active' | 'scheduled' | 'expired' | 'inactive';
}

export interface OfferWithProducts extends Offer {
  products: ProductCard[];
}

export interface ItinerarySummary {
  id: number;
  productId: number;
  productTitle: string;
  productSlug: string;
  destinationName: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  isFeatured: boolean;
  dayCount: number;
  durationDays: number;
}

export interface ProductFilterOptions {
  countries: string[];
  cities: string[];
  minPrice: number;
  maxPrice: number;
  maxDays: number;
}

export interface ProductQuery {
  search?: string;
  destination?: string;
  country?: string;
  city?: string;
  region?: string;
  minPrice?: number;
  maxPrice?: number;
  minDays?: number;
  maxDays?: number;
  category?: string;
  theme?: string;
  style?: string;
  holidayType?: string;
  adventureLevel?: string;
  tourType?: string;
  hasOffer?: boolean;
  featured?: boolean;
  trending?: boolean;
  sort?: string;
}

export interface SearchSuggestions {
  destinations: { name: string; slug: string; country: string; city: string | null }[];
  products: { title: string; slug: string; destinationName: string }[];
  categories: { name: string; slug: string; type: string }[];
}
