import { Region } from '../../core/models/catalog.models';
/** Human-readable labels for catalogue enumerations, shared by filters, cards and forms. */
export const HOLIDAY_TYPE_LABELS: Record<string, string> = { domestic: 'Domestic', international: 'International' };
export const ADVENTURE_LEVEL_LABELS: Record<string, string> = { easy: 'Easy', moderate: 'Moderate', challenging: 'Challenging' };
export const TOUR_TYPE_LABELS: Record<string, string> = { group: 'Group tour', private: 'Private tour' };

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'trending', label: 'Trending' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'rating', label: 'Best rated' },
  { value: 'duration', label: 'Duration' },
] as const;

export const ACTIVITY_LABELS: Record<string, string> = {
  login: 'Signed in',
  register: 'Created account',
  view_product: 'Viewed a package',
  search: 'Searched',
  favorite_added: 'Saved a package',
  favorite_removed: 'Removed a saved package',
  profile_updated: 'Updated profile',
  password_changed: 'Changed password',
};

export const SECTION_TYPE_LABELS: Record<string, string> = {
  hero: 'Hero banners',
  services: 'Service tiles',
  featured_destinations: 'Featured destinations',
  featured_products: 'Featured packages',
  events_spotlight: 'Events showcase',
  mice_spotlight: 'MICE showcase',
  charters_spotlight: 'Charters showcase',
  promo_banner: 'Promotional banners',
  how_it_works: 'How it works (steps)',
  why_choose_us: 'Why choose us (points)',
  testimonials: 'Traveller reviews (approved and featured)',
  gallery_preview: 'Gallery preview',
  cta: 'Closing call to action',
  custom_content: 'Text and image block',
  season_finder: 'Where to go, by month',
  destination_marquee: 'Moving destination strip',
  video_moments: 'Video moments',
  offers: 'Offers',
  trending_destinations: 'Trending destinations',
  popular_tours: 'Popular packages',
  recommended: 'Recommended for the visitor',
  collection: 'Curated collection',
  categories: 'Categories, themes and styles',
  featured_itineraries: 'Featured itineraries',
};

export const REGION_LABELS: Record<Region, string> = {
  india: 'India', europe: 'Europe', asia: 'Asia', middle_east: 'Middle East', americas: 'Americas', africa: 'Africa', oceania: 'Oceania',
};
