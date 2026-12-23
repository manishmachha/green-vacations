import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import { MonitoringFilters } from '../../../core/models/monitoring.models';
import { AdminMonitoringService } from '../../../core/services/monitoring.service';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';
import { methodTone, statusTone } from './monitoring.utils';

interface RequestFilters extends MonitoringFilters {
  search?: string;
  outcome?: string;
  status?: number;
  sort: string;
  order: 'asc' | 'desc';
}

const STATUS_CODES = [200, 201, 400, 401, 403, 404, 409, 422, 429, 500, 502, 503];

/** The raw request log: every API call with its outcome, speed and (for failures) the reason. */
@Component({
  selector: 'app-monitoring-requests',
  imports: [DatePipe, DecimalPipe, IconComponent, SearchInputComponent, PaginationComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <app-search-input placeholder="Search URL, route, module, error…" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-44" aria-label="Outcome" (change)="list.setFilters({ outcome: $any($event.target).value || undefined })">
        <option value="">All outcomes</option><option value="success">Success</option><option value="client_error">Client errors (4xx)</option><option value="server_error">Server errors (5xx)</option>
      </select>
      <select class="input sm:w-40" aria-label="Status code" (change)="list.setFilters({ status: $any($event.target).value ? +$any($event.target).value : undefined })">
        <option value="">Any status code</option>
        @for (code of codes; track code) { <option [value]="code">{{ code }}</option> }
      </select>
    </div>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="document" title="No requests found" message="Requests are recorded as visitors use the site. Try a wider time range or clear the filters." /> }
    @else {
      <div class="table-wrap">
        <table class="table-base !min-w-[900px]">
          <thead>
            <tr>
              @for (col of columns; track col.key) {
                <th [class.text-right]="col.right" [attr.aria-sort]="aria(col.key)">
                  @if (col.sortable) { <button type="button" class="inline-flex items-center gap-1 uppercase" (click)="sortBy(col.key)">{{ col.label }} <app-icon [name]="sortIcon(col.key)" class="size-3.5" /></button> } @else { {{ col.label }} }
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (r of list.items(); track r.id) {
              <tr>
                <td class="whitespace-nowrap text-xs text-slate-600">{{ r.createdAt | date: 'MMM d, HH:mm:ss' }}</td>
                <td><span class="badge" [class]="methodTone(r.method)">{{ r.method }}</span></td>
                <td class="max-w-[22rem]"><span class="block truncate font-mono text-xs" [title]="r.path">{{ r.path }}</span><span class="block truncate text-xs text-muted" [title]="r.service">{{ r.service }}</span></td>
                <td class="whitespace-nowrap">{{ r.module }}<span class="block text-xs text-muted">{{ r.area === 'admin' ? 'Admin portal' : 'Public site' }}</span></td>
                <td><span class="badge" [class]="statusTone(r.status)">{{ r.status }}</span></td>
                <td class="text-right whitespace-nowrap tabular-nums" [class.text-red-600]="r.durationMs >= 3000">{{ r.durationMs | number }} ms</td>
                <td class="whitespace-nowrap text-xs text-slate-600">{{ r.userId ? '#' + r.userId : 'Visitor' }}</td>
                <td class="max-w-[16rem]">@if (r.errorCode) { <span class="block truncate font-mono text-xs">{{ r.errorCode }}</span><span class="block truncate text-xs text-muted" [title]="r.errorMessage ?? ''">{{ r.errorMessage }}</span> } @else { <span class="text-slate-300">–</span> }</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class MonitoringRequestsComponent {
  private readonly api = inject(AdminMonitoringService);

  readonly filters = input.required<MonitoringFilters>();
  readonly tick = input(0);

  protected readonly codes = STATUS_CODES;
  protected readonly methodTone = methodTone;
  protected readonly statusTone = statusTone;
  protected readonly columns = [
    { key: 'time', label: 'Time', sortable: true, right: false },
    { key: 'method', label: 'Method', sortable: true, right: false },
    { key: 'service', label: 'URL and route', sortable: true, right: false },
    { key: 'module', label: 'Module', sortable: true, right: false },
    { key: 'status', label: 'Status', sortable: true, right: false },
    { key: 'duration', label: 'Duration', sortable: true, right: true },
    { key: 'user', label: 'User', sortable: false, right: false },
    { key: 'error', label: 'Error', sortable: false, right: false },
  ];

  protected readonly list = createPagedList({
    fetch: (query) => this.api.requests(query),
    initialFilters: { range: '24h', sort: 'time', order: 'desc' } as RequestFilters,
    pageSize: 20,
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
      if (first) { first = false; return; }
      untracked(() => this.list.reload());
    });
  }

  protected sortBy(key: string): void {
    const current = this.list.filters();
    const order = current.sort === key ? (current.order === 'desc' ? 'asc' : 'desc') : key === 'time' || key === 'duration' || key === 'status' ? 'desc' : 'asc';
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
