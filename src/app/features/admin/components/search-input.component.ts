import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { IconComponent } from '../../../shared/components/icon.component';

/** Debounced search box for admin list toolbars. Emits only when the trimmed text actually changes. */
@Component({
  selector: 'app-search-input',
  imports: [ReactiveFormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block min-w-0 flex-1 sm:max-w-xs' },
  template: `
    <app-icon name="search" class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
    <input type="search" class="input pl-10" [placeholder]="placeholder()" [attr.aria-label]="placeholder()" [formControl]="control" />
  `,
})
export class SearchInputComponent {
  readonly placeholder = input('Search…');
  readonly searchChange = output<string>();
  protected readonly control = new FormControl('', { nonNullable: true });

  constructor() {
    this.control.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged((a, b) => a.trim() === b.trim()), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((value) => this.searchChange.emit(value.trim()));
  }
}
