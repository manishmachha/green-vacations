import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { BrandComponent } from '../../shared/components/brand.component';
import { IconComponent } from '../../shared/components/icon.component';
import { BANNERS } from '../../shared/utils/imagery';
import { SrcsetPipe } from '../../shared/utils/images';

/** Split-screen frame for sign in, registration and password reset (customer and admin). */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, BrandComponent, IconComponent, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside class="relative isolate hidden overflow-hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img [src]="image" [attr.srcset]="image | srcset" sizes="55vw" alt="" class="absolute inset-0 -z-20 size-full object-cover" />
        <div class="scrim absolute inset-0 -z-10"></div>
        <a routerLink="/" aria-label="Green Vacations home"><app-brand /></a>
        <div class="max-w-md">
          <h2 class="text-5xl leading-[1.1]">{{ admin ? 'Site administration' : 'Your plans, in one place.' }}</h2>
          <p class="mt-4 text-lg text-white/85">{{ admin ? 'Manage packages, content, enquiries and bookings.' : 'Save packages, send booking requests and follow their progress.' }}</p>
        </div>
      </aside>
      <main class="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div class="animate-slide-up mx-auto w-full max-w-md">
          <a routerLink="/" class="mb-8 inline-block text-brand-900 lg:hidden" aria-label="Green Vacations home"><app-brand /></a>
          <a routerLink="/" class="mb-6 flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand-800">
            <app-icon name="chevron-left" class="size-4" /> Back to website
          </a>
          <div class="card p-6 sm:p-8"><router-outlet /></div>
        </div>
      </main>
    </div>
  `,
})
export class AuthLayoutComponent {
  protected readonly admin = inject(ActivatedRoute).snapshot.data['variant'] === 'admin';
  protected readonly image = BANNERS.auth;
}
