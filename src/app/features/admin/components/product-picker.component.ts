import { ChangeDetectionStrategy, Component, DestroyRef, forwardRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, startWith, switchMap } from 'rxjs';
import { AdminProductRow } from '../../../core/models/admin.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { IconComponent } from '../../../shared/components/icon.component';

/**
 * Multi-select of products with search. Value is the ordered list of product ids,
 * so it is used both for offers (membership) and collections (display order).
 */
@Component({
  selector: 'app-product-picker',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ProductPickerComponent), multi: true }],
  template: `
    @if (selected().length) {
      <ul class="mb-3 flex flex-wrap gap-2">
        @for (id of selected(); track id) {
          <li class="chip chip-active gap-2 !pr-2">
            {{ titles()[id] ?? 'Package #' + id }}
            <button type="button" class="rounded-full p-0.5 hover:bg-brand-100" (click)="toggle(id)" [attr.aria-label]="'Remove ' + (titles()[id] ?? id)">
              <app-icon name="close" class="size-3.5" />
            </button>
          </li>
        }
      </ul>
    }
    <div class="relative">
      <app-icon name="search" class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
      <input class="input pl-9" type="search" placeholder="Search packages to add…" (input)="search$.next($any($event.target).value)" />
    </div>
    <ul class="rounded-xl mt-2 max-h-64 divide-y divide-line overflow-y-auto border border-line bg-white">
      @for (product of results(); track product.id) {
        <li>
          <label class="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition hover:bg-slate-50">
            <input type="checkbox" class="size-4 rounded border-slate-300 accent-brand-600" [checked]="selected().includes(product.id)" (change)="toggle(product.id)" />
            <span class="flex-1">{{ product.title }}</span>
            <span class="text-xs text-muted capitalize">{{ product.status }}</span>
          </label>
        </li>
      } @empty {
        <li class="px-3 py-6 text-center text-sm text-muted">{{ loading() ? 'Searching…' : 'No packages found.' }}</li>
      }
    </ul>
  `,
})
export class ProductPickerComponent implements ControlValueAccessor {
  private readonly admin = inject(AdminApiService);

  protected readonly selected = signal<number[]>([]);
  protected readonly results = signal<AdminProductRow[]>([]);
  protected readonly titles = signal<Record<number, string>>({});
  protected readonly loading = signal(true);
  protected readonly search$ = new Subject<string>();
  private onChange: (value: number[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    this.search$
      .pipe(
        startWith(''),
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((search) => {
          this.loading.set(true);
          return this.admin.products({ search, page: 1, pageSize: 20, sort: 'title' });
        }),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((page) => {
        this.results.set(page.items);
        this.remember(page.items);
        this.loading.set(false);
      });
  }

  writeValue(value: number[] | null): void {
    const ids = value ?? [];
    this.selected.set(ids);
    // Titles of already-selected products may not be in the first search page.
    const unknown = ids.filter((id) => !(id in this.titles()));
    if (unknown.length) {
      this.admin.products({ ids: unknown.join(','), page: 1, pageSize: 100 }).subscribe((page) => this.remember(page.items));
    }
  }
  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  protected toggle(id: number): void {
    const next = this.selected().includes(id) ? this.selected().filter((value) => value !== id) : [...this.selected(), id];
    this.selected.set(next);
    this.onChange(next);
    this.onTouched();
  }

  private remember(products: AdminProductRow[]): void {
    this.titles.update((known) => ({ ...known, ...Object.fromEntries(products.map((p) => [p.id, p.title])) }));
  }
}
