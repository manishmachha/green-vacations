import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { DestinationOption } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { GalleryCategory, GalleryPhoto } from '../../../core/models/engage.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { AdminEngagementService } from '../../../core/services/engagement.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { createPagedList } from '../../../shared/utils/paged-list';
import { ImageUploadComponent } from '../components/media-inputs.components';
import { SearchInputComponent } from '../components/search-input.component';

/** Public gallery: photos with their category and destination, and the categories themselves. */
@Component({
  selector: 'app-gallery-admin',
  imports: [
    ReactiveFormsModule, PageHeaderComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, FormFieldComponent,
    SpinnerComponent, IconComponent, PaginationComponent, SearchInputComponent, ImageUploadComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Gallery" subtitle="Photos shown on the gallery page, destination pages and home preview.">
      <button type="button" class="btn-secondary" (click)="categoriesOpen.set(true)">Categories</button>
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> Add photo</button>
    </app-page-header>

    <div class="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr]">
      <app-search-input placeholder="Search title or caption" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input" aria-label="Category" (change)="list.setFilters({ categoryId: value($event) })">
        <option value="">All categories</option>@for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="photo" title="No photos found" message="Add photos to fill the public gallery." /> }
    @else {
      <ul class="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        @for (p of list.items(); track p.id) {
          <li class="card overflow-hidden" [class.opacity-60]="!p.isActive">
            <img [src]="p.imageUrl" [alt]="p.altText" loading="lazy" class="aspect-[4/3] w-full object-cover" />
            <div class="p-3">
              <p class="truncate text-sm font-semibold">{{ p.title }}</p>
              <p class="truncate text-xs text-muted">{{ p.categoryName || 'No category' }}@if (p.destinationName) { · {{ p.destinationName }} }@if (!p.isActive) { · Hidden }</p>
              <div class="mt-2 flex justify-end gap-1">
                <button type="button" class="btn-icon" [attr.aria-label]="'Edit ' + p.title" (click)="openForm(p)"><app-icon name="pencil" class="size-4" /></button>
                <button type="button" class="btn-icon text-red-700" [attr.aria-label]="'Delete ' + p.title" (click)="remove(p)"><app-icon name="trash" class="size-4" /></button>
              </div>
            </div>
          </li>
        }
      </ul>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit photo' : 'Add photo'" size="lg" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="gallery-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <app-form-field label="Image" [required]="true" [control]="form.controls.imageUrl"><app-image-upload formControlName="imageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Title" for="g-title" [required]="true" [control]="form.controls.title"><input id="g-title" class="input" formControlName="title" maxlength="160" /></app-form-field>
          <app-form-field label="Description for screen readers" for="g-alt" [required]="true" hint="Say what the photo shows." [control]="form.controls.altText"><input id="g-alt" class="input" formControlName="altText" maxlength="200" /></app-form-field>
          <app-form-field label="Category" for="g-cat"><select id="g-cat" class="input" formControlName="categoryId"><option [ngValue]="null">None</option>@for (c of categories(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }</select></app-form-field>
          <app-form-field label="Destination" for="g-dest"><select id="g-dest" class="input" formControlName="destinationId"><option [ngValue]="null">None</option>@for (d of destinations(); track d.id) { <option [ngValue]="d.id">{{ d.name }}</option> }</select></app-form-field>
          <app-form-field label="Shape" for="g-shape"><select id="g-shape" class="input" formControlName="orientation"><option value="landscape">Landscape</option><option value="portrait">Portrait</option><option value="square">Square</option></select></app-form-field>
          <app-form-field label="Order" for="g-order" hint="Lower numbers first."><input id="g-order" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
        </div>
        <app-form-field label="Caption" for="g-caption"><input id="g-caption" class="input" formControlName="caption" maxlength="300" /></app-form-field>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="gallery-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>

    <app-modal [open]="categoriesOpen()" title="Gallery categories" (closed)="categoriesOpen.set(false)">
      <ul class="divide-y divide-line border-y border-line">
        @for (c of categories(); track c.id) {
          <li class="flex items-center gap-2 py-2">
            <input #name class="input !min-h-10" [value]="c.name" [attr.aria-label]="'Name of ' + c.name" maxlength="80" />
            <span class="w-20 shrink-0 text-xs text-muted">{{ c.itemCount }} photos</span>
            <button type="button" class="btn-ghost btn-sm" (click)="renameCategory(c, name.value)">Save</button>
            <button type="button" class="btn-icon text-red-700" [attr.aria-label]="'Delete ' + c.name" (click)="removeCategory(c)"><app-icon name="trash" class="size-4" /></button>
          </li>
        } @empty {
          <li class="py-3 text-sm text-muted">No categories yet.</li>
        }
      </ul>
      <form class="mt-4 flex gap-2" (submit)="$event.preventDefault(); addCategory(newName)">
        <input #newName class="input" placeholder="New category name" aria-label="New category name" maxlength="80" />
        <button type="submit" class="btn-primary shrink-0">Add</button>
      </form>
    </app-modal>
  `,
})
export class GalleryAdminComponent {
  private readonly api = inject(AdminEngagementService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.api.galleryPhotos({ ...query }),
    initialFilters: {} as { search?: string; categoryId?: string },
    pageSize: 24,
  });
  protected readonly categories = signal<GalleryCategory[]>([]);
  protected readonly destinations = signal<DestinationOption[]>([]);
  protected readonly formOpen = signal(false);
  protected readonly categoriesOpen = signal(false);
  protected readonly editing = signal<GalleryPhoto | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    imageUrl: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    altText: ['', [Validators.required, Validators.maxLength(200)]],
    caption: [''],
    categoryId: [null as number | null],
    destinationId: [null as number | null],
    orientation: ['landscape' as GalleryPhoto['orientation']],
    sortOrder: [0],
    isActive: [true],
  });

  constructor() {
    this.loadCategories();
    inject(AdminApiService).destinationOptions().subscribe({ next: (list) => this.destinations.set(list), error: () => undefined });
  }

  private loadCategories(): void {
    this.api.galleryCategories().subscribe({ next: (list) => this.categories.set(list), error: (error: ApiError) => this.toast.error(error.message) });
  }

  protected value(event: Event): string | undefined {
    return (event.target as HTMLSelectElement).value || undefined;
  }

  protected openForm(photo?: GalleryPhoto): void {
    this.editing.set(photo ?? null);
    this.form.reset({
      imageUrl: photo?.imageUrl ?? '', title: photo?.title ?? '', altText: photo?.altText ?? '', caption: photo?.caption ?? '',
      categoryId: photo?.categoryId ?? null, destinationId: photo?.destinationId ?? null, orientation: photo?.orientation ?? 'landscape',
      sortOrder: photo?.sortOrder ?? 0, isActive: photo?.isActive ?? true,
    });
    this.formOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const id = this.editing()?.id;
    this.saving.set(true);
    this.api
      .saveGalleryPhoto({ ...v, caption: v.caption.trim() || null, sortOrder: Number(v.sortOrder) || 0 }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id ? 'Photo saved.' : 'Photo added.');
          this.formOpen.set(false);
          this.list.reload();
          this.loadCategories();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        },
      });
  }

  protected async remove(photo: GalleryPhoto): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete photo?', message: `“${photo.title}” will be removed from the gallery.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.deleteGalleryPhoto(photo.id).subscribe({
      next: () => {
        this.toast.success('Photo deleted.');
        this.list.reload();
        this.loadCategories();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected addCategory(input: HTMLInputElement): void {
    const name = input.value.trim();
    if (name.length < 2) return;
    this.api.saveGalleryCategory({ name, sortOrder: this.categories().length, isActive: true }).subscribe({
      next: () => {
        input.value = '';
        this.toast.success('Category added.');
        this.loadCategories();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected renameCategory(category: GalleryCategory, name: string): void {
    if (name.trim().length < 2) return;
    this.api.saveGalleryCategory({ name: name.trim(), sortOrder: category.sortOrder, isActive: category.isActive }, category.id).subscribe({
      next: () => {
        this.toast.success('Category saved.');
        this.loadCategories();
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected async removeCategory(category: GalleryCategory): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete category?', message: `“${category.name}” will be removed. Its photos stay in the gallery without a category.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.deleteGalleryCategory(category.id).subscribe({
      next: () => {
        this.toast.success('Category deleted.');
        this.loadCategories();
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
