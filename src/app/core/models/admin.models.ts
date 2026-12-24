import { AdventureLevel, Category, Destination, HolidayType, Offer, ProductCard, PublishStatus, TourType } from './catalog.models';
import { Banner, CmsPage, Collection, HomeSection, MenuItem, SectionType } from './cms.models';
import { User, UserActivity } from './user.models';

export interface AdminProductRow extends Omit<ProductCard, 'discountPercent'> {
  status: PublishStatus;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  discountPercent: number;
}

export interface AdminProduct extends AdminProductRow {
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
  imageFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  categoryIds: number[];
  images: { url: string; altText: string | null }[];
}

export interface ProductPayload {
  title: string;
  slug?: string;
  destinationId: number;
  shortDescription: string;
  description: string;
  durationDays: number;
  durationNights: number;
  price: number;
  discountPrice: number | null;
  holidayType: HolidayType;
  adventureLevel: AdventureLevel;
  tourType: TourType;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  accommodation: string | null;
  travelInfo: string | null;
  heroImageUrl: string | null;
  imageFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: PublishStatus;
  isFeatured: boolean;
  isTrending: boolean;
  trendingRank: number | null;
  isRecommended: boolean;
  categoryIds: number[];
  images: { url: string; altText: string | null }[];
}

export type CategoryPayload = Pick<Category, 'type' | 'name' | 'description' | 'imageUrl' | 'sortOrder' | 'isActive'> & { slug?: string };
export type DestinationPayload = Pick<Destination, 'name' | 'country' | 'city' | 'shortDescription' | 'description' | 'imageUrl' | 'isFeatured' | 'isTrending' | 'trendingRank' | 'isActive' | 'region' | 'imageFocal' | 'bestTime' | 'sortOrder' | 'focusRank' | 'seoTitle' | 'seoDescription'> & { slug?: string };

export interface DestinationOption {
  id: number;
  name: string;
  country: string;
  city: string | null;
  isActive: boolean;
}

export interface ItineraryDayPayload {
  title: string;
  description: string | null;
  activities: string[];
  accommodation: string | null;
  imageUrl: string | null;
}

export interface AdminItinerary {
  id: number;
  productId: number;
  productTitle: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  isFeatured: boolean;
  dayCount: number;
  days: (ItineraryDayPayload & { dayNumber: number })[];
}

export interface AdminItineraryRow {
  id: number;
  productId: number;
  productTitle: string;
  destinationName: string;
  title: string;
  isFeatured: boolean;
  dayCount: number;
  updatedAt: string;
}

export interface ItineraryPayload {
  productId: number;
  title: string;
  summary: string;
  imageUrl: string | null;
  isFeatured: boolean;
  days: ItineraryDayPayload[];
}

export interface AdminOffer extends Offer {
  productIds: number[];
}

export interface OfferPayload {
  title: string;
  slug?: string;
  description: string | null;
  bannerUrl: string | null;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isFeatured: boolean;
  productIds: number[];
}

export type BannerPayload = Pick<Banner, 'placement' | 'title' | 'subtitle' | 'imageUrl' | 'ctaLabel' | 'ctaUrl' | 'sortOrder' | 'isActive'>;
export type SectionPayload = { sectionType: SectionType; title: string | null; subtitle: string | null; config: HomeSection['config']; isActive: boolean };
export type PagePayload = Pick<CmsPage, 'title' | 'content' | 'seoTitle' | 'seoDescription' | 'status' | 'eyebrow' | 'subtitle' | 'heroImageUrl' | 'heroFocal'> & { slug?: string };
export type CollectionPayload = Pick<Collection, 'title' | 'description' | 'imageUrl' | 'sortOrder' | 'isActive'> & { slug?: string; productIds: number[] };
export type MenuItemPayload = Pick<MenuItem, 'location' | 'module' | 'label' | 'url' | 'sortOrder' | 'isActive'>;

export interface MediaFile {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  createdAt: string;
  url: string;
}

export interface DashboardData {
  totals: {
    products: number;
    publishedProducts: number;
    draftProducts: number;
    customers: number;
    activeOffers: number;
    destinations: number;
    mediaFiles: number;
    newEnquiries: number;
    pendingBookings: number;
    newEnquiriesByModule: { holidays: number; events: number; mice: number; charters: number };
  };
  recentCustomers: User[];
  trendingProducts: ProductCard[];
  recentActivity: { id: number; action: string; entityType: string; entityId: number | null; summary: string; createdAt: string; adminName: string | null }[];
}

export interface CustomerDetail extends User {
  savedCount: number;
  activity: UserActivity[];
}

export interface RoleOption {
  id: number;
  code: string;
  name: string;
  description: string | null;
}

export interface StaffPayload {
  email?: string;
  password?: string;
  firstName: string;
  lastName: string;
  phone: string;
  roleCode: string;
  isActive?: boolean;
}
