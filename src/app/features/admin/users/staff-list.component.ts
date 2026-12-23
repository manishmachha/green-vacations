import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { RoleOption } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { User } from '../../../core/models/user.models';
import { AuthService } from '../../../core/auth/auth.service';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-staff-list',
  imports: [DatePipe, ReactiveFormsModule, IconComponent, PageHeaderComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Staff & roles" subtitle="Administrators and what each role is allowed to manage.">
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> Add staff</button>
    </app-page-header>

    <section class="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      @for (role of roles(); track role.id) {
        <div class="card p-4"><p class="font-medium">{{ role.name }}</p><p class="mt-1 text-sm text-muted">{{ role.description }}</p></div>
      }
    </section>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row">
      <app-search-input placeholder="Search by name or email" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-52" aria-label="Filter by role" (change)="list.setFilters({ roleCode: $any($event.target).value || undefined })">
        <option value="">All roles</option>
        @for (role of roles(); track role.id) { <option [value]="role.code">{{ role.name }}</option> }
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="users" title="No staff found" message="Add team members and assign them a role." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Member</th><th>Role</th><th>Last sign-in</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (u of list.items(); track u.id) {
              <tr>
                <td><p class="font-medium">{{ u.firstName }} {{ u.lastName }}@if (u.id === auth.user()?.id) { <span class="badge ml-2 bg-slate-100 text-slate-600">You</span> }</p><p class="text-xs text-muted">{{ u.email }}</p></td>
                <td>{{ u.role.name }}</td>
                <td class="whitespace-nowrap text-slate-600">{{ u.lastLoginAt ? (u.lastLoginAt | date: 'medium') : 'Never' }}</td>
                <td><app-status-badge [status]="u.isActive ? 'active' : 'deactivated'" /></td>
                <td><div class="flex justify-end gap-1"><button type="button" class="btn-icon" aria-label="Edit staff member" (click)="openForm(u)"><app-icon name="pencil" class="size-4" /></button></div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit staff member' : 'Add staff member'" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="staff-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="First name" for="firstName" [required]="true" [control]="form.controls.firstName"><input id="firstName" class="input" formControlName="firstName" /></app-form-field>
          <app-form-field label="Last name" for="lastName" [required]="true" [control]="form.controls.lastName"><input id="lastName" class="input" formControlName="lastName" /></app-form-field>
        </div>
        <app-form-field label="Phone" for="phone" [required]="true" hint="Include the country code." [control]="form.controls.phone"><input id="phone" class="input" type="tel" formControlName="phone" /></app-form-field>
        <app-form-field label="Email" for="email" [required]="!editing()" [control]="form.controls.email"><input id="email" class="input" type="email" formControlName="email" [readOnly]="!!editing()" /></app-form-field>
        <app-form-field label="Role" for="role"><select id="role" class="input" formControlName="roleCode">
          @for (role of roles(); track role.id) { <option [value]="role.code">{{ role.name }}</option> }
        </select></app-form-field>
        <app-form-field [label]="editing() ? 'New password (optional)' : 'Password'" for="password" [required]="!editing()" hint="At least 8 characters with a letter and a number." [control]="form.controls.password"><input id="password" class="input" type="password" autocomplete="new-password" formControlName="password" /></app-form-field>
        @if (editing()) { <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Account is active</label> }
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="staff-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class StaffListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly roles = signal<RoleOption[]>([]);
  protected readonly list = createPagedList({
    fetch: (query) => this.admin.staff({ ...query }),
    initialFilters: {} as { search?: string; roleCode?: string },
    pageSize: 20,
  });

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<User | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,30}$/)]],
    roleCode: ['administrator'],
    password: [''],
    isActive: [true],
  });

  constructor() {
    this.admin.roles().subscribe({ next: (roles) => this.roles.set(roles), error: () => undefined });
  }

  protected openForm(user?: User): void {
    this.editing.set(user ?? null);
    this.form.reset({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      roleCode: user?.role.code ?? 'administrator',
      password: '',
      isActive: user?.isActive ?? true,
    });
    // A password is mandatory for new accounts, optional when editing.
    const password = this.form.controls.password;
    password.setValidators(user ? [Validators.minLength(8), Validators.pattern(/^$|^(?=.*[A-Za-z])(?=.*\d).+$/)] : [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]);
    password.updateValueAndValidity();
    this.formOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const target = this.editing();
    this.saving.set(true);
    const request$ = target
      ? this.admin.updateStaff(target.id, { firstName: value.firstName, lastName: value.lastName, phone: value.phone, roleCode: value.roleCode, isActive: value.isActive, password: value.password || undefined })
      : this.admin.createStaff({ ...value });
    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(target ? 'Staff member updated.' : 'Staff member added.');
        this.formOpen.set(false);
        this.list.reload();
      },
      error: (error: ApiError) => {
        if (error.code === 'DUPLICATE_EMAIL') {
          this.form.controls.email.setErrors({ server: error.message });
          this.form.controls.email.markAsTouched();
        } else if (!applyServerErrors(this.form, error)) {
          this.toast.error(error.message);
        }
      },
    });
  }
}
