import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Sign in | Green Vacations', loadComponent: () => import('./login.component').then((m) => m.LoginComponent) },
  { path: 'register', title: 'Create account | Green Vacations', loadComponent: () => import('./register.component').then((m) => m.RegisterComponent) },
  { path: 'forgot-password', title: 'Forgot password | Green Vacations', loadComponent: () => import('./forgot-password.component').then((m) => m.ForgotPasswordComponent) },
  { path: 'reset-password', title: 'Reset password | Green Vacations', loadComponent: () => import('./reset-password.component').then((m) => m.ResetPasswordComponent) },
];
