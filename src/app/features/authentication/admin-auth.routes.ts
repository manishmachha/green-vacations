import { Routes } from '@angular/router';

export const ADMIN_AUTH_ROUTES: Routes = [
  { path: '', title: 'Admin sign in | Green Vacations', loadComponent: () => import('./login.component').then((m) => m.LoginComponent), data: { variant: 'admin' } },
];
