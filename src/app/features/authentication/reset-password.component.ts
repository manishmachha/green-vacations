import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="text-3xl font-semibold">Choose a new password</h1>
    @if (!token()) {
      <p class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">This reset link is missing its token. Request a new one.</p>
      <a routerLink="/auth/forgot-password" class="btn-primary mt-6">Request a new link</a>
    } @else {
      <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (formError()) {
          <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{{ formError() }}</div>
        }
        <app-form-field label="New password" for="password" hint="At least 8 characters with a letter and a number." [control]="form.controls.password">
          <input id="password" class="input" type="password" autocomplete="new-password" formControlName="password" />
        </app-form-field>
        <app-form-field label="Confirm password" for="confirm" [control]="form.controls.confirm">
          <input id="confirm" class="input" type="password" autocomplete="new-password" formControlName="confirm" />
        </app-form-field>
        <button type="submit" class="btn-primary w-full" [disabled]="submitting()">@if (submitting()) { <app-spinner /> } Reset password</button>
      </form>
    }
  `,
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Bound from the `?token=` query parameter by the router. */
  readonly token = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
      confirm: ['', Validators.required],
    },
    {
      validators: (group) =>
        group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true },
    },
  );
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    // Show the "passwords do not match" message on the confirm field.
    this.form.controls.confirm.addValidators((control) => (control.value === this.form.controls.password.value ? null : { mismatch: true }));
    this.form.controls.password.valueChanges.subscribe(() => this.form.controls.confirm.updateValueAndValidity());
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    this.auth.resetPassword(this.token()!, this.form.getRawValue().password).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.toast.success('Password updated. Please sign in.');
        void this.router.navigate(['/auth/login']);
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.formError.set(error.message);
      },
    });
  }
}
