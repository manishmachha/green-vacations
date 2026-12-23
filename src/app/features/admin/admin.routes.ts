import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/auth.guards';

/** Admin portal routes. Each area is guarded by the permission that the API also enforces. */
export const ADMIN_ROUTES: Routes = [
  { path: '', title: 'Dashboard | Green Vacations Admin', canActivate: [permissionGuard('dashboard.view')], loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent) },
  {
    path: 'products',
    canActivate: [permissionGuard('products.manage')],
    children: [
      { path: '', title: 'Packages | Green Vacations Admin', loadComponent: () => import('./products/product-list.component').then((m) => m.ProductListComponent) },
      { path: 'new', title: 'New package | Green Vacations Admin', loadComponent: () => import('./products/product-form.component').then((m) => m.ProductFormComponent) },
      { path: ':id', title: 'Edit package | Green Vacations Admin', loadComponent: () => import('./products/product-form.component').then((m) => m.ProductFormComponent) },
    ],
  },
  { path: 'categories', title: 'Categories | Green Vacations Admin', canActivate: [permissionGuard('categories.manage')], loadComponent: () => import('./catalog/category-list.component').then((m) => m.CategoryListComponent) },
  { path: 'destinations', title: 'Destinations | Green Vacations Admin', canActivate: [permissionGuard('destinations.manage')], loadComponent: () => import('./catalog/destination-list.component').then((m) => m.DestinationListComponent) },
  {
    path: 'itineraries',
    canActivate: [permissionGuard('itineraries.manage')],
    children: [
      { path: '', title: 'Itineraries | Green Vacations Admin', loadComponent: () => import('./catalog/itinerary-list.component').then((m) => m.ItineraryListComponent) },
      { path: 'new', title: 'New itinerary | Green Vacations Admin', loadComponent: () => import('./catalog/itinerary-form.component').then((m) => m.ItineraryFormComponent) },
      { path: ':id', title: 'Edit itinerary | Green Vacations Admin', loadComponent: () => import('./catalog/itinerary-form.component').then((m) => m.ItineraryFormComponent) },
    ],
  },
  {
    path: 'offers',
    canActivate: [permissionGuard('offers.manage')],
    children: [
      { path: '', title: 'Offers | Green Vacations Admin', loadComponent: () => import('./offers/offer-list.component').then((m) => m.OfferListComponent) },
      { path: 'new', title: 'New offer | Green Vacations Admin', loadComponent: () => import('./offers/offer-form.component').then((m) => m.OfferFormComponent) },
      { path: ':id', title: 'Edit offer | Green Vacations Admin', loadComponent: () => import('./offers/offer-form.component').then((m) => m.OfferFormComponent) },
    ],
  },
  {
    path: 'cms',
    canActivate: [permissionGuard('cms.manage')],
    loadComponent: () => import('./cms/cms-shell.component').then((m) => m.CmsShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'sections' },
      { path: 'sections', title: 'Home sections | Green Vacations Admin', loadComponent: () => import('./cms/sections.component').then((m) => m.SectionsComponent) },
      { path: 'banners', title: 'Banners | Green Vacations Admin', loadComponent: () => import('./cms/banners.component').then((m) => m.BannersComponent) },
      { path: 'pages', title: 'Pages | Green Vacations Admin', loadComponent: () => import('./cms/page-list.component').then((m) => m.PageListComponent) },
      { path: 'pages/new', title: 'New page | Green Vacations Admin', loadComponent: () => import('./cms/page-form.component').then((m) => m.PageFormComponent) },
      { path: 'pages/:id', title: 'Edit page | Green Vacations Admin', loadComponent: () => import('./cms/page-form.component').then((m) => m.PageFormComponent) },
      { path: 'collections', title: 'Collections | Green Vacations Admin', loadComponent: () => import('./cms/collections.component').then((m) => m.CollectionsComponent) },
      { path: 'menus', title: 'Menus | Green Vacations Admin', loadComponent: () => import('./cms/menus.component').then((m) => m.MenusComponent) },
      { path: 'settings', title: 'Site settings | Green Vacations Admin', loadComponent: () => import('./cms/site-settings.component').then((m) => m.SiteSettingsComponent) },
    ],
  },
  { path: 'offerings', title: 'Services | Green Vacations Admin', canActivate: [permissionGuard('offerings.manage')], loadComponent: () => import('./offerings/offerings.component').then((m) => m.AdminOfferingsComponent) },
  { path: 'inbox', title: 'Enquiries | Green Vacations Admin', canActivate: [permissionGuard('enquiries.manage')], loadComponent: () => import('./engagement/inbox.component').then((m) => m.InboxComponent) },
  { path: 'bookings', title: 'Bookings | Green Vacations Admin', canActivate: [permissionGuard('bookings.manage')], loadComponent: () => import('./engagement/bookings.component').then((m) => m.AdminBookingsComponent) },
  { path: 'reviews', title: 'Reviews | Green Vacations Admin', canActivate: [permissionGuard('reviews.manage')], loadComponent: () => import('./engagement/reviews.component').then((m) => m.AdminReviewsComponent) },
  { path: 'gallery', title: 'Gallery | Green Vacations Admin', canActivate: [permissionGuard('media.manage')], loadComponent: () => import('./gallery/gallery-admin.component').then((m) => m.GalleryAdminComponent) },
  { path: 'mail', title: 'Email delivery | Green Vacations Admin', canActivate: [permissionGuard('admins.manage')], loadComponent: () => import('./settings/mail-delivery.component').then((m) => m.MailDeliveryComponent) },
  { path: 'media', title: 'Media | Green Vacations Admin', canActivate: [permissionGuard('media.manage')], loadComponent: () => import('./media/media-library.component').then((m) => m.MediaLibraryComponent) },
  { path: 'customers', title: 'Customers | Green Vacations Admin', canActivate: [permissionGuard('users.manage')], loadComponent: () => import('./users/customer-list.component').then((m) => m.CustomerListComponent) },
  { path: 'monitoring', title: 'System monitoring | Green Vacations Admin', canActivate: [permissionGuard('monitoring.view')], loadComponent: () => import('./monitoring/monitoring.component').then((m) => m.AdminMonitoringComponent) },
  { path: 'email-settings', title: 'Email notifications | Green Vacations Admin', canActivate: [permissionGuard('admins.manage')], loadComponent: () => import('./settings/email-settings.component').then((m) => m.EmailSettingsComponent) },
  { path: 'staff', title: 'Staff & roles | Green Vacations Admin', canActivate: [permissionGuard('admins.manage')], loadComponent: () => import('./users/staff-list.component').then((m) => m.StaffListComponent) },
  { path: 'forbidden', title: 'No access | Green Vacations Admin', loadComponent: () => import('./dashboard/forbidden.component').then((m) => m.ForbiddenComponent) },
  { path: '**', redirectTo: '' },
];
