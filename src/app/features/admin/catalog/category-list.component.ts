import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { Category } from '../../../core/models/catalog.models';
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
  selector: 'app-category-list',
  imports: [ReactiveFormsModule, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, FormFieldComponent, ImageUploadComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Categories, themes & styles" subtitle="Classify packages so customers can browse by holiday style.">
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> New</button>
    </app-page-header>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search by name" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-44" aria-label="Filter by type" (change)="list.setFilters({ type: $any($event.target).value || undefined })">
        <option value="">All types</option><option value="category">Categories</option><option value="theme">Themes</option><option value="style">Styles</option>
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="tag" title="No categories found" message="Add a category or theme to start organising packages."><button type="button" class="btn-primary" (click)="openForm()">Add category</button></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Name</th><th>Type</th><th>Packages</th><th>Order</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (c of list.items(); track c.id) {
              <tr>
                <td><div class="flex items-center gap-3">
                  @if (c.imageUrl) { <img [src]="c.imageUrl" alt="" loading="lazy" class="size-10 rounded-lg object-cover" /> } @else { <span class="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-400"><app-icon name="tag" class="size-4" /></span> }
                  <div><p class="font-medium">{{ c.name }}</p><p class="text-xs text-muted">/{{ c.slug }}</p></div></div></td>
                <td class="capitalize">{{ c.type }}</td>
                <td>{{ c.productCount }}</td>
                <td>{{ c.sortOrder }}</td>
                <td><app-status-badge [status]="c.isActive ? 'active' : 'inactive'" /></td>
                <td><div class="flex justify-end gap-1">
                  <button type="button" class="btn-icon" aria-label="Edit" (click)="openForm(c)"><app-icon name="pencil" class="size-4" /></button>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(c)"><app-icon name="trash" class="size-4" /></button>
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit ' + form.controls.type.value : 'New category, theme or style'" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="category-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Name" for="name" [required]="true" [control]="form.controls.name"><input id="name" class="input" formControlName="name" /></app-form-field>
          <app-form-field label="Type" for="type"><select id="type" class="input" formControlName="type"><option value="category">Category</option><option value="theme">Theme</option><option value="style">Style</option></select></app-form-field>
        </div>
        <app-form-field label="Description" for="description" [control]="form.controls.description"><textarea id="description" class="input !min-h-20" formControlName="description"></textarea></app-form-field>
        <app-form-field label="Image"><app-image-upload formControlName="imageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Sort order" for="sort" hint="Lower numbers first." [control]="form.controls.sortOrder"><input id="sort" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
          <label class="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
        </div>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="category-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class CategoryListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.categories({ ...query }),
    initialFilters: {} as { search?: string; type?: string },
    pageSize: 20,
  });

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    type: ['category' as 'category' | 'theme' | 'style'],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: [''],
    imageUrl: [null as string | null],
    sortOrder: [0, [Validators.min(0)]],
    isActive: [true],
  });

  protected openForm(category?: Category): void {
    this.editing.set(category ?? null);
    this.form.reset({
      type: category?.type ?? 'category',
      name: category?.name ?? '',
      description: category?.description ?? '',
      imageUrl: category?.imageUrl ?? null,
      sortOrder: category?.sortOrder ?? 0,
      isActive: category?.isActive ?? true,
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
    this.admin.saveCategory({ ...value, description: value.description.trim() || null }, id).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(id ? 'Saved.' : 'Created.');
        this.formOpen.set(false);
        this.list.reload();
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }

  protected async remove(category: Category): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${category.type}?`,
      message: `“${category.name}” will be removed from ${category.productCount} published package(s). The packages themselves are not deleted.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteCategory(category.id).subscribe({
      next: () => {
        this.toast.success('Deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
