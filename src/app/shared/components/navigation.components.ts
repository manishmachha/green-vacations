import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Pagination } from '../../core/models/api.models';
import { IconComponent } from './icon.component';

export interface Crumb {
  label: string;
  link?: string | unknown[];
}

@Component({
  selector: 'app-breadcrumbs',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Breadcrumb">
      <ol class="flex flex-wrap items-center gap-1 text-sm text-muted">
        @for (crumb of items(); track $index; let last = $last) {
          <li class="flex items-center gap-1">
            @if (crumb.link && !last) {
              <a [routerLink]="crumb.link" class="transition hover:text-brand-700">{{ crumb.label }}</a>
              <app-icon name="chevron-right" class="size-3.5" />
            } @else {
              <span class="font-medium text-ink" [attr.aria-current]="last ? 'page' : null">{{ crumb.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class BreadcrumbsComponent {
  readonly items = input.required<Crumb[]>();
}

export interface TabLink {
  label: string;
  link: string | unknown[];
  icon?: string;
  /** Overrides the nav-wide `exact` setting for this tab. */
  exact?: boolean;
}

/** Route-based tab bar (account pages, CMS sections). Scrolls horizontally on small screens. */
@Component({
  selector: 'app-tab-nav',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Sections">
      <ul class="flex min-w-max gap-1 border-b border-line">
        @for (tab of tabs(); track tab.label) {
          <li>
            <a [routerLink]="tab.link" routerLinkActive="!border-brand-600 !text-brand-700" [routerLinkActiveOptions]="{ exact: tab.exact ?? exact() }"
               class="-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-4 py-3 text-sm font-medium text-slate-600 transition hover:text-ink">
              @if (tab.icon) { <app-icon [name]="tab.icon" class="size-4" /> }
              {{ tab.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class TabNavComponent {
  readonly tabs = input.required<TabLink[]>();
  readonly exact = input(false);
}

/** Page navigation with a range summary, used by admin tables. */
@Component({
  selector: 'app-pagination',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = pagination();
    @if (p && p.totalRecords > 0) {
      <div class="flex flex-col items-center justify-between gap-3 py-4 text-sm sm:flex-row">
        <p class="text-muted">
          Showing <span class="font-medium text-ink">{{ from() }}–{{ to() }}</span> of
          <span class="font-medium text-ink">{{ p.totalRecords }}</span>
        </p>
        @if (p.totalPages > 1) {
          <nav class="flex items-center gap-1" aria-label="Pagination">
            <button type="button" class="btn-ghost btn-sm" [disabled]="p.page <= 1" (click)="pageChange.emit(p.page - 1)" aria-label="Previous page">
              <app-icon name="chevron-left" class="size-4" /> <span class="hidden sm:inline">Prev</span>
            </button>
            @for (n of pages(); track $index) {
              @if (n === null) {
                <span class="px-1 text-muted">…</span>
              } @else {
                <button type="button" class="size-9 rounded-lg text-sm font-medium transition"
                        [class]="n === p.page ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
                        [attr.aria-current]="n === p.page ? 'page' : null" (click)="pageChange.emit(n)">{{ n }}</button>
              }
            }
            <button type="button" class="btn-ghost btn-sm" [disabled]="p.page >= p.totalPages" (click)="pageChange.emit(p.page + 1)" aria-label="Next page">
              <span class="hidden sm:inline">Next</span> <app-icon name="chevron-right" class="size-4" />
            </button>
          </nav>
        }
      </div>
    }
  `,
})
export class PaginationComponent {
  readonly pagination = input.required<Pagination | null>();
  readonly pageChange = output<number>();

  protected readonly from = computed(() => {
    const p = this.pagination();
    return p ? (p.page - 1) * p.pageSize + 1 : 0;
  });
  protected readonly to = computed(() => {
    const p = this.pagination();
    return p ? Math.min(p.page * p.pageSize, p.totalRecords) : 0;
  });

  /** Window of page numbers around the current one, with null marking gaps. */
  protected readonly pages = computed<(number | null)[]>(() => {
    const p = this.pagination();
    if (!p) return [];
    const wanted = new Set([1, p.totalPages, p.page - 1, p.page, p.page + 1]);
    const sorted = [...wanted].filter((n) => n >= 1 && n <= p.totalPages).sort((a, b) => a - b);
    const result: (number | null)[] = [];
    sorted.forEach((n, index) => {
      if (index > 0 && n - sorted[index - 1] > 1) result.push(null);
      result.push(n);
    });
    return result;
  });
}
