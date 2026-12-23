import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { applyServerErrors } from '../../shared/utils/form-errors';

/** Sign-in form used by both the customer site and (via route data) the admin portal. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="text-3xl font-semibold">{{ admin ? 'Admin sign in' : 'Welcome back' }}</h1>
    <p class="mt-2 text-slate-600">{{ admin ? 'Sign in with your staff account.' : 'Sign in to see your saved trips and recommendations.' }}</p>

    <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (formError()) {
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{{ formError() }}</div>
      }
      <app-form-field label="Email" for="email" [control]="form.controls.email">
        <input id="email" class="input" type="email" autocomplete="email" formControlName="email" placeholder="you@example.com" />
      </app-form-field>
      <app-form-field label="Password" for="password" [control]="form.controls.password">
        <input id="password" class="input" type="password" autocomplete="current-password" formControlName="password" />
      </app-form-field>
      @if (!admin) {
        <div class="text-right text-sm"><a routerLink="/auth/forgot-password" class="font-medium text-brand-700 hover:underline">Forgot password?</a></div>
      }
      <button type="submit" class="btn-primary w-full" [disabled]="submitting()">
        @if (submitting()) { <app-spinner /> } Sign in
      </button>
    </form>

    @if (!admin) {
      <p class="mt-8 text-center text-sm text-slate-600">New to Green Vacations? <a routerLink="/auth/register" [queryParams]="route.snapshot.queryParams" class="font-semibold text-brand-700 hover:underline">Create an account</a></p>
    }
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly route = inject(ActivatedRoute);
  protected readonly admin = this.route.snapshot.data['variant'] === 'admin';

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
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
    const { email, password } = this.form.getRawValue();
    const request$ = this.admin ? this.auth.adminLogin(email, password) : this.auth.login(email, password);
    request$.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (user) => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        // Only follow same-site return URLs; never an absolute URL from the query string.
        const safeReturn = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : null;
        void this.router.navigateByUrl(safeReturn ?? (user.isAdmin ? '/admin' : '/account'));
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.formError.set(error.message);
      },
    });
  }
}
