/** Role codes stored in `roles.code`. */
export const Role = {
  SUPER_ADMIN: 'super_admin',
  ADMINISTRATOR: 'administrator',
  CONTENT_MANAGER: 'content_manager',
  PRODUCT_MANAGER: 'product_manager',
  MARKETING_MANAGER: 'marketing_manager',
  CUSTOMER: 'customer',
} as const;
export type RoleCode = (typeof Role)[keyof typeof Role];

/** Fine-grained permissions stored in `permissions.code`. */
export const Permission = {
  DASHBOARD_VIEW: 'dashboard.view',
  PRODUCTS_MANAGE: 'products.manage',
  CATEGORIES_MANAGE: 'categories.manage',
  DESTINATIONS_MANAGE: 'destinations.manage',
  ITINERARIES_MANAGE: 'itineraries.manage',
  OFFERS_MANAGE: 'offers.manage',
  CMS_MANAGE: 'cms.manage',
  MEDIA_MANAGE: 'media.manage',
  USERS_MANAGE: 'users.manage',
  ADMINS_MANAGE: 'admins.manage',
  BOOKINGS_MANAGE: 'bookings.manage',
  ENQUIRIES_MANAGE: 'enquiries.manage',
  REVIEWS_MANAGE: 'reviews.manage',
  OFFERINGS_MANAGE: 'offerings.manage',
  MONITORING_VIEW: 'monitoring.view',
} as const;
export type PermissionCode = (typeof Permission)[keyof typeof Permission];

export const ROLE_DEFINITIONS: ReadonlyArray<{
  code: RoleCode;
  name: string;
  description: string;
  isAdmin: boolean;
  permissions: PermissionCode[];
}> = [
  {
    code: Role.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full access, including administrators and roles.',
    isAdmin: true,
    permissions: Object.values(Permission),
  },
  {
    code: Role.ADMINISTRATOR,
    name: 'Administrator',
    description: 'Manages all content, products and customers.',
    isAdmin: true,
    permissions: Object.values(Permission).filter((p) => p !== Permission.ADMINS_MANAGE),
  },
  {
    code: Role.CONTENT_MANAGER,
    name: 'Content Manager',
    description: 'Manages CMS content, destinations, itineraries and media.',
    isAdmin: true,
    permissions: [
      Permission.DASHBOARD_VIEW,
      Permission.CMS_MANAGE,
      Permission.DESTINATIONS_MANAGE,
      Permission.ITINERARIES_MANAGE,
      Permission.MEDIA_MANAGE,
      Permission.OFFERINGS_MANAGE,
    ],
  },
  {
    code: Role.PRODUCT_MANAGER,
    name: 'Product Manager',
    description: 'Manages products, categories, destinations and itineraries.',
    isAdmin: true,
    permissions: [
      Permission.DASHBOARD_VIEW,
      Permission.PRODUCTS_MANAGE,
      Permission.CATEGORIES_MANAGE,
      Permission.DESTINATIONS_MANAGE,
      Permission.ITINERARIES_MANAGE,
      Permission.MEDIA_MANAGE,
      Permission.BOOKINGS_MANAGE,
      Permission.ENQUIRIES_MANAGE,
      Permission.REVIEWS_MANAGE,
    ],
  },
  {
    code: Role.MARKETING_MANAGER,
    name: 'Marketing Manager',
    description: 'Manages offers, banners and promotional content.',
    isAdmin: true,
    permissions: [
      Permission.DASHBOARD_VIEW,
      Permission.OFFERS_MANAGE,
      Permission.CMS_MANAGE,
      Permission.MEDIA_MANAGE,
      Permission.ENQUIRIES_MANAGE,
      Permission.REVIEWS_MANAGE,
      Permission.OFFERINGS_MANAGE,
    ],
  },
  {
    code: Role.CUSTOMER,
    name: 'Customer',
    description: 'Registered customer of the public website.',
    isAdmin: false,
    permissions: [],
  },
];
