import { Category, Destination, ItinerarySummary, Offer, ProductCard, DestinationIndex } from './catalog.models';
import { GalleryPhoto } from './engage.models';
import { Offering, ShowcaseItem } from './offerings.models';

export interface Banner {
  id: number;
  placement: 'hero' | 'promo';
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type SectionType =
  | 'hero' | 'services' | 'featured_destinations' | 'featured_products' | 'trending_destinations' | 'popular_tours' | 'recommended'
  | 'offers' | 'collection' | 'categories' | 'featured_itineraries' | 'events_spotlight' | 'mice_spotlight' | 'charters_spotlight'
  | 'promo_banner' | 'why_choose_us' | 'how_it_works' | 'testimonials' | 'gallery_preview' | 'custom_content'
  | 'season_finder'
  | 'destination_marquee'
  | 'video_moments' | 'cta';

export interface SectionItem {
  title: string;
  text?: string;
  imageUrl?: string;
  url?: string;
  videoUrl?: string;
}

export interface SectionConfig {
  limit?: number;
  collectionId?: number;
  productIds?: number[];
  destinationIds?: number[];
  eyebrow?: string;
  body?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  items?: SectionItem[];
}

/** A standout customer review shown on the home page. */
export interface FeaturedReview {
  id: number;
  rating: number;
  title: string | null;
  comment: string;
  authorName: string;
  createdAt: string;
  productTitle: string;
  productSlug: string;
  destinationName: string;
}

export interface HomeSection {
  id: number;
  sectionType: SectionType;
  title: string | null;
  subtitle: string | null;
  config: SectionConfig;
  sortOrder: number;
  isActive: boolean;
  data: {
    banners?: Banner[];
    products?: ProductCard[];
    destinations?: Destination[];
    /** Brief entries, for the season finder and moving strip. */
    index?: DestinationIndex[];
    offers?: Offer[];
    categories?: Category[];
    itineraries?: ItinerarySummary[];
    collection?: { id: number; title: string; slug: string; description?: string | null; imageUrl?: string | null } | null;
    items?: FeaturedReview[];
    offerings?: Offering[];
    showcase?: ShowcaseItem[];
    summary?: { average: number; count: number };
    personalised?: boolean;
    photos?: GalleryPhoto[];
  };
}

export interface HomeContent {
  seo: { title: string | null; description: string | null };
  sections: HomeSection[];
}

export interface MenuItem {
  id: number;
  location: 'header' | 'footer';
  /** Which module's navigation a header item belongs to. */
  module: 'home' | 'holidays' | 'events' | 'mice' | 'charters';
  label: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SiteMenus {
  header: MenuItem[];
  footer: MenuItem[];
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  footerText: string;
  instagramUrl: string;
  facebookUrl: string;
  twitterUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  whatsapp: string;
  businessHours: string;
  currencyCode: string;
  announcementEnabled: string;
  announcementText: string;
  announcementUrl: string;
  /** 'false' when an admin has hidden prices across the public site. */
  showPrices: string;
}

export interface CmsPage {
  id: number;
  slug: string;
  title: string;
  content: string | null;
  eyebrow: string | null;
  subtitle: string | null;
  heroImageUrl: string | null;
  heroFocal: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: 'draft' | 'published';
  updatedAt: string;
}

export interface Collection {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface CollectionWithProducts extends Collection {
  products: ProductCard[];
}
