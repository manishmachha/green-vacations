import { isVideo } from '../../../shared/components/motifs.component';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { Banner } from '../../../core/models/cms.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { ImageUploadComponent } from '../components/media-inputs.components';

@Component({
  selector: 'app-banners',
  imports: [ReactiveFormsModule, IconComponent, StatusBadgeComponent, ModalComponent, FormFieldComponent, ImageUploadComponent, SpinnerComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-xl text-sm text-muted">Hero banners rotate at the top of the home page. Promo banners appear in the promotional section.</p>
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> New banner</button>
    </div>

    @if (loading()) { <app-table-skeleton [count]="4" /> }
    @else if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else if (banners().length === 0) { <app-empty-state icon="photo" title="No banners yet" message="Add a hero banner to welcome visitors."><button type="button" class="btn-primary" (click)="openForm()">New banner</button></app-empty-state> }
    @else {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        @for (b of banners(); track b.id) {
          <article class="card overflow-hidden" [class.opacity-60]="!b.isActive">
            <div class="relative aspect-[16/7] bg-slate-100">@if (isVideo(b.imageUrl)) { <video [src]="b.imageUrl" class="size-full object-cover" muted preload="metadata"></video> }
              @else { <img [src]="b.imageUrl" alt="" loading="lazy" class="size-full object-cover" /> }
              <span class="badge absolute top-2 left-2 bg-white/95 text-slate-700 capitalize">{{ b.placement }}</span></div>
            <div class="space-y-1 p-4">
              <p class="truncate font-medium">{{ b.title }}</p>
              @if (b.subtitle) { <p class="line-clamp-2 text-sm text-muted">{{ b.subtitle }}</p> }
              <div class="flex items-center justify-between pt-3">
                <app-status-badge [status]="b.isActive ? 'active' : 'inactive'" />
                <div class="flex gap-1">
                  <button type="button" class="btn-icon" aria-label="Edit" (click)="openForm(b)"><app-icon name="pencil" class="size-4" /></button>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(b)"><app-icon name="trash" class="size-4" /></button>
                </div>
              </div>
            </div>
          </article>
        }
      </div>
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit banner' : 'New banner'" size="lg" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="banner-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-form-field label="Placement" for="placement"><select id="placement" class="input" formControlName="placement"><option value="hero">Hero (top of home)</option><option value="promo">Promotional</option></select></app-form-field>
          <app-form-field class="sm:col-span-2" label="Title" for="title" [required]="true" [control]="form.controls.title"><input id="title" class="input" formControlName="title" /></app-form-field>
        </div>
        <app-form-field label="Subtitle" for="subtitle"><textarea id="subtitle" class="input !min-h-20" formControlName="subtitle"></textarea></app-form-field>
        <app-form-field label="Image" [required]="true" [control]="form.controls.imageUrl" hint="Wide images (1800×800 or larger) look best."><app-image-upload formControlName="imageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Button label" for="ctaLabel"><input id="ctaLabel" class="input" formControlName="ctaLabel" placeholder="Explore holidays" /></app-form-field>
          <app-form-field label="Button link" for="ctaUrl" hint="A site path like /explore or a full URL." [control]="form.controls.ctaUrl"><input id="ctaUrl" class="input" formControlName="ctaUrl" placeholder="/explore" /></app-form-field>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Order" for="sort" hint="Lower numbers first."><input id="sort" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
          <label class="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
        </div>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="banner-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class BannersComponent {
  protected readonly isVideo = isVideo;
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly banners = signal<Banner[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Banner | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    placement: ['hero' as 'hero' | 'promo'],
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    subtitle: [''],
    imageUrl: [null as string | null, Validators.required],
    ctaLabel: [''],
    ctaUrl: ['', Validators.pattern(/^$|^(https?:\/\/|\/(?!\/)).+/)],
    sortOrder: [0],
    isActive: [true],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.banners().subscribe({
      next: (list) => {
        this.banners.set(list);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected openForm(banner?: Banner): void {
    this.editing.set(banner ?? null);
    this.form.reset({
      placement: banner?.placement ?? 'hero',
      title: banner?.title ?? '',
      subtitle: banner?.subtitle ?? '',
      imageUrl: banner?.imageUrl ?? null,
      ctaLabel: banner?.ctaLabel ?? '',
      ctaUrl: banner?.ctaUrl ?? '',
      sortOrder: banner?.sortOrder ?? this.banners().length,
      isActive: banner?.isActive ?? true,
    });
    this.formOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const id = this.editing()?.id;
    this.saving.set(true);
    this.admin
      .saveBanner({ ...value, imageUrl: value.imageUrl!, subtitle: value.subtitle.trim() || null, ctaLabel: value.ctaLabel.trim() || null, ctaUrl: value.ctaUrl.trim() || null }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Banner saved.');
          this.formOpen.set(false);
          this.load();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        },
      });
  }

  protected async remove(banner: Banner): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete banner?', message: `“${banner.title}” will be removed from the website.`, confirmLabel: 'Delete banner', danger: true });
    if (!ok) return;
    this.admin.deleteBanner(banner.id).subscribe({
      next: () => {
        this.toast.success('Banner deleted.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
