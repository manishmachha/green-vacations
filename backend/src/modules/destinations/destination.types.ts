export interface DestinationDto {
  id: number;
  name: string;
  slug: string;
  country: string;
  city: string | null;
  shortDescription: string;
  description: string | null;
  imageUrl: string | null;
  region: string;
  imageFocal: string | null;
  bestTime: string | null;
  sortOrder: number;
  focusRank: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  rating: number;
  reviewCount: number;
  minPrice: number | null;
  isFeatured: boolean;
  isTrending: boolean;
  trendingRank: number | null;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DestinationFilters {
  search?: string;
  country?: string;
  region?: string[];
  ids?: number[];
  featured?: boolean;
  trending?: boolean;
  activeOnly: boolean;
  page?: number;
  pageSize?: number;
}

export type DestinationIndexDto = Pick<DestinationDto, 'id' | 'name' | 'slug' | 'country' | 'region' | 'imageUrl' | 'bestTime' | 'isFeatured' | 'isTrending' | 'focusRank' | 'productCount'>;
