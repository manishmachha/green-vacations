import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionCode } from '../../core/models/user.models';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { AccountService } from '../../core/services/catalog.service';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { IconComponent } from '../../shared/components/icon.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

interface NavItem {
  label: string;
  link: string;
  icon: string;
  /** Any one of these permissions makes the entry visible. */
  permissions: PermissionCode[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

/** One portal for every module: the sidebar groups screens by what they manage. */
const NAV_GROUPS: NavGroup[] = [
  { title: 'Overview', items: [{ label: 'Dashboard', link: '/admin', icon: 'chart', permissions: ['dashboard.view'] }] },
  {
    title: 'Requests',
    items: [
      { label: 'Enquiries', link: '/admin/inbox', icon: 'mail', permissions: ['enquiries.manage'] },
      { label: 'Booking requests', link: '/admin/bookings', icon: 'calendar', permissions: ['bookings.manage'] },
      { label: 'Reviews', link: '/admin/reviews', icon: 'star', permissions: ['reviews.manage'] },
    ],
  },
  {
    title: 'Holidays',
    items: [
      { label: 'Destinations', link: '/admin/destinations', icon: 'map-pin', permissions: ['destinations.manage'] },
      { label: 'Packages', link: '/admin/products', icon: 'cube', permissions: ['products.manage'] },
      { label: 'Itineraries', link: '/admin/itineraries', icon: 'map', permissions: ['itineraries.manage'] },
      { label: 'Categories', link: '/admin/categories', icon: 'tag', permissions: ['categories.manage'] },
      { label: 'Offers', link: '/admin/offers', icon: 'gift', permissions: ['offers.manage'] },
    ],
  },
  {
    title: 'Website',
    items: [
      { label: 'Events, MICE, Charters', link: '/admin/offerings', icon: 'sparkles', permissions: ['offerings.manage'] },
      { label: 'Content & settings', link: '/admin/cms', icon: 'document', permissions: ['cms.manage'] },
      { label: 'Gallery', link: '/admin/gallery', icon: 'photo', permissions: ['media.manage'] },
      { label: 'Media files', link: '/admin/media', icon: 'document', permissions: ['media.manage'] },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Email delivery', link: '/admin/mail', icon: 'mail', permissions: ['admins.manage'] },
      { label: 'Error alerts', link: '/admin/email-settings', icon: 'shield', permissions: ['admins.manage'] },
      { label: 'System monitoring', link: '/admin/monitoring', icon: 'shield', permissions: ['monitoring.view'] },
      { label: 'Customers', link: '/admin/customers', icon: 'users', permissions: ['users.manage'] },
      { label: 'Staff & roles', link: '/admin/staff', icon: 'lock', permissions: ['admins.manage'] },
    ],
  },
];

@Component({
  selector: 'app-admin-layout',
  imports: [ReactiveFormsModule, RouterOutlet, RouterLink, RouterLinkActive, IconComponent, ModalComponent, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-canvas lg:grid lg:grid-cols-[16rem_1fr]">
      @if (menuOpen()) {
        <div class="fixed inset-0 z-30 animate-fade-in bg-slate-900/40 lg:hidden" (click)="menuOpen.set(false)"></div>
      }
      <aside class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col bg-brand-900 text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0"
             [class.translate-x-0]="menuOpen()" aria-label="Admin navigation">
        <div class="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <img src="brand/mark.svg" alt="" width="32" height="32" class="size-8" />
          <span class="font-display text-lg whitespace-nowrap">Green Vacations</span>
          <span class="ml-auto rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase">Admin</span>
        </div>
        <nav class="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3">
          @for (group of visibleGroups(); track group.title) {
            <div>
              <p class="mb-1 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40 uppercase">{{ group.title }}</p>
              <div class="space-y-0.5">
                @for (item of group.items; track item.link) {
                  <a [routerLink]="item.link" routerLinkActive="!bg-white/15 !text-white" [routerLinkActiveOptions]="{ exact: item.link === '/admin' }"
                     class="flex items-center gap-3 px-3 py-2 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white">
                    <app-icon [name]="item.icon" class="size-5" /> {{ item.label }}
                  </a>
                }
              </div>
            </div>
          }
        </nav>
        <div class="border-t border-white/10 p-3">
          <a routerLink="/" class="flex items-center gap-3 px-3 py-2.5 text-sm text-white/70 transition hover:bg-white/10 hover:text-white">
            <app-icon name="globe" class="size-5" /> View website
          </a>
        </div>
      </aside>

      <div class="flex min-w-0 flex-col">
        <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <button type="button" class="btn-icon -ml-2 lg:hidden" aria-label="Open navigation" (click)="menuOpen.set(true)"><app-icon name="menu" class="size-6" /></button>
          <div class="ml-auto flex items-center gap-3">
            <div class="hidden text-right sm:block">
              <p class="text-sm font-semibold leading-tight">{{ auth.user()?.firstName }} {{ auth.user()?.lastName }}</p>
              <p class="text-xs text-muted">{{ auth.user()?.role?.name }}</p>
            </div>
            <button type="button" class="btn-ghost btn-sm" (click)="openPassword()"><app-icon name="lock" class="size-4" /> <span class="hidden sm:inline">Change password</span></button>
            <button type="button" class="btn-secondary btn-sm" (click)="signOut()"><app-icon name="logout" class="size-4" /> Sign out</button>
          </div>
        </header>
        <main class="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><router-outlet /></main>
      </div>
      <app-modal [open]="passwordOpen()" title="Change password" size="sm" [dismissible]="!savingPassword()" (closed)="passwordOpen.set(false)">
        <form id="admin-password-form" class="space-y-4" [formGroup]="passwordForm" (ngSubmit)="changePassword()" novalidate>
          <app-form-field label="Current password" for="ap-current" [control]="passwordForm.controls.currentPassword"><input id="ap-current" class="input" type="password" autocomplete="current-password" formControlName="currentPassword" /></app-form-field>
          <app-form-field label="New password" for="ap-new" hint="At least 8 characters with a letter and a number." [control]="passwordForm.controls.newPassword"><input id="ap-new" class="input" type="password" autocomplete="new-password" formControlName="newPassword" /></app-form-field>
        </form>
        <div modal-footer class="contents">
          <button type="button" class="btn-secondary" [disabled]="savingPassword()" (click)="passwordOpen.set(false)">Cancel</button>
          <button type="submit" form="admin-password-form" class="btn-primary" [disabled]="savingPassword()">@if (savingPassword()) { <app-spinner /> } Update password</button>
        </div>
      </app-modal>
    </div>
  `,
})
export class AdminLayoutComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);
  protected readonly menuOpen = signal(false);
  protected readonly passwordOpen = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordForm = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
  });

  protected readonly visibleGroups = computed(() =>
    NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => item.permissions.some((p) => this.auth.permissions().includes(p))) })).filter((group) => group.items.length > 0),
  );

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.menuOpen.set(false));
  }

  protected openPassword(): void {
    this.passwordForm.reset();
    this.passwordOpen.set(true);
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.account.changePassword(currentPassword, newPassword).pipe(finalize(() => this.savingPassword.set(false))).subscribe({
      next: () => {
        this.passwordOpen.set(false);
        this.toast.success('Password updated.');
      },
      error: (error: ApiError) => {
        if (error.code === 'INVALID_CREDENTIALS') {
          this.passwordForm.controls.currentPassword.setErrors({ server: 'Current password is incorrect.' });
          this.passwordForm.controls.currentPassword.markAsTouched();
        } else if (!applyServerErrors(this.passwordForm, error)) {
          this.toast.error(error.message);
        }
      },
    });
  }

  protected signOut(): void {
    this.auth.signOut('/admin/login');
  }
}
