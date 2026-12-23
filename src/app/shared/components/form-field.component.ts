import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { map, of, startWith, switchMap } from 'rxjs';
import { firstErrorMessage } from '../utils/form-errors';

/**
 * Label + control + validation message. Pass the form control so the error shows
 * automatically once the field is touched; the actual input/select/textarea is projected.
 */
@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (label()) {
      <label class="mb-1.5 block text-sm font-medium text-slate-700" [attr.for]="for()">
        {{ label() }}
        @if (required()) { <span class="text-red-500" aria-hidden="true">*</span> }
      </label>
    }
    <ng-content />
    @if (error(); as message) {
      <p class="mt-1.5 animate-fade-in text-xs text-red-600" role="alert">{{ message }}</p>
    } @else if (hint()) {
      <p class="mt-1.5 text-xs text-muted">{{ hint() }}</p>
    }
  `,
})
export class FormFieldComponent {
  readonly label = input('');
  readonly hint = input('');
  readonly for = input<string | null>(null);
  readonly required = input(false);
  readonly control = input<AbstractControl | null>(null);

  private readonly state = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control
          ? control.events.pipe(
              startWith(null),
              map(() => (control.touched || control.dirty ? firstErrorMessage(control) : null)),
            )
          : of(null),
      ),
    ),
    { initialValue: null },
  );

  protected readonly error = computed(() => this.state());
}
