import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { ImageUploadComponent } from '../components/media-inputs.components';
import { ProductPickerComponent } from '../components/product-picker.component';

/** Group validator: end date must not precede the start date; percentages cap at 100. */
function offerRules(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value as string;
  const end = group.get('endDate')?.value as string;
  const end$ = group.get('endDate');
  if (start && end && end < start) end$?.setErrors({ ...end$.errors, server: 'End date cannot be before the start date.' });
  const type = group.get('discountType')?.value;
  const value = group.get('discountValue');
  if (type === 'percentage' && Number(value?.value) > 100) value?.setErrors({ ...value.errors, server: 'A percentage discount cannot exceed 100.' });
  return null;
}

@Component({
  selector: 'app-offer-form',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, PageHeaderComponent, ImageUploadComponent, ProductPickerComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [title]="offerId() ? 'Edit offer' : 'New offer'" subtitle="Discount applies automatically to the selected packages while the offer is active.">
      <a routerLink="/admin/offers" class="btn-secondary">Back to offers</a>
    </app-page-header>

    @if (loading()) {
      <app-skeleton class="h-96 w-full " />
    } @else if (loadError(); as err) {
      <app-error-state [message]="err.message" />
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-6 pb-24">
        <section class="card space-y-5 p-5 sm:p-6">
          <h2 class="font-sans text-lg font-semibold">Offer details</h2>
          <app-form-field label="Title" for="title" [required]="true" [control]="form.controls.title"><input id="title" class="input" formControlName="title" /></app-form-field>
          <app-form-field label="Description" for="description"><textarea id="description" class="input" formControlName="description"></textarea></app-form-field>
          <app-form-field label="Banner image"><app-image-upload formControlName="bannerUrl" /></app-form-field>
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <app-form-field label="Discount type" for="type"><select id="type" class="input" formControlName="discountType"><option value="percentage">Percentage (%)</option><option value="fixed">Fixed amount (₹)</option></select></app-form-field>
            <app-form-field label="Discount value" for="value" [required]="true" [control]="form.controls.discountValue"><input id="value" class="input" type="number" min="1" formControlName="discountValue" /></app-form-field>
            <app-form-field label="Starts on" for="start" [required]="true" [control]="form.controls.startDate"><input id="start" class="input" type="date" formControlName="startDate" /></app-form-field>
            <app-form-field label="Ends on" for="end" [required]="true" [control]="form.controls.endDate"><input id="end" class="input" type="date" formControlName="endDate" /></app-form-field>
          </div>
          <div class="flex flex-wrap gap-x-8 gap-y-3">
            <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Active (switch off to pause without deleting)</label>
            <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isFeatured" /> Feature on home page</label>
          </div>
        </section>

        <section class="card space-y-4 p-5 sm:p-6">
          <h2 class="font-sans text-lg font-semibold">Packages in this offer</h2>
          <app-product-picker formControlName="productIds" />
        </section>

        <div class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur lg:left-64">
          <div class="flex items-center justify-end gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <a routerLink="/admin/offers" class="btn-secondary">Cancel</a>
            <button type="submit" class="btn-primary min-w-32" [disabled]="saving()">@if (saving()) { <app-spinner /> } {{ offerId() ? 'Save changes' : 'Create offer' }}</button>
          </div>
        </div>
      </form>
    }
  `,
})
export class OfferFormComponent {
  private readonly admin = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly id = input<string>();
  protected readonly offerId = computed(() => (this.id() ? Number(this.id()) : null));
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<ApiError | null>(null);

  private readonly today = new Date().toISOString().slice(0, 10);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
      description: [''],
      bannerUrl: [null as string | null],
      discountType: ['percentage' as 'percentage' | 'fixed'],
      discountValue: [10, [Validators.required, Validators.min(1)]],
      startDate: [this.today, Validators.required],
      endDate: [this.today, Validators.required],
      isActive: [true],
      isFeatured: [false],
      productIds: [[] as number[]],
    },
    { validators: offerRules },
  );

  constructor() {
    queueMicrotask(() => this.load());
  }

  private load(): void {
    const id = this.offerId();
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.admin.offer(id).subscribe({
      next: (offer) => {
        this.form.patchValue({ ...offer, description: offer.description ?? '' });
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please fix the highlighted fields.');
      return;
    }
    const value = this.form.getRawValue();
    const id = this.offerId();
    this.saving.set(true);
    this.admin.saveOffer({ ...value, description: value.description.trim() || null }, id ?? undefined).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.toast.success(id ? 'Offer saved.' : 'Offer created.');
        this.form.markAsPristine();
        if (!id) void this.router.navigate(['/admin/offers', saved.id]);
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }
}
