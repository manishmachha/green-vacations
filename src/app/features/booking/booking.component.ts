import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, map, startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { ProductDetail } from '../../core/models/catalog.models';
import { CatalogService } from '../../core/services/catalog.service';
import { EngagementService } from '../../core/services/engagement.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../shared/components/feedback.components';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { BreadcrumbsComponent } from '../../shared/components/navigation.components';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

const MAX_PER_GROUP = 20;

/** Booking request: date, travellers and contact details. It is a request, never an instant booking. */
@Component({
  selector: 'app-booking',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, MoneyPipe, BreadcrumbsComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-body">
      @if (loading()) {
        <app-skeleton class="h-6 w-64" />
        <div class="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]"><app-skeleton class="h-[32rem] w-full" /><app-skeleton class="h-80 w-full" /></div>
      } @else if (error(); as err) {
        <app-error-state [title]="err.status === 404 ? 'Package not found' : 'We couldn’t load this package'" [message]="err.message" (retry)="load()" />
      } @else if (product(); as p) {
        <app-breadcrumbs [items]="[{ label: 'Holidays', link: '/holidays' }, { label: p.title, link: ['/packages', p.slug] }, { label: 'Request booking' }]" />
        <h1 class="mt-5 text-3xl text-brand-900 sm:text-4xl">Request your booking</h1>
        <p class="lead mt-2 max-w-2xl">This sends a request, not a confirmed booking. Our team checks availability and replies with the final price. Nothing is charged here.</p>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
          <div class="space-y-6">
            <fieldset class="card space-y-5 p-5 sm:p-7">
              <legend class="title-sub float-left w-full">Trip</legend>
              <div class="grid clear-left gap-5 sm:grid-cols-3">
                <app-form-field label="Travel date" for="bk-date" [required]="true" [control]="form.controls.travelDate"><input id="bk-date" class="input" type="date" [min]="minDate" formControlName="travelDate" /></app-form-field>
                <app-form-field label="Adults" for="bk-adults" [required]="true" [control]="form.controls.adults"><input id="bk-adults" class="input" type="number" inputmode="numeric" min="1" [max]="max" formControlName="adults" /></app-form-field>
                <app-form-field label="Children" for="bk-children" [control]="form.controls.children"><input id="bk-children" class="input" type="number" inputmode="numeric" min="0" [max]="max" formControlName="children" /></app-form-field>
              </div>
            </fieldset>

            <fieldset class="card space-y-5 p-5 sm:p-7">
              <legend class="title-sub float-left w-full">Your details</legend>
              <div class="grid clear-left gap-5 sm:grid-cols-2">
                <app-form-field label="Full name" for="bk-name" [required]="true" [control]="form.controls.contactName"><input id="bk-name" class="input" formControlName="contactName" autocomplete="name" /></app-form-field>
                <app-form-field label="Phone" for="bk-phone" [required]="true" hint="Include your country code." [control]="form.controls.contactPhone"><input id="bk-phone" class="input" type="tel" formControlName="contactPhone" autocomplete="tel" /></app-form-field>
              </div>
              <app-form-field label="Email" for="bk-email" [required]="true" [control]="form.controls.contactEmail"><input id="bk-email" class="input" type="email" formControlName="contactEmail" autocomplete="email" /></app-form-field>
            </fieldset>

            <fieldset class="card space-y-4 p-5 sm:p-7">
              <legend class="title-sub float-left w-full">Other travellers</legend>
              <p class="clear-left text-sm text-muted">Optional for now. Names as they appear on passports or ID help us check fares.</p>
              <div class="grid gap-3 sm:grid-cols-2" formArrayName="travellerNames">
                @for (control of names.controls; track control; let i = $index) {
                  <label class="block"><span class="sr-only">Traveller {{ i + 2 }} name</span><input class="input" [formControlName]="i" [placeholder]="'Traveller ' + (i + 2) + ' name'" maxlength="120" /></label>
                } @empty {
                  <p class="text-sm text-muted">You are the only traveller.</p>
                }
              </div>
              <app-form-field label="Special requests" for="bk-req" hint="Dietary needs, celebrations, accessibility" [control]="form.controls.specialRequests"><textarea id="bk-req" class="input" formControlName="specialRequests" maxlength="2000"></textarea></app-form-field>
            </fieldset>
            @if (formError()) { <p class="border-l-2 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">{{ formError() }}</p> }
          </div>

          <aside class="card overflow-hidden lg:sticky lg:top-24">
            @if (p.heroImageUrl) { <img [src]="p.heroImageUrl" [alt]="p.title" class="aspect-[16/9] w-full object-cover" /> }
            <div class="space-y-4 p-5">
              <div>
                <h2 class="text-xl leading-snug text-brand-900">{{ p.title }}</h2>
                <p class="mt-1 text-sm text-muted">{{ p.destinationName }} · {{ p.durationNights }} nights, {{ p.durationDays }} days</p>
              </div>
              <dl class="space-y-2 border-t border-line pt-4 text-sm">
                <div class="flex justify-between gap-3"><dt class="text-muted">Travellers</dt><dd class="font-semibold">{{ travellers() }}</dd></div>
                @if (config.showPrices()) {
                  <div class="flex justify-between gap-3"><dt class="text-muted">Per person</dt><dd class="font-semibold">{{ p.finalPrice | money }}</dd></div>
                  <div class="flex items-baseline justify-between gap-3 border-t border-line pt-3"><dt class="font-semibold">Indicative total</dt><dd class="font-display text-2xl text-brand-900">{{ p.finalPrice * travellers() | money }}</dd></div>
                } @else {
                  <div class="flex justify-between gap-3"><dt class="text-muted">Price</dt><dd class="font-semibold">Quoted on request</dd></div>
                }
              </dl>
              <button type="submit" class="btn-primary w-full" [disabled]="submitting()">@if (submitting()) { <app-spinner /> } Send booking request</button>
              <p class="text-xs text-muted">By sending this you agree to our <a routerLink="/terms" class="underline">terms</a> and <a routerLink="/privacy-policy" class="underline">privacy policy</a>.</p>
            </div>
          </aside>
        </form>
      }
    </div>
  `,
})
export class BookingComponent {
  protected readonly config = inject(SiteConfigService);
  private readonly catalog = inject(CatalogService);
  private readonly engagement = inject(EngagementService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly meta = inject(PageMetaService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly slug = input.required<string>();
  protected readonly max = MAX_PER_GROUP;
  protected readonly minDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  protected readonly product = signal<ProductDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    travelDate: ['', Validators.required],
    adults: [2, [Validators.required, Validators.min(1), Validators.max(MAX_PER_GROUP)]],
    children: [0, [Validators.min(0), Validators.max(MAX_PER_GROUP)]],
    contactName: [this.auth.user() ? `${this.auth.user()!.firstName} ${this.auth.user()!.lastName}` : '', [Validators.required, Validators.minLength(2)]],
    contactPhone: [this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,30}$/)]],
    contactEmail: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]],
    travellerNames: this.fb.array<string>(['']),
    specialRequests: [''],
  });

  protected get names(): FormArray {
    return this.form.controls.travellerNames;
  }

  protected readonly travellers = toSignal(
    this.form.valueChanges.pipe(startWith(null), map(() => (Number(this.form.controls.adults.value) || 0) + (Number(this.form.controls.children.value) || 0))),
    { requireSync: true },
  );

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
    // One name field for each traveller besides the lead.
    effect(() => {
      const extra = Math.min(MAX_PER_GROUP * 2, Math.max(0, this.travellers() - 1));
      untracked(() => {
        while (this.names.length < extra) this.names.push(this.fb.control(''), { emitEvent: false });
        while (this.names.length > extra) this.names.removeAt(this.names.length - 1, { emitEvent: false });
      });
    });
  }

  protected load(slug = this.slug()): void {
    this.loading.set(true);
    this.error.set(null);
    this.catalog.product(slug).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loading.set(false);
        this.meta.set(`Request booking: ${product.title}`);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    const product = this.product();
    if (!product) return;
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please complete the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    this.submitting.set(true);
    this.engagement
      .createBooking({
        productId: product.id,
        travelDate: v.travelDate,
        adults: Number(v.adults),
        children: Number(v.children) || 0,
        travellerNames: v.travellerNames.map((name) => name.trim()).filter(Boolean),
        contactName: v.contactName,
        contactEmail: v.contactEmail,
        contactPhone: v.contactPhone,
        specialRequests: v.specialRequests.trim() || null,
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (booking) => void this.router.navigate(['/account/bookings', booking.reference], { queryParams: { created: 1 } }),
        error: (error: ApiError) => {
          applyServerErrors(this.form, error);
          this.formError.set(error.message);
        },
      });
  }
}
