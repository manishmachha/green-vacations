import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { MenuItem } from '../../../core/models/cms.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { StatusBadgeComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { FillGridDirective } from '../../../shared/directives/motion.directives';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';

@Component({
  selector: 'app-menus',
  imports: [ReactiveFormsModule, FillGridDirective, IconComponent, StatusBadgeComponent, ModalComponent, FormFieldComponent, SpinnerComponent, TableSkeletonComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-muted">Links are ordered by the “order” number. Use site paths such as /holidays or full web addresses.</p>
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> New link</button>
    </div>

    @if (loading()) { <app-table-skeleton [count]="4" /> }
    @else if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else {
      <div appFillGrid class="grid gap-6 lg:grid-cols-2">
        @for (group of groups(); track group.key) {
          <section>
            <h2 class="mb-3 font-sans text-lg font-semibold">{{ group.title }}</h2>
            <ul class="card divide-y divide-line">
              @for (item of group.items; track item.id) {
                <li class="flex items-center gap-3 px-4 py-3" [class.opacity-60]="!item.isActive">
                  <span class="w-6 text-center text-xs text-muted">{{ item.sortOrder }}</span>
                  <div class="min-w-0 flex-1"><p class="truncate text-sm font-medium">{{ item.label }}</p><p class="truncate text-xs text-muted">{{ item.url }}</p></div>
                  <app-status-badge class="hidden sm:block" [status]="item.isActive ? 'active' : 'inactive'" />
                  <button type="button" class="btn-icon" aria-label="Edit" (click)="openForm(item)"><app-icon name="pencil" class="size-4" /></button>
                  <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(item)"><app-icon name="trash" class="size-4" /></button>
                </li>
              } @empty { <li class="px-4 py-8 text-center text-sm text-muted">No links in this menu.</li> }
            </ul>
          </section>
        }
      </div>
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit link' : 'New link'" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="menu-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Menu" for="location"><select id="location" class="input" formControlName="location"><option value="header">Header</option><option value="footer">Footer</option></select></app-form-field>
          <app-form-field label="Order" for="sort"><input id="sort" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
        </div>
        @if (form.controls.location.value === 'header') {
          
        }
        <app-form-field label="Label" for="label" [required]="true" [control]="form.controls.label"><input id="label" class="input" formControlName="label" /></app-form-field>
        <app-form-field label="Link" for="url" [required]="true" hint="A site path like /explore or a full https:// URL." [control]="form.controls.url"><input id="url" class="input" formControlName="url" /></app-form-field>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible</label>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="menu-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class MenusComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly items = signal<MenuItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly groups = computed(() => [
    { key: 'header', title: 'Header', items: this.items().filter((item) => item.location === 'header' && item.module === 'home') },
    { key: 'footer', title: 'Footer, Company column', items: this.items().filter((item) => item.location === 'footer') },
  ]);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<MenuItem | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    location: ['header' as 'header' | 'footer'],
    module: ['home' as const],
    label: ['', [Validators.required, Validators.maxLength(80)]],
    url: ['', [Validators.required, Validators.pattern(/^(https?:\/\/|\/(?!\/)).+/)]],
    sortOrder: [0],
    isActive: [true],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.menuItems().subscribe({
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

  protected openForm(item?: MenuItem): void {
    this.editing.set(item ?? null);
    this.form.reset({ location: item?.location ?? 'header', module: 'home', label: item?.label ?? '', url: item?.url ?? '', sortOrder: item?.sortOrder ?? this.items().length, isActive: item?.isActive ?? true });
    this.formOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = this.editing()?.id;
    this.saving.set(true);
    this.admin.saveMenuItem(this.form.getRawValue(), id).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success('Menu link saved.');
        this.formOpen.set(false);
        this.load();
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }

  protected async remove(item: MenuItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Remove link?', message: `“${item.label}” will no longer appear in the ${item.location} menu.`, confirmLabel: 'Remove link', danger: true });
    if (!ok) return;
    this.admin.deleteMenuItem(item.id).subscribe({
      next: () => {
        this.toast.success('Link removed.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
