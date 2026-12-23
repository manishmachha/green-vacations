import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon.component';

/** Read-only row of five stars, supporting half fills through a clipped overlay. */
@Component({
  selector: 'app-star-row',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex gap-0.5" [attr.aria-label]="value() + ' out of 5 stars'" role="img">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        <span class="relative inline-flex">
          <app-icon name="star" [filled]="true" [class]="'text-slate-200 ' + size()" />
          <span class="absolute inset-0 overflow-hidden" [style.width.%]="fill(n)">
            <app-icon name="star" [filled]="true" [class]="'text-amber-400 ' + size()" />
          </span>
        </span>
      }
    </span>
  `,
})
export class StarRowComponent {
  readonly value = input.required<number>();
  readonly size = input('size-4');
  protected fill(n: number): number {
    return Math.max(0, Math.min(1, this.value() - (n - 1))) * 100;
  }
}

/** Clickable 1–5 star input usable with formControlName. Keyboard: arrow keys change the value. */
@Component({
  selector: 'app-star-input',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StarInputComponent), multi: true }],
  template: `
    <div class="inline-flex gap-1" role="radiogroup" aria-label="Rating" (mouseleave)="hover.set(0)">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        <button type="button" role="radio" [attr.aria-checked]="value() === n" [attr.aria-label]="n + ' star' + (n > 1 ? 's' : '')"
                class="rounded p-0.5 transition hover:scale-125 active:scale-95" (mouseenter)="hover.set(n)" (click)="set(n)"
                (keydown.arrowRight)="set(value() + 1)" (keydown.arrowLeft)="set(value() - 1)">
          <app-icon name="star" [filled]="true" class="size-8 transition-colors" [class]="n <= (hover() || value()) ? 'text-amber-400' : 'text-slate-200'" />
        </button>
      }
    </div>
  `,
})
export class StarInputComponent implements ControlValueAccessor {
  readonly hover = signal(0);
  protected readonly value = signal(0);
  private onChange: (value: number) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: number | null): void {
    this.value.set(value ?? 0);
  }
  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  protected set(next: number): void {
    const clamped = Math.max(1, Math.min(5, next));
    this.value.set(clamped);
    this.onChange(clamped);
    this.onTouched();
  }
}
