import { Routes } from '@angular/router';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./account-shell.component').then((m) => m.AccountShellComponent),
    children: [
      { path: '', title: 'My account | Green Vacations', loadComponent: () => import('./overview.component').then((m) => m.OverviewComponent) },
      { path: 'profile', title: 'Profile | Green Vacations', loadComponent: () => import('./profile.component').then((m) => m.ProfileComponent) },
      { path: 'bookings', title: 'My bookings | Green Vacations', loadComponent: () => import('./bookings.component').then((m) => m.BookingsComponent) },
      { path: 'bookings/:reference', title: 'Booking | Green Vacations', loadComponent: () => import('./bookings.component').then((m) => m.BookingDetailComponent) },
      { path: 'saved', title: 'Saved packages | Green Vacations', loadComponent: () => import('./saved.component').then((m) => m.SavedComponent) },
      { path: 'history', title: 'History | Green Vacations', loadComponent: () => import('./history.component').then((m) => m.HistoryComponent) },
      { path: 'settings', title: 'Settings | Green Vacations', loadComponent: () => import('./settings.component').then((m) => m.SettingsComponent) },
    ],
  },
];
