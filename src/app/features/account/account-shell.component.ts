import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TabNavComponent, TabLink } from '../../shared/components/navigation.components';

/** Frame for all "My account" pages: greeting plus tab navigation. */
@Component({
  selector: 'app-account-shell',
  imports: [RouterOutlet, TabNavComponent, PageHeroComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero eyebrow="My account" [title]="'Hello, ' + (auth.user()?.firstName ?? 'traveller')" subtitle="Your booking requests, saved packages and details." />
    <div class="container-page pb-12 sm:pb-16">
      <app-tab-nav [tabs]="tabs" />
      <div class="pt-8"><router-outlet /></div>
    </div>
  `,
})
export class AccountShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly tabs: TabLink[] = [
    { label: 'Overview', link: '/account', icon: 'home', exact: true },
    { label: 'Bookings', link: '/account/bookings', icon: 'calendar' },
    { label: 'Saved', link: '/account/saved', icon: 'heart' },
    { label: 'History', link: '/account/history', icon: 'clock' },
    { label: 'Profile', link: '/account/profile', icon: 'user' },
    { label: 'Settings', link: '/account/settings', icon: 'sliders' },
  ];
}
