import { REGION_LABELS } from '../../../shared/utils/labels';
import { Region } from '../../../core/models/catalog.models';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { Destination } from '../../../core/models/catalog.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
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

@Component({
  selector: 'app-destination-list',
  imports: [ReactiveFormsModule, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, FormFieldComponent, ImageUploadComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Destinations" subtitle="Places your packages go to.">
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> New destination</button>
    </app-page-header>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search by name, city or country" (searchChange)="list.setFilters({ search: $event || undefined })" />
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="map-pin" title="No destinations found" message="Add a destination before creating packages."><button type="button" class="btn-primary" (click)="openForm()">Add destination</button></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Destination</th><th>Location</th><th>Packages</th><th>Flags</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (d of list.items(); track d.id) {
              <tr>
                <td><div class="flex items-center gap-3">
                  @if (d.imageUrl) { <img [src]="d.imageUrl" alt="" loading="lazy" class="size-10 rounded-lg object-cover" /> } @else { <span class="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-400"><app-icon name="map-pin" class="size-4" /></span> }
                  <div><p class="font-medium">{{ d.name }}</p><p class="text-xs text-muted">/{{ d.slug }}</p></div></div></td>
                <td class="text-slate-600">{{ d.city ? d.city + ', ' : '' }}{{ d.country }}</td>
                <td>{{ d.productCount }}</td>
                <td class="space-x-1">
                  @if (d.isFeatured) { <span class="badge bg-brand-50 text-brand-700">Featured</span> }
                  @if (d.isTrending) { <span class="badge bg-orange-50 text-orange-700">Trending{{ d.trendingRank ? ' #' + d.trendingRank : '' }}</span> }
                </td>
                <td><app-status-badge [status]="d.isActive ? 'active' : 'inactive'" /></td>
                <td><div class="flex justify-end gap-1">
                  <button type="button" class="btn-icon" aria-label="Edit" (click)="openForm(d)"><app-icon name="pencil" class="size-4" /></button>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(d)"><app-icon name="trash" class="size-4" /></button>
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit destination' : 'New destination'" size="lg" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="destination-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-form-field label="Name" for="name" [required]="true" [control]="form.controls.name"><input id="name" class="input" formControlName="name" /></app-form-field>
          <app-form-field label="Country" for="country" [required]="true" [control]="form.controls.country"><input id="country" class="input" formControlName="country" /></app-form-field>
          <app-form-field label="City" for="city" [control]="form.controls.city"><input id="city" class="input" formControlName="city" /></app-form-field>
        </div>
        <app-form-field label="Short description" for="short" [control]="form.controls.shortDescription"><input id="short" class="input" formControlName="shortDescription" maxlength="300" /></app-form-field>
        <app-form-field label="Description" for="description" [control]="form.controls.description"><textarea id="description" class="input" formControlName="description"></textarea></app-form-field>
        <app-form-field label="Image"><app-image-upload formControlName="imageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Region" for="region" [required]="true" hint="Europe routes enquiries to the Europe mailbox." [control]="form.controls.region"><select id="region" class="input" formControlName="region">
            @for (r of regions; track r[0]) { <option [value]="r[0]">{{ r[1] }}</option> }
          </select></app-form-field>
          <app-form-field label="Image focal point" for="focal" hint="Part of the photo to keep in view."><select id="focal" class="input" formControlName="imageFocal">
            <option value="">Centre</option><option value="50% 20%">Top</option><option value="50% 80%">Bottom</option><option value="20% 50%">Left</option><option value="80% 50%">Right</option>
          </select></app-form-field>
          <app-form-field label="Best time to visit" for="bestTime"><input id="bestTime" class="input" formControlName="bestTime" maxlength="120" /></app-form-field>
          <app-form-field label="Order" for="sortOrder" hint="Lower numbers first."><input id="sortOrder" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
          <app-form-field label="Focus order" for="focusRank" hint="1 is first on Destinations and Holidays. Leave blank for other places."><input id="focusRank" class="input" type="number" min="1" formControlName="focusRank" /></app-form-field>
          <app-form-field label="SEO title" for="d-seo-title" hint="Leave blank to use the name."><input id="d-seo-title" class="input" formControlName="seoTitle" maxlength="160" /></app-form-field>
          <app-form-field label="SEO description" for="d-seo-desc"><input id="d-seo-desc" class="input" formControlName="seoDescription" maxlength="320" /></app-form-field>
        </div>
        <div class="flex flex-wrap items-end gap-x-8 gap-y-3">
          <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isFeatured" /> Featured</label>
          <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isTrending" /> Trending</label>
          <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
          @if (form.controls.isTrending.value) {
            <app-form-field label="Trending rank" for="rank" class="w-32"><input id="rank" class="input" type="number" min="1" formControlName="trendingRank" /></app-form-field>
          }
        </div>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="destination-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class DestinationListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.destinations({ ...query }),
    initialFilters: {} as { search?: string },
    pageSize: 20,
  });

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Destination | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    country: ['', [Validators.required, Validators.maxLength(100)]],
    city: [''],
    shortDescription: ['', Validators.maxLength(300)],
    description: [''],
    imageUrl: [null as string | null],
    isFeatured: [false],
    isTrending: [false],
    trendingRank: [null as number | null],
    isActive: [true],
    region: ['india' as Region, Validators.required],
    imageFocal: [''],
    bestTime: [''],
    sortOrder: [0],
    focusRank: [null as number | null],
    seoTitle: [''],
    seoDescription: [''],
  });
  protected readonly regions = Object.entries(REGION_LABELS);

  protected openForm(destination?: Destination): void {
    this.editing.set(destination ?? null);
    this.form.reset({
      name: destination?.name ?? '',
      country: destination?.country ?? '',
      city: destination?.city ?? '',
      shortDescription: destination?.shortDescription ?? '',
      description: destination?.description ?? '',
      imageUrl: destination?.imageUrl ?? null,
      isFeatured: destination?.isFeatured ?? false,
      isTrending: destination?.isTrending ?? false,
      trendingRank: destination?.trendingRank ?? null,
      isActive: destination?.isActive ?? true,
      region: destination?.region ?? 'india',
      imageFocal: destination?.imageFocal ?? '',
      bestTime: destination?.bestTime ?? '',
      sortOrder: destination?.sortOrder ?? 0,
      focusRank: destination?.focusRank ?? null,
      seoTitle: destination?.seoTitle ?? '',
      seoDescription: destination?.seoDescription ?? '',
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
      .saveDestination({ ...value, imageFocal: value.imageFocal || null, bestTime: value.bestTime.trim() || null, sortOrder: Number(value.sortOrder) || 0, focusRank: Number(value.focusRank) || null, seoTitle: value.seoTitle.trim() || null, seoDescription: value.seoDescription.trim() || null, city: value.city.trim() || null, description: value.description.trim() || null, trendingRank: value.isTrending ? value.trendingRank || null : null }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id ? 'Destination saved.' : 'Destination created.');
          this.formOpen.set(false);
          this.list.reload();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        },
      });
  }

  protected async remove(destination: Destination): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete destination?',
      message: `“${destination.name}” will be permanently removed. Destinations that still have packages cannot be deleted.`,
      confirmLabel: 'Delete destination',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteDestination(destination.id).subscribe({
      next: () => {
        this.toast.success('Destination deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
