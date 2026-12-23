import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { DashboardData } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';

interface StatCard {
  label: string;
  value: number;
  icon: string;
  tone: string;
  link: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, IconComponent, MoneyPipe, PageHeaderComponent, StatusBadgeComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Dashboard" [subtitle]="'Welcome back, ' + (auth.user()?.firstName ?? '') + '. Here’s what’s happening across Green Vacations.'" />

    @if (loading()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">@for (_ of [1, 2, 3, 4]; track $index) { <app-skeleton class="h-28 w-full " /> }</div>
      <div class="mt-6 grid grid-cols-1 gap-6 *:min-w-0 lg:grid-cols-2"><app-skeleton class="h-72 w-full " /><app-skeleton class="h-72 w-full " /></div>
    } @else if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (data(); as d) {
      <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (m of modules(); track m.key) {
          <a routerLink="/admin/inbox" class="card card-hover flex items-center justify-between gap-3 border-t-2 !border-t-brand-600 p-5">
            <div><p class="font-semibold">{{ m.label }}</p><p class="text-xs text-muted">New enquiries</p></div>
            <p class="text-3xl font-semibold tabular-nums">{{ m.newEnquiries }}</p>
          </a>
        }
      </div>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (stat of stats(); track stat.label) {
          <a [routerLink]="stat.link" class="card card-hover flex items-center gap-4 p-5">
            <span class="grid size-12 shrink-0 place-items-center " [class]="stat.tone"><app-icon [name]="stat.icon" class="size-6" /></span>
            <div><p class="text-2xl font-semibold">{{ stat.value }}</p><p class="text-sm text-muted">{{ stat.label }}</p></div>
          </a>
        }
      </div>

      <div class="mt-6 grid grid-cols-1 gap-6 *:min-w-0 lg:grid-cols-2">
        <section class="card p-5">
          <h2 class="font-sans text-lg font-semibold">Recent administrative activity</h2>
          @if (d.recentActivity.length) {
            <ul class="mt-4 divide-y divide-line">
              @for (item of d.recentActivity; track item.id) {
                <li class="flex items-start justify-between gap-3 py-3 text-sm">
                  <div><p>{{ item.summary }}</p><p class="text-xs text-muted">{{ item.adminName ?? 'System' }}</p></div>
                  <time class="shrink-0 text-xs text-muted" [attr.datetime]="item.createdAt">{{ item.createdAt | date: 'MMM d, h:mm a' }}</time>
                </li>
              }
            </ul>
          } @else { <p class="mt-4 text-sm text-muted">No administrative changes recorded yet.</p> }
        </section>

        <section class="card p-5">
          <h2 class="font-sans text-lg font-semibold">Trending packages</h2>
          @if (d.trendingProducts.length) {
            <ul class="mt-4 divide-y divide-line">
              @for (p of d.trendingProducts; track p.id) {
                <li class="flex items-center gap-3 py-3">
                  @if (p.heroImageUrl) { <img [src]="p.heroImageUrl" alt="" class="size-12 rounded-lg object-cover" loading="lazy" /> }
                  <div class="min-w-0 flex-1"><p class="truncate text-sm font-medium">{{ p.title }}</p><p class="text-xs text-muted">{{ p.destinationName }}</p></div>
                  <span class="text-sm font-semibold text-brand-700">{{ p.finalPrice | money }}</span>
                </li>
              }
            </ul>
          } @else { <p class="mt-4 text-sm text-muted">Mark packages as trending to feature them here.</p> }
        </section>

        <section class="card p-5 lg:col-span-2">
          <div class="flex items-center justify-between"><h2 class="font-sans text-lg font-semibold">Recently registered customers</h2>
            @if (auth.hasPermission('users.manage')) { <a routerLink="/admin/customers" class="text-sm font-medium text-brand-700 hover:underline">View all</a> }</div>
          @if (d.recentCustomers.length) {
            <div class="table-wrap mt-4 !shadow-none">
              <table class="table-base">
                <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Status</th></tr></thead>
                <tbody>
                  @for (u of d.recentCustomers; track u.id) {
                    <tr><td class="font-medium">{{ u.firstName }} {{ u.lastName }}</td><td class="text-slate-600">{{ u.email }}</td><td class="text-slate-600">{{ u.createdAt | date: 'mediumDate' }}</td><td><app-status-badge [status]="u.isActive ? 'active' : 'inactive'" /></td></tr>
                  }
                </tbody>
              </table>
            </div>
          } @else { <p class="mt-4 text-sm text-muted">No customers have registered yet.</p> }
        </section>
      </div>
    }
  `,
})
export class DashboardComponent {
  private readonly admin = inject(AdminApiService);
  protected readonly auth = inject(AuthService);

  protected readonly data = signal<DashboardData | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  /** New enquiries for each service line, side by side. */
  protected readonly modules = computed(() => {
    const counts = this.data()?.totals.newEnquiriesByModule ?? { holidays: 0, events: 0, mice: 0, charters: 0 };
    return [
      { key: 'holidays', label: 'Holidays and general', newEnquiries: counts.holidays },
      { key: 'events', label: 'Events', newEnquiries: counts.events },
      { key: 'mice', label: 'MICE', newEnquiries: counts.mice },
      { key: 'charters', label: 'Charters', newEnquiries: counts.charters },
    ];
  });

  protected readonly stats = computed<StatCard[]>(() => {
    const totals = this.data()?.totals;
    if (!totals) return [];
    return [
      { label: 'Total packages', value: totals.products, icon: 'cube', tone: 'bg-brand-50 text-brand-600', link: '/admin/products' },
      { label: 'Published', value: totals.publishedProducts, icon: 'check-circle', tone: 'bg-emerald-50 text-emerald-600', link: '/admin/products' },
      { label: 'Drafts', value: totals.draftProducts, icon: 'pencil', tone: 'bg-amber-50 text-amber-600', link: '/admin/products' },
      { label: 'New enquiries', value: totals.newEnquiries, icon: 'mail', tone: 'bg-orange-50 text-orange-600', link: '/admin/inbox' },
      { label: 'Booking requests to review', value: totals.pendingBookings, icon: 'calendar', tone: 'bg-indigo-50 text-indigo-600', link: '/admin/bookings' },
      { label: 'Customers', value: totals.customers, icon: 'users', tone: 'bg-sky-50 text-sky-600', link: '/admin/customers' },
      { label: 'Active offers', value: totals.activeOffers, icon: 'gift', tone: 'bg-rose-50 text-rose-600', link: '/admin/offers' },
      { label: 'Destinations', value: totals.destinations, icon: 'map-pin', tone: 'bg-violet-50 text-violet-600', link: '/admin/destinations' },
      { label: 'Media files', value: totals.mediaFiles, icon: 'photo', tone: 'bg-slate-100 text-slate-600', link: '/admin/media' },
    ];
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.dashboard().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
