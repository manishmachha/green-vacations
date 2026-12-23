import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiError, FieldError } from '../../core/models/api.models';

/**
 * Copies server-side validation errors (400 VALIDATION_FAILED) onto matching form controls
 * so they render under the right field. Returns true when at least one field was matched.
 */
export function applyServerErrors(form: FormGroup, error: ApiError): boolean {
  if (!Array.isArray(error.details)) return false;
  let matched = false;
  for (const detail of error.details as FieldError[]) {
    const control = form.get(detail.field);
    if (control) {
      control.setErrors({ server: detail.message });
      control.markAsTouched();
      matched = true;
    }
  }
  return matched;
}

const DEFAULT_MESSAGES: Record<string, (error: any) => string> = {
  required: () => 'This field is required.',
  email: () => 'Enter a valid email address.',
  minlength: (e) => `Must be at least ${e.requiredLength} characters.`,
  maxlength: (e) => `Must be at most ${e.requiredLength} characters.`,
  min: (e) => `Must be at least ${e.min}.`,
  max: (e) => `Must be at most ${e.max}.`,
  pattern: () => 'The format is not valid.',
  server: (message: string) => message,
  mismatch: () => 'Values do not match.',
};

/** First user-facing message for a control's current errors, or null. */
export function firstErrorMessage(control: AbstractControl | null | undefined): string | null {
  const errors = control?.errors;
  if (!errors) return null;
  const [key, value] = Object.entries(errors)[0];
  return (DEFAULT_MESSAGES[key] ?? (() => 'This value is not valid.'))(value);
}

/** Marks every control as touched so all errors show after a failed submit. */
export function touchAll(form: AbstractControl): void {
  form.markAllAsTouched();
}
