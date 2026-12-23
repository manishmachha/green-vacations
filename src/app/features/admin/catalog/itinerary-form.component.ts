import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AdminItinerary } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { ImageUploadComponent } from '../components/media-inputs.components';

type DayGroup = FormGroup<{
  title: FormControl<string>;
  description: FormControl<string>;
  activities: FormControl<string>;
  accommodation: FormControl<string>;
  imageUrl: FormControl<string | null>;
}>;

@Component({
  selector: 'app-itinerary-form',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, IconComponent, PageHeaderComponent, ImageUploadComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [title]="itineraryId() ? 'Edit itinerary' : 'New itinerary'" subtitle="Plan each day; the order below is the order customers see.">
      <a routerLink="/admin/itineraries" class="btn-secondary">Back to itineraries</a>
    </app-page-header>

    @if (loading()) {
      <div class="space-y-4"><app-skeleton class="h-48 w-full " /><app-skeleton class="h-64 w-full " /></div>
    } @else if (loadError(); as err) {
      <app-error-state [message]="err.message" />
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-6 pb-24">
        <section class="card space-y-5 p-5 sm:p-6">
          <h2 class="font-sans text-lg font-semibold">Overview</h2>
          <div class="grid gap-5 sm:grid-cols-2">
            <app-form-field label="Product" for="product" [required]="true" hint="Each product can have one itinerary." [control]="form.controls.productId">
              <select id="product" class="input" formControlName="productId">
                <option [ngValue]="0" disabled>Select a package</option>
                @for (p of productOptions(); track p.id) { <option [ngValue]="p.id" [disabled]="p.itineraryId !== null && p.itineraryId !== itineraryId()">{{ p.title }}{{ p.itineraryId !== null && p.itineraryId !== itineraryId() ? ' (has itinerary)' : '' }}</option> }
              </select>
            </app-form-field>
            <app-form-field label="Title" for="title" [required]="true" [control]="form.controls.title"><input id="title" class="input" formControlName="title" /></app-form-field>
          </div>
          <app-form-field label="Summary" for="summary" [control]="form.controls.summary"><textarea id="summary" class="input !min-h-20" formControlName="summary" maxlength="500"></textarea></app-form-field>
          <app-form-field label="Cover image" hint="Falls back to the product cover image."><app-image-upload formControlName="imageUrl" /></app-form-field>
          <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isFeatured" /> Show in “Featured itineraries” on the website</label>
        </section>

        <section class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-sans text-lg font-semibold">Days</h2>
            <button type="button" class="btn-secondary btn-sm" (click)="addDay()"><app-icon name="plus" class="size-4" /> Add day</button>
          </div>
          @for (day of days.controls; track day; let i = $index) {
            <div class="card space-y-4 p-5" [formGroup]="day">
              <div class="flex items-center justify-between gap-3">
                <span class="grid size-9 place-items-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">{{ i + 1 }}</span>
                <div class="flex gap-1">
                  <button type="button" class="btn-icon" [disabled]="i === 0" aria-label="Move day up" (click)="moveDay(i, -1)"><app-icon name="chevron-up" class="size-4" /></button>
                  <button type="button" class="btn-icon" [disabled]="i === days.length - 1" aria-label="Move day down" (click)="moveDay(i, 1)"><app-icon name="chevron-down" class="size-4" /></button>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" [disabled]="days.length === 1" aria-label="Remove day" (click)="removeDay(i)"><app-icon name="trash" class="size-4" /></button>
                </div>
              </div>
              <app-form-field label="Day title" [required]="true" [control]="day.controls.title"><input class="input" formControlName="title" placeholder="e.g. Arrival and sunset walk" /></app-form-field>
              <app-form-field label="Description"><textarea class="input !min-h-24" formControlName="description"></textarea></app-form-field>
              <div class="grid gap-4 sm:grid-cols-2">
                <app-form-field label="Activities" hint="One per line."><textarea class="input !min-h-24" formControlName="activities"></textarea></app-form-field>
                <div class="space-y-4">
                  <app-form-field label="Accommodation"><input class="input" formControlName="accommodation" /></app-form-field>
                </div>
              </div>
            </div>
          }
        </section>

        <div class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur lg:left-64">
          <div class="flex items-center justify-end gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <a routerLink="/admin/itineraries" class="btn-secondary">Cancel</a>
            <button type="submit" class="btn-primary min-w-32" [disabled]="saving()">@if (saving()) { <app-spinner /> } {{ itineraryId() ? 'Save changes' : 'Create itinerary' }}</button>
          </div>
        </div>
      </form>
    }
  `,
})
export class ItineraryFormComponent {
  private readonly admin = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly id = input<string>();
  protected readonly itineraryId = computed(() => (this.id() ? Number(this.id()) : null));
  protected readonly productOptions = signal<{ id: number; title: string; itineraryId: number | null }[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<ApiError | null>(null);

  protected readonly days = new FormArray<DayGroup>([]);
  protected readonly form = this.fb.group({
    productId: [0, [Validators.required, Validators.min(1)]],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    summary: ['', Validators.maxLength(500)],
    imageUrl: [null as string | null],
    isFeatured: [false],
    days: this.days,
  });

  constructor() {
    queueMicrotask(() => this.load());
  }

  private newDay(day?: Partial<{ title: string; description: string | null; activities: string[]; accommodation: string | null; imageUrl: string | null }>): DayGroup {
    return this.fb.group({
      title: [day?.title ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
      description: [day?.description ?? ''],
      activities: [(day?.activities ?? []).join('\n')],
      accommodation: [day?.accommodation ?? ''],
      imageUrl: [day?.imageUrl ?? null],
    });
  }

  private load(): void {
    const id = this.itineraryId();
    forkJoin({ options: this.admin.itineraryProductOptions(), itinerary: id ? this.admin.itinerary(id) : [null] }).subscribe({
      next: ({ options, itinerary }) => {
        this.productOptions.set(options);
        if (itinerary) {
          const loaded = itinerary as AdminItinerary;
          this.form.patchValue({ productId: loaded.productId, title: loaded.title, summary: loaded.summary, imageUrl: loaded.imageUrl, isFeatured: loaded.isFeatured });
          loaded.days.forEach((day) => this.days.push(this.newDay(day)));
        } else {
          this.days.push(this.newDay());
        }
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  protected addDay(): void {
    this.days.push(this.newDay());
  }

  protected removeDay(index: number): void {
    this.days.removeAt(index);
  }

  protected moveDay(index: number, direction: -1 | 1): void {
    const control = this.days.at(index);
    this.days.removeAt(index);
    this.days.insert(index + direction, control);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please fix the highlighted fields.');
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      productId: value.productId,
      title: value.title,
      summary: value.summary,
      imageUrl: value.imageUrl,
      isFeatured: value.isFeatured,
      days: value.days.map((day) => ({
        title: day.title,
        description: day.description.trim() || null,
        activities: day.activities.split('\n').map((line) => line.trim()).filter(Boolean),
        accommodation: day.accommodation.trim() || null,
        imageUrl: day.imageUrl,
      })),
    };
    const id = this.itineraryId();
    this.saving.set(true);
    this.admin.saveItinerary(payload, id ?? undefined).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.toast.success(id ? 'Itinerary saved.' : 'Itinerary created.');
        this.form.markAsPristine();
        if (!id) void this.router.navigate(['/admin/itineraries', saved.id]);
      },
      error: (error: ApiError) => {
        if (error.code === 'ITINERARY_EXISTS') {
          this.form.controls.productId.setErrors({ server: error.message });
          this.form.controls.productId.markAsTouched();
        } else if (!applyServerErrors(this.form, error)) {
          this.toast.error(error.message);
        }
      },
    });
  }
}
