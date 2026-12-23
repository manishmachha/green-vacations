import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { AccountService } from '../../core/services/catalog.service';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card max-w-2xl space-y-5 p-6 sm:p-8" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div>
        <h2 class="title-sub">Personal information</h2>
        <p class="mt-1 text-sm text-muted">Your email is your sign-in and cannot be changed here.</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        <app-form-field label="First name" for="firstName" [required]="true" [control]="form.controls.firstName"><input id="firstName" class="input" formControlName="firstName" autocomplete="given-name" /></app-form-field>
        <app-form-field label="Last name" for="lastName" [required]="true" [control]="form.controls.lastName"><input id="lastName" class="input" formControlName="lastName" autocomplete="family-name" /></app-form-field>
      </div>
      <app-form-field label="Email" for="email"><input id="email" class="input" [value]="auth.user()?.email" disabled /></app-form-field>
      <app-form-field label="Phone" for="phone" [required]="true" hint="Include your country code." [control]="form.controls.phone"><input id="phone" class="input" type="tel" formControlName="phone" autocomplete="tel" /></app-form-field>
      <div class="flex justify-end"><button type="submit" class="btn-primary" [disabled]="saving() || form.pristine">@if (saving()) { <app-spinner /> } Save changes</button></div>
    </form>
  `,
})
export class ProfileComponent {
  protected readonly auth = inject(AuthService);
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [this.auth.user()?.firstName ?? '', [Validators.required, Validators.maxLength(80)]],
    lastName: [this.auth.user()?.lastName ?? '', [Validators.required, Validators.maxLength(80)]],
    phone: [this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,30}$/)]],
  });
  protected readonly saving = signal(false);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const { firstName, lastName, phone } = this.form.getRawValue();
    this.account.updateProfile({ firstName, lastName, phone }).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (user) => {
        this.auth.updateUser(user);
        this.form.markAsPristine();
        this.toast.success('Profile updated.');
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
      },
    });
  }
}
