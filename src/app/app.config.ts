import { ViewportScroller } from '@angular/common';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withRouterConfig, withViewTransitions } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { authInterceptor, errorInterceptor, loadingInterceptor } from './core/interceptors/http.interceptors';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions(),
      // Clicking an in-page link a second time scrolls there again.
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
    ),
    // Keep anchored sections clear of the sticky header.
    provideAppInitializer(() => inject(ViewportScroller).setOffset([0, 88])),
    // Order matters: auth header first, loading around the call, error handling last (closest to the response).
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, loadingInterceptor, errorInterceptor])),
    // Validate a stored token before the first navigation so guards see the real session.
    provideAppInitializer(() => inject(AuthService).restoreSession()),
  ],
};
