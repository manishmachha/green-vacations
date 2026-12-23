import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MonitoringFilters, MonitoringRange } from '../../../core/models/monitoring.models';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { MonitoringBreakdownComponent } from './monitoring-breakdown.component';
import { MonitoringHealthComponent } from './monitoring-health.component';
import { MonitoringOverviewComponent } from './monitoring-overview.component';
import { MonitoringRequestsComponent } from './monitoring-requests.component';
import { METHOD_OPTIONS, MODULE_OPTIONS, RANGE_OPTIONS } from './monitoring.utils';

type Tab = 'overview' | 'breakdown' | 'requests' | 'health';

/** System monitoring: one filter bar drives four views (overview, breakdown, request log, health). */
@Component({
  selector: 'app-admin-monitoring',
  imports: [FormsModule, IconComponent, PageHeaderComponent, MonitoringOverviewComponent, MonitoringBreakdownComponent, MonitoringRequestsComponent, MonitoringHealthComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="System monitoring" subtitle="Health, success and failure rates for every module, service and method.">
      <label class="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" class="size-4 accent-brand-600" [ngModel]="autoRefresh()" (ngModelChange)="autoRefresh.set($event)" /> Auto-refresh (30 s)
      </label>
      <button type="button" class="btn-secondary btn-sm" (click)="refresh()"><app-icon name="refresh" class="size-4" /> Refresh</button>
    </app-page-header>

    <div class="card mb-5 flex flex-wrap items-end gap-3 p-4">
      <div class="min-w-36">
        <label class="mb-1 block text-xs font-medium text-muted" for="mon-range">Time range</label>
        <select id="mon-range" class="input" [ngModel]="range()" (ngModelChange)="range.set($event)">
          @for (option of ranges; track option.value) { <option [value]="option.value">{{ option.label }}</option> }
        </select>
      </div>
      <div class="min-w-40">
        <label class="mb-1 block text-xs font-medium text-muted" for="mon-module">Module</label>
        <select id="mon-module" class="input" [ngModel]="module()" (ngModelChange)="module.set($event)">
          <option value="">All modules</option>
          @for (m of modules; track m) { <option [value]="m">{{ m }}</option> }
        </select>
      </div>
      <div class="min-w-32">
        <label class="mb-1 block text-xs font-medium text-muted" for="mon-area">Area</label>
        <select id="mon-area" class="input" [ngModel]="area()" (ngModelChange)="area.set($event)">
          <option value="">Site and admin</option><option value="public">Public site</option><option value="admin">Admin portal</option>
        </select>
      </div>
      <div class="min-w-32">
        <label class="mb-1 block text-xs font-medium text-muted" for="mon-method">HTTP method</label>
        <select id="mon-method" class="input" [ngModel]="method()" (ngModelChange)="method.set($event)">
          <option value="">All methods</option>
          @for (m of methods; track m) { <option [value]="m">{{ m }}</option> }
        </select>
      </div>
      @if (hasFilters()) { <button type="button" class="btn-ghost btn-sm" (click)="clear()">Clear filters</button> }
    </div>

    <div class="mb-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Monitoring views">
      @for (t of tabs; track t.id) {
        <button type="button" role="tab" class="-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition" [attr.aria-selected]="tab() === t.id"
          [class]="tab() === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'" (click)="tab.set(t.id)">
          <app-icon [name]="t.icon" class="size-4" /> {{ t.label }}
        </button>
      }
    </div>

    @switch (tab()) {
      @case ('overview') { <app-monitoring-overview [filters]="filters()" [tick]="tick()" (drill)="drill($event)" /> }
      @case ('breakdown') { <app-monitoring-breakdown [filters]="filters()" [tick]="tick()" /> }
      @case ('requests') { <app-monitoring-requests [filters]="filters()" [tick]="tick()" /> }
      @case ('health') { <app-monitoring-health [range]="range()" [tick]="tick()" /> }
    }
  `,
})
export class AdminMonitoringComponent {
  protected readonly ranges = RANGE_OPTIONS;
  protected readonly modules = MODULE_OPTIONS;
  protected readonly methods = METHOD_OPTIONS;
  protected readonly tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'chart' },
    { id: 'breakdown', label: 'Module, service & method', icon: 'layers' },
    { id: 'requests', label: 'Request log', icon: 'document' },
    { id: 'health', label: 'Health', icon: 'shield' },
  ];

  protected readonly tab = signal<Tab>('overview');
  protected readonly range = signal<MonitoringRange>('24h');
  protected readonly module = signal('');
  protected readonly area = signal('');
  protected readonly method = signal('');
  protected readonly autoRefresh = signal(false);
  /** Bumped to make the visible tab reload (button or auto-refresh). */
  protected readonly tick = signal(0);

  protected readonly filters = computed<MonitoringFilters>(() => ({
    range: this.range(),
    module: this.module() || undefined,
    area: (this.area() || undefined) as MonitoringFilters['area'],
    method: this.method() || undefined,
  }));
  protected readonly hasFilters = computed(() => !!(this.module() || this.area() || this.method()));

  constructor() {
    // The interval exists only while auto-refresh is on, and is cleared on toggle-off or destroy.
    effect((onCleanup) => {
      if (!this.autoRefresh()) return;
      const id = setInterval(() => this.refresh(), 30_000);
      onCleanup(() => clearInterval(id));
    });
  }

  protected refresh(): void {
    this.tick.update((n) => n + 1);
  }

  protected clear(): void {
    this.module.set('');
    this.area.set('');
    this.method.set('');
  }

  /** Clicking a module or failing endpoint in the overview narrows every view to it. */
  protected drill(target: { module?: string; method?: string }): void {
    if (target.module !== undefined) this.module.set(target.module);
    if (target.method !== undefined) this.method.set(target.method);
    this.tab.set('breakdown');
  }
}
