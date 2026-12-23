/**
 * Turns "where did this request go" into the labels the monitoring screens group by:
 * area (public site or admin), module (business area) and service (route pattern).
 */
const API_PREFIX = '/api/v1';

const MODULE_BY_RESOURCE: Record<string, string> = {
  auth: 'Authentication',
  users: 'Account',
  products: 'Products',
  categories: 'Categories',
  destinations: 'Destinations',
  itineraries: 'Itineraries',
  offers: 'Offers',
  bookings: 'Bookings',
  enquiries: 'Enquiries',
  reviews: 'Reviews',
  offerings: 'Events & MICE',
  gallery: 'Gallery',
  media: 'Media',
  cms: 'CMS',
  search: 'Search',
  health: 'Health',
  customers: 'Users',
  staff: 'Users',
  dashboard: 'Dashboard',
  notifications: 'Notifications',
  monitoring: 'Monitoring',
};

export interface RouteLabel {
  area: 'public' | 'admin';
  module: string;
  service: string;
}

export function classifyRoute(mountPath: string | undefined, routePath: string | undefined, matched: boolean): RouteLabel {
  const mount = (mountPath ?? '').startsWith(API_PREFIX) ? (mountPath ?? '').slice(API_PREFIX.length) : mountPath ?? '';
  const route = matched ? (routePath === '/' ? '' : routePath ?? '') : '';
  // A request can fail before a route matches (sign-in required, bad token, unknown URL); it is still
  // attributed to the mount point that rejected it, so those failures show under the right module.
  const service = matched ? `${mount}${route}`.replace(/\/+$/, '') || '/' : mount ? `${mount}/*` : '(no matching route)';

  const segments = `${mount}${route}`.split('/').filter(Boolean);
  const area = segments[0] === 'admin' ? 'admin' : 'public';
  const resource = (area === 'admin' ? segments[1] : segments[0]) ?? '';

  let module = mount || matched ? MODULE_BY_RESOURCE[resource.replace(/^:.*/, '')] ?? (area === 'admin' ? 'Admin' : 'Other') : 'Unmatched';
  // Package reviews are served under /products/:slug/reviews.
  if (matched && /\/reviews(\/|$)/.test(service)) module = 'Reviews';
  return { area, module, service };
}

export type Outcome = 'success' | 'client_error' | 'server_error';

export const outcomeOf = (status: number): Outcome => (status >= 500 ? 'server_error' : status >= 400 ? 'client_error' : 'success');
