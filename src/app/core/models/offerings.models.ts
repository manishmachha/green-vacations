export type ModuleKey = 'holidays' | 'events' | 'mice' | 'charters';
/** The module a visitor is browsing, or "home" on the landing page. */
export type NavModule = 'home' | ModuleKey;
export type OfferingModule = Exclude<ModuleKey, 'holidays'>;

/** An event type (weddings, birthdays ...) or a MICE program (meetings, incentives ...). */
export interface Offering {
  id: number;
  module: OfferingModule;
  name: string;
  slug: string;
  tagline: string | null;
  shortDescription: string;
  description: string | null;
  icon: string | null;
  heroImageUrl: string | null;
  highlights: string[];
  status: 'draft' | 'published';
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ShowcaseItem {
  id: number;
  module: OfferingModule;
  offeringId: number | null;
  offeringName: string | null;
  offeringSlug: string | null;
  title: string;
  caption: string | null;
  imageUrl: string;
  location: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface OfferingDetail extends Offering {
  showcase: ShowcaseItem[];
  related: Offering[];
}

export interface OfferingPayload {
  module: OfferingModule;
  name: string;
  slug?: string;
  tagline: string | null;
  shortDescription: string;
  description: string | null;
  icon: string | null;
  heroImageUrl: string | null;
  highlights: string[];
  status: 'draft' | 'published';
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ShowcasePayload {
  module: OfferingModule;
  offeringId: number | null;
  title: string;
  caption: string | null;
  imageUrl: string;
  location: string | null;
  sortOrder: number;
  isActive: boolean;
}
