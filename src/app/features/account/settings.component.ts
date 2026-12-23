import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { Category } from '../../core/models/catalog.models';
import { AccountService, CatalogService } from '../../core/services/catalog.service';
import { SpinnerComponent } from '../../shared/components/feedback.components';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { ToastService } from '../../shared/services/toast.service';
import { applyServerErrors } from '../../shared/utils/form-errors';

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid max-w-2xl gap-6">
      <section class="card space-y-4 p-6 sm:p-8">
        <div>
          <h2 class="title-sub">Travel preferences</h2>
          <p class="mt-1 text-sm text-muted">Choose what you love and we’ll tune your “For you” recommendations.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @for (category of categories(); track category.id) {
            <button type="button" class="chip" [class.chip-active]="selected().includes(category.id)" [attr.aria-pressed]="selected().includes(category.id)" (click)="togglePreference(category.id)">{{ category.name }}</button>
          }
        </div>
        <div class="flex justify-end"><button type="button" class="btn-primary" [disabled]="savingPrefs()" (click)="savePreferences()">@if (savingPrefs()) { <app-spinner /> } Save preferences</button></div>
      </section>

      <form class="card space-y-5 p-6 sm:p-8" [formGroup]="passwordForm" (ngSubmit)="changePassword()" novalidate>
        <h2 class="title-sub">Change password</h2>
        <app-form-field label="Current password" for="current" [control]="passwordForm.controls.currentPassword"><input id="current" class="input" type="password" autocomplete="current-password" formControlName="currentPassword" /></app-form-field>
        <app-form-field label="New password" for="next" hint="At least 8 characters with a letter and a number." [control]="passwordForm.controls.newPassword"><input id="next" class="input" type="password" autocomplete="new-password" formControlName="newPassword" /></app-form-field>
        <div class="flex justify-end"><button type="submit" class="btn-primary" [disabled]="savingPassword()">@if (savingPassword()) { <app-spinner /> } Update password</button></div>
      </form>
    </div>
  `,
})
export class SettingsComponent {
  private readonly auth = inject(AuthService);
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly selected = signal<number[]>(this.auth.user()?.preferences.categoryIds ?? []);
  protected readonly savingPrefs = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordForm = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
  });

  constructor() {
    inject(CatalogService).categories().subscribe({ next: (list) => this.categories.set(list), error: () => undefined });
  }

  protected togglePreference(id: number): void {
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  }

  protected savePreferences(): void {
    this.savingPrefs.set(true);
    this.account.updateProfile({ preferences: { categoryIds: this.selected() } }).pipe(finalize(() => this.savingPrefs.set(false))).subscribe({
      next: (user) => {
        this.auth.updateUser(user);
        this.toast.success('Preferences saved.');
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.account.changePassword(currentPassword, newPassword).pipe(finalize(() => this.savingPassword.set(false))).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.toast.success('Password updated.');
      },
      error: (error: ApiError) => {
        if (error.code === 'INVALID_CREDENTIALS') {
          this.passwordForm.controls.currentPassword.setErrors({ server: 'Current password is incorrect.' });
          this.passwordForm.controls.currentPassword.markAsTouched();
        } else if (!applyServerErrors(this.passwordForm, error)) {
          this.toast.error(error.message);
        }
      },
    });
  }
}
