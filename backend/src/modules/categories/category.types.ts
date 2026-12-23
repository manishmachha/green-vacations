export interface CategoryDto {
  id: number;
  type: 'category' | 'theme' | 'style';
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryFilters {
  type?: 'category' | 'theme' | 'style';
  search?: string;
  activeOnly: boolean;
  page?: number;
  pageSize?: number;
}
