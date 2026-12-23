import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { Booking } from '../../core/models/engage.models';
import { EngagementService } from '../../core/services/engagement.service';
import { StatusBadgeComponent } from '../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { IconComponent } from '../../shared/components/icon.component';
import { SiteConfigService } from '../../core/services/site-config.service';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { ConfirmService } from '../../shared/services/confirm.service';
import { ToastService } from '../../shared/services/toast.service';

@Component({
  selector: 'app-bookings',
  imports: [DatePipe, RouterLink, MoneyPipe, StatusBadgeComponent, EmptyStateComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="space-y-4">@for (_ of [1, 2]; track $index) { <app-skeleton class="h-36 w-full " /> }</div>
    } @else if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (items().length === 0) {
      <app-empty-state icon="calendar" title="No bookings yet" message="Find a trip you love and send a booking request in a minute."><a routerLink="/holidays" class="btn-primary">Browse holidays</a></app-empty-state>
    } @else {
      <ul class="space-y-4">
        @for (b of items(); track b.id) {
          <li>
            <a [routerLink]="['/account/bookings', b.reference]" class="card card-hover flex flex-col gap-4 overflow-hidden sm:flex-row">
              <div class="aspect-[16/9] bg-slate-100 sm:aspect-auto sm:w-56">@if (b.heroImageUrl) { <img [src]="b.heroImageUrl" alt="" loading="lazy" class="size-full object-cover" /> }</div>
              <div class="flex flex-1 flex-col justify-center gap-1.5 p-5 sm:pl-1">
                <div class="flex flex-wrap items-center gap-2"><span class="font-mono text-xs font-semibold tracking-wider text-muted">{{ b.reference }}</span><app-status-badge [status]="b.status" /></div>
                <h3 class="text-xl text-brand-900">{{ b.productTitle }}</h3>
                <p class="text-sm text-slate-600">{{ b.destinationName }} · {{ b.travelDate | date: 'mediumDate' }} · {{ b.travellers }} {{ b.travellers === 1 ? 'traveller' : 'travellers' }}</p>
                <p class="text-sm"><span class="text-muted">Estimated total </span><span class="font-semibold text-brand-700">@if (config.showPrices() && b.totalPrice != null) { {{ b.totalPrice | money }} } @else { To be quoted }</span></p>
              </div>
            </a>
          </li>
        }
      </ul>
    }
  `,
})
export class BookingsComponent {
  protected readonly config = inject(SiteConfigService);
  private readonly engagement = inject(EngagementService);
  protected readonly items = signal<Booking[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.engagement.myBookings().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}

/** One booking, shown as a confirmation page right after a request is made. */
@Component({
  selector: 'app-booking-detail',
  imports: [DatePipe, RouterLink, IconComponent, MoneyPipe, StatusBadgeComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-skeleton class="h-96 w-full " />
    } @else if (error(); as err) {
      <app-error-state [title]="err.status === 404 ? 'Booking not found' : 'We couldn’t load this booking'" [message]="err.message" (retry)="load()" />
    } @else if (booking(); as b) {
      @if (justCreated()) {
        <div class="animate-pop-in mb-6 bg-brand-800 p-6 text-white sm:p-8" role="status">
          <app-icon name="check-circle" class="size-8 text-brass-300" />
          <h2 class="mt-3 text-3xl">Booking request received</h2>
          <p class="mt-2 max-w-xl text-white/85">Your reference is <strong class="font-mono tracking-wider">{{ b.reference }}</strong>. Our team will contact you at <strong>{{ b.contactEmail }}</strong> to confirm availability and share payment details. Nothing has been charged.</p>
        </div>
      }
      <div class="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <section class="card overflow-hidden">
          @if (b.heroImageUrl) { <img [src]="b.heroImageUrl" [alt]="b.productTitle" class="aspect-[21/9] w-full object-cover" /> }
          <div class="space-y-6 p-5 sm:p-7">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div><p class="font-mono text-xs font-semibold tracking-wider text-muted">{{ b.reference }}</p>
                <h2 class="mt-1 text-2xl text-brand-900">{{ b.productTitle }}</h2>
                <p class="mt-1 flex items-center gap-1.5 text-sm text-muted"><app-icon name="map-pin" class="size-4" /> {{ b.destinationName }}</p></div>
              <app-status-badge [status]="b.status" />
            </div>
            <dl class="grid gap-5 sm:grid-cols-2">
              <div><dt class="text-xs text-muted">Travel date</dt><dd class="font-medium">{{ b.travelDate | date: 'fullDate' }}</dd></div>
              <div><dt class="text-xs text-muted">Travellers</dt><dd class="font-medium">{{ b.travellers }}@if (b.adults != null) { ({{ b.adults }} adults, {{ b.children ?? 0 }} children) }</dd></div>
              @if (b.travellerNames?.length) { <div class="sm:col-span-2"><dt class="text-xs text-muted">Also travelling</dt><dd class="font-medium">{{ b.travellerNames!.join(', ') }}</dd></div> }
              <div><dt class="text-xs text-muted">Lead traveller</dt><dd class="font-medium">{{ b.contactName }}</dd></div>
              <div><dt class="text-xs text-muted">Contact</dt><dd class="font-medium break-all">{{ b.contactEmail }}<br />{{ b.contactPhone }}</dd></div>
              @if (b.specialRequests) { <div class="sm:col-span-2"><dt class="text-xs text-muted">Special requests</dt><dd class="font-medium">{{ b.specialRequests }}</dd></div> }
            </dl>
            @if (b.adminNotes) { <div class="rounded-xl bg-brand-50 p-4 text-sm text-brand-900"><p class="font-semibold">Note from our team</p><p class="mt-1">{{ b.adminNotes }}</p></div> }
          </div>
        </section>
        <aside class="card space-y-4 p-5 sm:p-6">
          <dl class="space-y-2.5 text-sm">
            <div class="flex justify-between"><dt class="text-muted">Price per person</dt><dd class="font-medium">@if (config.showPrices() && b.pricePerPerson != null) { {{ b.pricePerPerson | money }} } @else { On request }</dd></div>
            <div class="flex justify-between"><dt class="text-muted">Travellers</dt><dd class="font-medium">× {{ b.travellers }}</dd></div>
            <div class="flex justify-between border-t border-line pt-3"><dt class="font-semibold">Estimated total</dt><dd class="font-display text-2xl font-semibold text-brand-700">@if (config.showPrices() && b.totalPrice != null) { {{ b.totalPrice | money }} } @else { On request }</dd></div>
          </dl>
          <p class="text-xs text-muted">Requested on {{ b.createdAt | date: 'medium' }}</p>
          <a [routerLink]="['/packages', b.productSlug]" class="btn-secondary w-full">View package</a>
          @if (b.status === 'requested' || b.status === 'under_review' || b.status === 'confirmed') {
            <button type="button" class="btn-ghost w-full text-red-600" [disabled]="cancelling()" (click)="cancel()">Cancel booking</button>
          }
          <a routerLink="/contact" class="block text-center text-sm font-medium text-brand-700 hover:underline">Need help with this booking?</a>
        </aside>
      </div>
    }
  `,
})
export class BookingDetailComponent {
  protected readonly config = inject(SiteConfigService);
  private readonly engagement = inject(EngagementService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  readonly reference = input.required<string>();
  readonly created = input<string>();
  protected readonly justCreated = computed(() => this.created() === '1');
  protected readonly booking = signal<Booking | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly cancelling = signal(false);

  constructor() {
    effect(() => {
      const reference = this.reference();
      untracked(() => this.load(reference));
    });
  }

  protected load(reference = this.reference()): void {
    this.loading.set(true);
    this.error.set(null);
    this.engagement.booking(reference).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected async cancel(): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Cancel this booking?', message: 'Your request will be cancelled. You can always make a new booking request later.', confirmLabel: 'Cancel booking', danger: true });
    if (!ok) return;
    this.cancelling.set(true);
    this.engagement.cancelBooking(this.reference()).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.cancelling.set(false);
        this.toast.success('Booking cancelled.');
      },
      error: (error: ApiError) => {
        this.cancelling.set(false);
        this.toast.error(error.message);
      },
    });
  }
}
