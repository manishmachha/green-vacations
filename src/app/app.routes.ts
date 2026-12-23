import { Routes } from '@angular/router';
import { adminGuard, adminGuestGuard, authGuard, guestGuard, permissionGuard } from './core/guards/auth.guards';

const serviceRoutes = (module: 'events' | 'mice' | 'charters', enquiryPath: string): Routes => [
  { path: '', data: { module }, loadComponent: () => import('./features/services/service-landing.component').then((m) => m.ServiceLandingComponent) },
  { path: enquiryPath, data: { module }, loadComponent: () => import('./features/services/service-enquiry.component').then((m) => m.ServiceEnquiryComponent) },
  { path: ':slug', data: { module }, loadComponent: () => import('./features/services/service-detail.component').then((m) => m.ServiceDetailComponent) },
];

const cmsPage = () => import('./features/pages/cms-page.component').then((m) => m.CmsPageComponent);
const productFeed = () => import('./features/feeds/product-feed.component').then((m) => m.ProductFeedComponent);

/** All feature areas are lazy loaded so the first page ships only what it needs. */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/public-layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent) },
      { path: 'holidays', loadComponent: () => import('./features/holidays/holidays.component').then((m) => m.HolidaysComponent) },
      { path: 'packages/:slug', loadComponent: () => import('./features/packages/package-detail.component').then((m) => m.PackageDetailComponent) },
      { path: 'destinations', loadComponent: () => import('./features/destinations/destinations.component').then((m) => m.DestinationsComponent) },
      { path: 'destinations/:slug', loadComponent: () => import('./features/destinations/destination-detail.component').then((m) => m.DestinationDetailComponent) },
      { path: 'events', children: serviceRoutes('events', 'plan') },
      { path: 'mice', children: serviceRoutes('mice', 'proposal') },
      { path: 'charters', children: serviceRoutes('charters', 'enquire') },
      { path: 'plan-my-trip', loadComponent: () => import('./features/plan/plan-trip.component').then((m) => m.PlanTripComponent) },
      { path: 'gallery', loadComponent: () => import('./features/gallery/gallery.component').then((m) => m.GalleryComponent) },
      { path: 'about', loadComponent: () => import('./features/pages/about.component').then((m) => m.AboutComponent) },
      { path: 'contact', loadComponent: () => import('./features/pages/contact.component').then((m) => m.ContactComponent) },
      { path: 'privacy-policy', data: { slug: 'privacy-policy' }, loadComponent: cmsPage },
      { path: 'terms', data: { slug: 'terms' }, loadComponent: cmsPage },
      { path: 'pages/:slug', loadComponent: cmsPage },
      { path: 'offers', loadComponent: () => import('./features/offers/offers.component').then((m) => m.OffersComponent) },
      { path: 'trending', data: { feed: 'trending' }, loadComponent: productFeed },
      { path: 'for-you', data: { feed: 'for-you' }, loadComponent: productFeed },
      { path: 'collections/:slug', loadComponent: () => import('./features/pages/collection.component').then((m) => m.CollectionComponent) },
      { path: 'book/:slug', canActivate: [authGuard], loadComponent: () => import('./features/booking/booking.component').then((m) => m.BookingComponent) },
      {
        path: 'account',
        canActivate: [authGuard],
        loadChildren: () => import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
      },
    ],
  },
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadComponent: () => import('./layout/auth-layout/auth-layout.component').then((m) => m.AuthLayoutComponent),
    loadChildren: () => import('./features/authentication/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'admin/login',
    canActivate: [adminGuestGuard],
    data: { variant: 'admin' },
    loadComponent: () => import('./layout/auth-layout/auth-layout.component').then((m) => m.AuthLayoutComponent),
    loadChildren: () => import('./features/authentication/admin-auth.routes').then((m) => m.ADMIN_AUTH_ROUTES),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    loadComponent: () => import('./layout/public-layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./features/pages/not-found.component').then((m) => m.NotFoundComponent) }],
  },
];

export { permissionGuard };
