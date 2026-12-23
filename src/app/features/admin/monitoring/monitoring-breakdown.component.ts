import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonitoringFilters, BreakdownBy } from '../../../core/models/monitoring.models';
import { AdminMonitoringService } from '../../../core/services/monitoring.service';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';
import { failureTone, methodTone, rateTone } from './monitoring.utils';

interface BreakdownFilters extends MonitoringFilters {
  by: BreakdownBy;
  search?: string;
  hasFailures?: boolean;
  sort: string;
  order: 'asc' | 'desc';
}

const VIEWS: { id: BreakdownBy; label: string; hint: string }[] = [
  { id: 'module', label: 'Module', hint: 'Business areas such as Bookings or Authentication' },
  { id: 'service', label: 'Service', hint: 'Route patterns such as /bookings/:reference' },
  { id: 'method', label: 'Method', hint: 'GET, POST, PUT, PATCH and DELETE' },
  { id: 'endpoint', label: 'Endpoint', hint: 'Each method and service combination' },
];

/** Success and failure rates grouped by module, service, method or endpoint, with search, sort, filter and paging. */
@Component({
  selector: 'app-monitoring-breakdown',
  imports: [DatePipe, DecimalPipe, FormsModule, IconComponent, SearchInputComponent, PaginationComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div class="rounded-xl inline-flex border border-line bg-white p-1" role="group" aria-label="Group by">
        @for (v of views; track v.id) {
          <button type="button" class="rounded-lg px-3.5 py-1.5 text-sm font-medium transition" [title]="v.hint" [attr.aria-pressed]="list.filters().by === v.id"
            [class]="list.filters().by === v.id ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'" (click)="setBy(v.id)">{{ v.label }}</button>
        }
      </div>
      <app-search-input placeholder="Search module, service or route…" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <label class="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" class="size-4 accent-brand-600" [ngModel]="list.filters().hasFailures ?? false" (ngModelChange)="list.setFilters({ hasFailures: $event || undefined })" /> Only with server errors
      </label>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="chart" title="No requests match" message="Try a wider time range or clear the filters." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base !min-w-[900px]">
          <thead>
            <tr>
              <th [attr.aria-sort]="aria('name')"><button type="button" class="inline-flex items-center gap-1 uppercase" (click)="sortBy('name')">{{ nameHeader() }} <app-icon [name]="sortIcon('name')" class="size-3.5" /></button></th>
              @for (col of columns; track col.key) {
                <th class="text-right" [attr.aria-sort]="aria(col.key)"><button type="button" class="inline-flex items-center gap-1 uppercase" (click)="sortBy(col.key)">{{ col.label }} <app-icon [name]="sortIcon(col.key)" class="size-3.5" /></button></th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of list.items(); track $index) {
              <tr>
                <td>
                  @switch (list.filters().by) {
                    @case ('module') { <span class="font-medium">{{ row.module }}</span> }
                    @case ('service') { <span class="font-mono text-xs">{{ row.service }}</span><span class="block text-xs text-muted">{{ row.module }}</span> }
                    @case ('method') { <span class="badge" [class]="methodTone(row.method ?? '')">{{ row.method }}</span> }
                    @default { <span class="badge mr-2" [class]="methodTone(row.method ?? '')">{{ row.method }}</span><span class="font-mono text-xs">{{ row.service }}</span><span class="block text-xs text-muted">{{ row.module }}</span> }
                  }
                </td>
                <td class="text-right tabular-nums">{{ row.total | number }}</td>
                <td class="text-right tabular-nums text-green-700">{{ row.success | number }}</td>
                <td class="text-right tabular-nums text-amber-600">{{ row.clientErrors | number }}</td>
                <td class="text-right font-medium tabular-nums" [class]="row.serverErrors ? 'text-red-600' : 'text-slate-400'">{{ row.serverErrors | number }}</td>
                <td class="text-right">
                  <div class="ml-auto flex w-32 items-center justify-end gap-2">
                    <span class="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100"><span class="block h-full bg-green-600" [style.width.%]="row.successRate"></span></span>
                    <span class="w-12 font-medium tabular-nums" [class]="rateTone(row.successRate, row.total)">{{ row.successRate | number: '1.0-1' }}%</span>
                  </div>
                </td>
                <td class="text-right font-medium tabular-nums" [class]="failureTone(row.failureRate)">{{ row.failureRate | number: '1.0-2' }}%</td>
                <td class="text-right tabular-nums">{{ row.avgMs | number }} ms</td>
                <td class="text-right tabular-nums text-slate-600">{{ row.maxMs | number }} ms</td>
                <td class="whitespace-nowrap text-right text-xs text-muted">{{ row.lastSeen | date: 'MMM d, HH:mm:ss' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class MonitoringBreakdownComponent {
  private readonly api = inject(AdminMonitoringService);

  readonly filters = input.required<MonitoringFilters>();
  readonly tick = input(0);

  protected readonly views = VIEWS;
  protected readonly methodTone = methodTone;
  protected readonly rateTone = rateTone;
  protected readonly failureTone = failureTone;
  protected readonly columns = [
    { key: 'total', label: 'Requests' },
    { key: 'success', label: 'Success' },
    { key: 'clientErrors', label: 'Client err.' },
    { key: 'serverErrors', label: 'Failed' },
    { key: 'successRate', label: 'Success rate' },
    { key: 'failureRate', label: 'Failure rate' },
    { key: 'avgMs', label: 'Avg time' },
    { key: 'maxMs', label: 'Slowest' },
    { key: 'lastSeen', label: 'Last seen' },
  ];

  protected readonly list = createPagedList({
    fetch: (query) => this.api.breakdown(query),
    initialFilters: { range: '24h', by: 'module', sort: 'total', order: 'desc' } as BreakdownFilters,
    pageSize: 15,
    autoLoad: false,
  });

  constructor() {
    effect(() => {
      const shared = this.filters();
      untracked(() => this.list.setFilters({ range: shared.range, module: shared.module, area: shared.area, method: shared.method }));
    });
    let first = true;
    effect(() => {
      this.tick();
      // Skip the initial run: the filters effect above already performs the first load.
      if (first) { first = false; return; }
      untracked(() => this.list.reload());
    });
  }

  protected nameHeader(): string {
    return { module: 'Module', service: 'Service (route)', method: 'Method', endpoint: 'Endpoint' }[this.list.filters().by];
  }

  protected setBy(by: BreakdownBy): void {
    this.list.setFilters({ by, sort: 'total', order: 'desc' });
  }

  protected sortBy(key: string): void {
    const current = this.list.filters();
    // First click sorts descending (biggest first), the second flips it; names start ascending.
    const order = current.sort === key ? (current.order === 'desc' ? 'asc' : 'desc') : key === 'name' ? 'asc' : 'desc';
    this.list.setFilters({ sort: key, order });
  }

  protected sortIcon(key: string): string {
    const f = this.list.filters();
    return f.sort !== key ? 'arrow-up-down' : f.order === 'asc' ? 'arrow-up' : 'arrow-down';
  }

  protected aria(key: string): 'ascending' | 'descending' | 'none' {
    const f = this.list.filters();
    return f.sort !== key ? 'none' : f.order === 'asc' ? 'ascending' : 'descending';
  }
}
