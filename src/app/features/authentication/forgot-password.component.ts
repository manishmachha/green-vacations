import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { applyServerErrors } from '../../shared/utils/form-errors';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, SpinnerComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (sent()) {
      <div class="text-center animate-fade-in">
        <span class="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-brand-50 text-brand-600"><app-icon name="mail" class="size-7" /></span>
        <h1 class="text-2xl font-semibold">Check your inbox</h1>
        <p class="mt-2 text-slate-600">If an account exists for that email, we’ve sent a link to reset your password. It stays valid for one hour.</p>
        <a routerLink="/auth/login" class="btn-secondary mt-8">Back to sign in</a>
      </div>
    } @else {
      <h1 class="text-3xl font-semibold">Forgot your password?</h1>
      <p class="mt-2 text-slate-600">Enter your email and we’ll send you a reset link.</p>
      <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-form-field label="Email" for="email" [control]="form.controls.email">
          <input id="email" class="input" type="email" autocomplete="email" formControlName="email" />
        </app-form-field>
        <button type="submit" class="btn-primary w-full" [disabled]="submitting()">@if (submitting()) { <app-spinner /> } Send reset link</button>
      </form>
      <p class="mt-8 text-center text-sm"><a routerLink="/auth/login" class="font-semibold text-brand-700 hover:underline">Back to sign in</a></p>
    }
  `,
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);
  protected readonly form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly submitting = signal(false);
  protected readonly sent = signal(false);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.auth.forgotPassword(this.form.getRawValue().email).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => this.sent.set(true),
      error: (error: ApiError) => applyServerErrors(this.form, error),
    });
  }
}
