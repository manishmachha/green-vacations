import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { LoadingService } from './core/services/loading.service';
import { ConfirmDialogComponent, ToastContainerComponent } from './shared/components/overlays.components';
import { FavoritesService } from './shared/services/favorites.service';

/** Application shell: global progress bar, toasts, confirm dialog and the routed page. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastContainerComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading.isLoading()) {
      <div class="fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden bg-brand-100" role="progressbar" aria-label="Loading">
        <div class="h-full w-1/3 animate-[progress_1.1s_ease-in-out_infinite] bg-brand-600"></div>
      </div>
    }
    <router-outlet />
    <app-toast-container />
    <app-confirm-dialog />
  `,
  styles: `
    @keyframes progress { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
  `,
})
export class App {
  protected readonly loading = inject(LoadingService);
  private readonly auth = inject(AuthService);
  private readonly favorites = inject(FavoritesService);

  constructor() {
    // Saved packages follow the signed-in customer.
    effect(() => {
      this.auth.user();
      untracked(() => this.favorites.load().subscribe({ error: () => undefined }));
    });
  }
}
