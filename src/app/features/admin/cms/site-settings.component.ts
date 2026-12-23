import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';

@Component({
  selector: 'app-site-settings',
  imports: [ReactiveFormsModule, FormFieldComponent, SpinnerComponent, SkeletonComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-skeleton class="h-96 w-full " />
    } @else if (loadError(); as err) {
      <app-error-state [message]="err.message" />
    } @else {
      <form class="card max-w-3xl space-y-5 p-5 sm:p-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 class="font-sans text-lg font-semibold">Site settings</h2>
        <label class="rounded-xl flex cursor-pointer items-start justify-between gap-4 border border-line bg-slate-50 p-4" for="showPrices">
          <span>
            <span class="block font-semibold">Show prices across the site</span>
            <span class="mt-0.5 block text-sm text-muted">Turn off to hide every price (cards, package pages, booking and filters). Visitors see “Price on request” instead and can still enquire or book.</span>
          </span>
          <span class="relative mt-0.5 shrink-0">
            <input id="showPrices" type="checkbox" role="switch" class="peer sr-only" formControlName="showPrices" />
            <span class="block h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-600/30"></span>
            <span class="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5"></span>
          </span>
        </label>
        <div class="grid gap-5 sm:grid-cols-2">
          <app-form-field label="Site name" for="siteName"><input id="siteName" class="input" formControlName="siteName" /></app-form-field>
          <app-form-field label="Tagline" for="tagline"><input id="tagline" class="input" formControlName="tagline" /></app-form-field>
          <app-form-field label="Contact email" for="email" [control]="form.controls.contactEmail"><input id="email" class="input" type="email" formControlName="contactEmail" /></app-form-field>
          <app-form-field label="Contact phone" for="phone"><input id="phone" class="input" formControlName="contactPhone" /></app-form-field>
        </div>
        <app-form-field label="Address" for="address"><input id="address" class="input" formControlName="address" /></app-form-field>
        <app-form-field label="Footer text" for="footerText"><input id="footerText" class="input" formControlName="footerText" /></app-form-field>
        <app-form-field label="Business hours" for="hours"><input id="hours" class="input" formControlName="businessHours" /></app-form-field>
        <fieldset class="space-y-4 border-t border-line pt-5">
          <legend class="field-label">Announcement bar</legend>
          <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="announcementEnabled" /> Show an announcement above the header</label>
          <div class="grid gap-5 sm:grid-cols-2">
            <app-form-field label="Message" for="annText"><input id="annText" class="input" formControlName="announcementText" maxlength="200" /></app-form-field>
            <app-form-field label="Link (optional)" for="annUrl"><input id="annUrl" class="input" formControlName="announcementUrl" /></app-form-field>
          </div>
        </fieldset>
        <div class="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
          <app-form-field label="WhatsApp number" for="wa" hint="With country code. Leave blank to hide the button."><input id="wa" class="input" formControlName="whatsapp" /></app-form-field>
          <app-form-field label="Currency code" for="currency" hint="Three letters, for example INR."><input id="currency" class="input" formControlName="currencyCode" maxlength="3" /></app-form-field>
          <app-form-field label="YouTube URL" for="yt"><input id="yt" class="input" formControlName="youtubeUrl" /></app-form-field>
          <app-form-field label="LinkedIn URL" for="li"><input id="li" class="input" formControlName="linkedinUrl" /></app-form-field>
        </div>
        <div class="grid gap-5 sm:grid-cols-3">
          <app-form-field label="Instagram URL" for="ig"><input id="ig" class="input" formControlName="instagramUrl" /></app-form-field>
          <app-form-field label="Facebook URL" for="fb"><input id="fb" class="input" formControlName="facebookUrl" /></app-form-field>
          <app-form-field label="X / Twitter URL" for="tw"><input id="tw" class="input" formControlName="twitterUrl" /></app-form-field>
        </div>
        <div class="flex justify-end"><button type="submit" class="btn-primary" [disabled]="saving() || form.pristine">@if (saving()) { <app-spinner /> } Save settings</button></div>
      </form>
    }
  `,
})
export class SiteSettingsComponent {
  private readonly admin = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly siteConfig = inject(SiteConfigService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<ApiError | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    siteName: [''],
    tagline: [''],
    contactEmail: ['', Validators.email],
    contactPhone: [''],
    address: [''],
    footerText: [''],
    instagramUrl: [''],
    facebookUrl: [''],
    twitterUrl: [''],
    showPrices: [true],
    businessHours: [''],
    announcementEnabled: [false],
    announcementText: [''],
    announcementUrl: [''],
    whatsapp: [''],
    currencyCode: [''],
    youtubeUrl: [''],
    linkedinUrl: [''],
  });

  constructor() {
    this.admin.settings().subscribe({
      next: (settings) => {
        this.form.patchValue({ ...settings, showPrices: settings.showPrices !== 'false', announcementEnabled: settings.announcementEnabled === 'true' });
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const { showPrices, announcementEnabled, ...rest } = this.form.getRawValue();
    this.admin.saveSettings({ ...rest, showPrices: showPrices ? 'true' : 'false', announcementEnabled: announcementEnabled ? 'true' : 'false' }).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.siteConfig.settings.set(saved);
        this.siteConfig.reloadSettings();
        this.form.markAsPristine();
        this.toast.success('Settings saved.');
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }
}
