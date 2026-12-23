import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

/** Mirrors the backend password rule so users get feedback before submitting. */
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="text-3xl font-semibold">Create your account</h1>
    <p class="mt-2 text-slate-600">Save trips, get personalised picks and keep your history in one place.</p>

    <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (formError()) {
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{{ formError() }}</div>
      }
      <div class="grid gap-5 sm:grid-cols-2">
        <app-form-field label="First name" for="firstName" [control]="form.controls.firstName">
          <input id="firstName" class="input" autocomplete="given-name" formControlName="firstName" />
        </app-form-field>
        <app-form-field label="Last name" for="lastName" [control]="form.controls.lastName">
          <input id="lastName" class="input" autocomplete="family-name" formControlName="lastName" />
        </app-form-field>
      </div>
      <app-form-field label="Email" for="email" [control]="form.controls.email">
        <input id="email" class="input" type="email" autocomplete="email" formControlName="email" />
      </app-form-field>
      <app-form-field label="Phone" for="phone" hint="Include your country code, e.g. +91 98765 43210." [control]="form.controls.phone">
        <input id="phone" class="input" type="tel" autocomplete="tel" formControlName="phone" />
      </app-form-field>
      <app-form-field label="Password" for="password" hint="At least 8 characters with a letter and a number." [control]="form.controls.password">
        <input id="password" class="input" type="password" autocomplete="new-password" formControlName="password" />
      </app-form-field>
      <button type="submit" class="btn-primary w-full" [disabled]="submitting()">
        @if (submitting()) { <app-spinner /> } Create account
      </button>
    </form>
    <p class="mt-8 text-center text-sm text-slate-600">Already have an account? <a routerLink="/auth/login" [queryParams]="route.snapshot.queryParams" class="font-semibold text-brand-700 hover:underline">Sign in</a></p>
  `,
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly route = inject(ActivatedRoute);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,30}$/)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(PASSWORD_PATTERN)]],
  });
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    this.auth.register(this.form.getRawValue()).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (user) => {
        this.toast.success(`Welcome to Green Vacations, ${user.firstName}!`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        void this.router.navigateByUrl(returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/account');
      },
      error: (error: ApiError) => {
        if (error.code === 'DUPLICATE_EMAIL') {
          this.form.controls.email.setErrors({ server: error.message });
          this.form.controls.email.markAsTouched();
        } else if (!applyServerErrors(this.form, error)) {
          this.formError.set(error.message);
        }
      },
    });
  }
}
