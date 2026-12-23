export type RoleCode = 'super_admin' | 'administrator' | 'content_manager' | 'product_manager' | 'marketing_manager' | 'customer';

export type PermissionCode =
  | 'dashboard.view' | 'products.manage' | 'categories.manage' | 'destinations.manage' | 'itineraries.manage'
  | 'offers.manage' | 'cms.manage' | 'media.manage' | 'users.manage' | 'admins.manage'
  | 'bookings.manage' | 'enquiries.manage' | 'reviews.manage' | 'offerings.manage' | 'monitoring.view';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferences: { categoryIds?: number[] };
  role: { code: RoleCode; name: string };
  isAdmin: boolean;
  permissions: PermissionCode[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface UserActivity {
  id: number;
  activityType: string;
  productId: number | null;
  productTitle: string | null;
  productSlug: string | null;
  searchQuery: string | null;
  createdAt: string;
}

export interface AccountSummary {
  savedCount: number;
  viewedCount: number;
  searchCount: number;
}
