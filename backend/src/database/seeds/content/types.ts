/** Shapes of the starter content. Everything here is editable afterwards in the admin portal. */
export interface PackageSeed {
  title: string;
  days: number;
  /** Indicative price per person on twin sharing, in the site currency. */
  price: number;
  salePrice?: number;
  categories: string[];
  tourType: 'private' | 'group';
  level: 'easy' | 'moderate' | 'challenging';
  summary: string;
  highlights: string[];
  stay: string;
  /** One entry per day: "Title|What happens". */
  itinerary: string[];
  featured?: boolean;
  extraInclusions?: string[];
}

export interface DestinationSeed {
  name: string;
  country: string;
  city: string | null;
  region: 'india' | 'europe' | 'asia' | 'middle_east' | 'americas';
  short: string;
  description: string;
  bestTime: string;
  travelInfo: string;
  featured: boolean;
  trendingRank: number | null;
  /** Unsplash photo ids. The first is the destination cover. */
  images: string[];
  packages: PackageSeed[];
}
