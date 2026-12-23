import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

/** Small inline loading spinner (inherits text colour). */
@Component({
  selector: 'app-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex', role: 'status', 'aria-label': 'Loading' },
  template: `<span class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>`,
})
export class SpinnerComponent {}

/** Grey shimmering placeholder. Size it with Tailwind classes on the host: `<app-skeleton class="h-4 w-1/2" />`. */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'skeleton block', 'aria-hidden': 'true' },
  template: '',
})
export class SkeletonComponent {}

/** Placeholder shaped like a product card while listings load. */
@Component({
  selector: 'app-product-card-skeleton',
  imports: [SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card block overflow-hidden', 'aria-hidden': 'true' },
  template: `
    <app-skeleton class="aspect-[4/3] w-full !rounded-none" />
    <div class="space-y-3 p-4">
      <app-skeleton class="h-3 w-1/3" />
      <app-skeleton class="h-5 w-4/5" />
      <app-skeleton class="h-3 w-2/3" />
      <div class="flex items-end justify-between pt-2">
        <app-skeleton class="h-6 w-24" />
        <app-skeleton class="h-4 w-16" />
      </div>
    </div>
  `,
})
export class ProductCardSkeletonComponent {}

/** Grid of product card skeletons. */
@Component({
  selector: 'app-product-grid-skeleton',
  imports: [ProductCardSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" [class.xl:grid-cols-3]="compact()">
      @for (_ of placeholders(); track $index) {
        <app-product-card-skeleton />
      }
    </div>
  `,
})
export class ProductGridSkeletonComponent {
  readonly count = input(8);
  readonly compact = input(false);
  protected placeholders() {
    return Array.from({ length: this.count() });
  }
}

/** Skeleton rows for admin tables. */
@Component({
  selector: 'app-table-skeleton',
  imports: [SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-wrap p-4" aria-hidden="true">
      @for (_ of rows(); track $index) {
        <div class="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
          <app-skeleton class="size-10 shrink-0 !rounded-lg" />
          <div class="flex-1 space-y-2">
            <app-skeleton class="h-4 w-2/5" />
            <app-skeleton class="h-3 w-1/4" />
          </div>
          <app-skeleton class="hidden h-6 w-20 sm:block" />
        </div>
      }
    </div>
  `,
})
export class TableSkeletonComponent {
  readonly count = input(6);
  protected rows() {
    return Array.from({ length: this.count() });
  }
}

/** "Nothing here" message with an optional call to action (projected content). */
@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center rounded-card border border-dashed border-slate-300 bg-white px-6 py-14 text-center animate-fade-in">
      <span class="mb-4 grid size-14 place-items-center rounded-full bg-brand-50 text-brand-600">
        <app-icon [name]="icon()" class="size-7" />
      </span>
      <h3 class="font-sans text-lg font-semibold">{{ title() }}</h3>
      @if (message()) {
        <p class="mt-1 max-w-md text-sm text-muted">{{ message() }}</p>
      }
      <div class="mt-5 flex flex-wrap justify-center gap-2"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('search');
  readonly title = input('Nothing to show yet');
  readonly message = input('');
}

/** Failure message with a retry button. */
@Component({
  selector: 'app-error-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center rounded-card border border-red-100 bg-red-50/60 px-6 py-12 text-center animate-fade-in" role="alert">
      <span class="mb-3 grid size-12 place-items-center rounded-full bg-red-100 text-red-600">
        <app-icon name="warning" class="size-6" />
      </span>
      <h3 class="font-sans text-lg font-semibold text-red-900">{{ title() }}</h3>
      <p class="mt-1 max-w-md text-sm text-red-800/80">{{ message() }}</p>
      <button type="button" class="btn-secondary btn-sm mt-5" (click)="retry.emit()">
        <app-icon name="refresh" class="size-4" /> Try again
      </button>
    </div>
  `,
})
export class ErrorStateComponent {
  readonly title = input('We couldn’t load this');
  readonly message = input('Please check your connection and try again.');
  readonly retry = output<void>();
}
