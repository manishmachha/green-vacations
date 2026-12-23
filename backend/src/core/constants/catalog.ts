/** Shared enumerations for the travel catalogue. Values match the MySQL ENUM columns. */
export const PRODUCT_STATUSES = ['draft', 'published'] as const;
export const HOLIDAY_TYPES = ['domestic', 'international'] as const;
export const ADVENTURE_LEVELS = ['easy', 'moderate', 'challenging'] as const;
export const TOUR_TYPES = ['group', 'private'] as const;
export const CATEGORY_TYPES = ['category', 'theme', 'style'] as const;
export const DISCOUNT_TYPES = ['percentage', 'fixed'] as const;
export const BANNER_PLACEMENTS = ['hero', 'promo'] as const;
export const MENU_LOCATIONS = ['header', 'footer'] as const;
export const OFFERING_MODULES = ['events', 'mice', 'charters'] as const;
export const MENU_MODULES = ['home', 'holidays', 'events', 'mice'] as const;
export const REGIONS = ['india', 'europe', 'asia', 'middle_east', 'americas', 'africa', 'oceania'] as const;
export const SECTION_TYPES = [
  'hero',
  'services',
  'featured_destinations',
  'featured_products',
  'trending_destinations',
  'popular_tours',
  'recommended',
  'offers',
  'collection',
  'categories',
  'featured_itineraries',
  'events_spotlight',
  'mice_spotlight',
  'charters_spotlight',
  'promo_banner',
  'why_choose_us',
  'how_it_works',
  'testimonials',
  'gallery_preview',
  'custom_content',
  'season_finder',
  'destination_marquee',
  'video_moments',
  'cta',
] as const;
export const ENQUIRY_TYPES = ['package', 'contact', 'event', 'mice', 'charter', 'custom'] as const;
export const ENQUIRY_STATUSES = ['new', 'in_progress', 'resolved', 'closed'] as const;
/** Which team mailbox a message belongs to. */
export const DEPARTMENTS = ['general', 'domestic', 'europe', 'international'] as const;
export type Department = (typeof DEPARTMENTS)[number];
export const BOOKING_STATUSES = ['requested', 'under_review', 'confirmed', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const REVIEW_STATUSES = ['pending', 'published', 'hidden', 'rejected'] as const;
export const GALLERY_ORIENTATIONS = ['landscape', 'portrait', 'square'] as const;
export const MAX_TRAVELLERS = 12;
export const PRODUCT_SORTS = [
  'recommended',
  'popularity',
  'trending',
  'price_asc',
  'price_desc',
  'newest',
  'rating',
  'duration',
] as const;

export const ACTIVITY_TYPES = [
  'login',
  'register',
  'view_product',
  'search',
  'favorite_added',
  'favorite_removed',
  'profile_updated',
  'password_changed',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'] as const;

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 60;
export const BCRYPT_ROUNDS = 11;
export const RESET_TOKEN_TTL_MINUTES = 60;
