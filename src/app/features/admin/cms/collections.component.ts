import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { Collection } from '../../../core/models/cms.models';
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
import { ProductPickerComponent } from '../components/product-picker.component';

@Component({
  selector: 'app-collections',
  imports: [ReactiveFormsModule, IconComponent, StatusBadgeComponent, ModalComponent, FormFieldComponent, ImageUploadComponent, ProductPickerComponent, SpinnerComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-xl text-sm text-muted">Curated sets of packages. Add a “Curated collection” section on the Home sections tab to show one on the home page.</p>
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> New collection</button>
    </div>

    @if (loading()) { <app-table-skeleton [count]="4" /> }
    @else if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else if (collections().length === 0) { <app-empty-state icon="layers" title="No collections yet" message="Group packages into themed collections such as “Honeymoon hideaways”."><button type="button" class="btn-primary" (click)="openForm()">New collection</button></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Collection</th><th>Address</th><th>Packages</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (c of collections(); track c.id) {
              <tr>
                <td class="font-medium">{{ c.title }}</td>
                <td class="text-slate-600">/collections/{{ c.slug }}</td>
                <td>{{ c.productCount }}</td>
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
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit collection' : 'New collection'" size="lg" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="collection-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <app-form-field label="Title" for="title" [required]="true" [control]="form.controls.title"><input id="title" class="input" formControlName="title" /></app-form-field>
        <app-form-field label="Description" for="description"><textarea id="description" class="input !min-h-20" formControlName="description" maxlength="500"></textarea></app-form-field>
        <app-form-field label="Image"><app-image-upload formControlName="imageUrl" /></app-form-field>
        <app-form-field label="Packages" hint="They appear in the order you add them."><app-product-picker formControlName="productIds" /></app-form-field>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="collection-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class CollectionsComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly collections = signal<Collection[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Collection | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    description: [''],
    imageUrl: [null as string | null],
    productIds: [[] as number[]],
    isActive: [true],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.collections().subscribe({
      next: (list) => {
        this.collections.set(list);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected openForm(collection?: Collection): void {
    this.editing.set(collection ?? null);
    this.form.reset({ title: collection?.title ?? '', description: collection?.description ?? '', imageUrl: collection?.imageUrl ?? null, productIds: [], isActive: collection?.isActive ?? true });
    if (collection) {
      this.admin.collection(collection.id).subscribe({ next: (full) => this.form.controls.productIds.setValue(full.productIds), error: (error: ApiError) => this.toast.error(error.message) });
    }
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
      .saveCollection({ ...value, description: value.description.trim() || null, sortOrder: this.editing()?.sortOrder ?? this.collections().length }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Collection saved.');
          this.formOpen.set(false);
          this.load();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        },
      });
  }

  protected async remove(collection: Collection): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete collection?',
      message: `“${collection.title}” will be removed. A home section pointing to it will show nothing until you pick another collection.`,
      confirmLabel: 'Delete collection',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteCollection(collection.id).subscribe({
      next: () => {
        this.toast.success('Collection deleted.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
