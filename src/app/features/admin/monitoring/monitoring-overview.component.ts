import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { MonitoringFilters, MonitoringOverview } from '../../../core/models/monitoring.models';
import { AdminMonitoringService } from '../../../core/services/monitoring.service';
import { CHART_COLORS, DonutChartComponent, DonutSlice, LineChartComponent, LineSeries, RateBarsComponent, RateRow, StackedBarChartComponent } from '../../../shared/components/chart.components';
import { ErrorStateComponent, SkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { deltaText, failureTone, formatUptime, methodTone, rateTone, statusTone } from './monitoring.utils';

/** Pie slices: the biggest few are named, the rest are grouped so the legend stays readable. */
function toSlices(rows: { label: string; value: number }[], keep = 6): DonutSlice[] {
  const sorted = rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, keep).map((r, i) => ({ ...r, color: CHART_COLORS.categories[i % CHART_COLORS.categories.length] }));
  const rest = sorted.slice(keep).reduce((sum, r) => sum + r.value, 0);
  return rest > 0 ? [...top, { label: 'Other', value: rest, color: CHART_COLORS.neutral }] : top;
}

@Component({
  selector: 'app-monitoring-overview',
  imports: [DatePipe, DecimalPipe, IconComponent, ErrorStateComponent, SkeletonComponent, StackedBarChartComponent, LineChartComponent, DonutChartComponent, RateBarsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (!data()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (_ of [1, 2, 3, 4, 5, 6]; track $index) { <app-skeleton class="h-28 w-full " /> }</div>
      <app-skeleton class="mt-6 h-80 w-full " />
    } @else if (data(); as d) {
      <!-- Health banner -->
      <div class="mb-5 flex flex-wrap items-center gap-3 border px-4 py-3 text-sm" [class]="bannerTone()" role="status">
        <app-icon [name]="d.health.status === 'ok' ? 'check-circle' : d.health.status === 'degraded' ? 'warning' : 'x-circle'" class="size-5 shrink-0" />
        <p class="font-semibold">{{ d.health.status === 'ok' ? 'All systems healthy' : d.health.status === 'degraded' ? 'Performance degraded' : 'System down' }}</p>
        <p class="min-w-0 flex-1">
          @if (d.health.reasons.length) { {{ d.health.reasons.join(' ') }} } @else { Database responding in {{ d.health.database.latencyMs }} ms · uptime {{ uptime() }} · {{ d.health.memory.heapPercent }}% heap used }
        </p>
      </div>

      <!-- KPI cards -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div class="card p-5">
          <p class="text-sm text-muted">Total requests</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">{{ d.totals.total | number }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.totals.requestsPerMinute | number: '1.0-2' }} per minute@if (requestsDelta(); as delta) { · <span class="font-medium text-slate-700">{{ delta }}</span> vs previous period }</p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-muted">Success rate</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums" [class]="successTone()">{{ d.totals.total ? (d.totals.successRate | number: '1.0-2') + '%' : '–' }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.totals.success | number }} successful requests</p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-muted">Failure rate (server errors)</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums" [class]="failTone()">{{ d.totals.total ? (d.totals.failureRate | number: '1.0-2') + '%' : '–' }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.totals.serverErrors | number }} failed · {{ d.totals.clientErrors | number }} client errors ({{ d.totals.clientErrorRate | number: '1.0-2' }}%)</p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-muted">Average response time</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">{{ d.totals.avgMs | number }} <span class="text-base font-normal text-muted">ms</span></p>
          <p class="mt-1 text-xs text-muted">95th percentile {{ d.totals.p95Ms | number }} ms · slowest {{ d.totals.maxMs | number }} ms</p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-muted">Database</p>
          <p class="mt-1 text-3xl font-semibold" [class]="d.health.database.ok ? 'text-green-700' : 'text-red-600'">{{ d.health.database.ok ? 'Connected' : 'Down' }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.health.database.ok ? 'Responds in ' + d.health.database.latencyMs + ' ms · MySQL ' + d.health.database.version : d.health.database.error }}</p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-muted">Memory and uptime</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums">{{ d.health.memory.heapPercent }}<span class="text-base font-normal text-muted">% heap</span></p>
          <p class="mt-1 text-xs text-muted">{{ d.health.memory.rssMb }} MB resident · up {{ uptime() }}</p>
        </div>
      </div>

      <!-- Over time -->
      <section class="card mt-6 p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-sans text-lg font-semibold">Requests over time</h2>
          <div class="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-green-600"></span> Success</span>
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-amber-500"></span> Client error (4xx)</span>
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-red-600"></span> Server error (5xx)</span>
          </div>
        </div>
        <app-stacked-bar-chart [points]="d.series" [bucketSeconds]="d.bucketSeconds" />
        <h3 class="mt-5 mb-2 text-sm font-semibold text-slate-700">Average response time (ms)</h3>
        <app-line-chart [series]="latencySeries()" [timeLabels]="timeLabels()" [bucketSeconds]="d.bucketSeconds" label="Average response time over time" />
      </section>

      <!-- Pies -->
      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <section class="card p-5"><h2 class="mb-4 font-sans text-lg font-semibold">Outcome split</h2><app-donut-chart [slices]="outcomeSlices()" centerLabel="requests" label="Requests by outcome" /></section>
        <section class="card p-5"><h2 class="mb-4 font-sans text-lg font-semibold">Requests by module</h2><app-donut-chart [slices]="moduleSlices()" centerLabel="requests" label="Requests by module" /></section>
        <section class="card p-5"><h2 class="mb-4 font-sans text-lg font-semibold">Failures by module</h2><app-donut-chart [slices]="failureSlices()" centerLabel="failures" emptyText="No server errors in this period" label="Server errors by module" /></section>
        <section class="card p-5"><h2 class="mb-4 font-sans text-lg font-semibold">Requests by method</h2><app-donut-chart [slices]="methodSlices()" centerLabel="requests" label="Requests by HTTP method" /></section>
      </div>

      <!-- Success vs failure per module / method -->
      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <section class="card p-5">
          <div class="mb-4 flex items-center justify-between"><h2 class="font-sans text-lg font-semibold">Module-wise success and failure</h2><button type="button" class="text-xs font-medium text-brand-700 hover:underline" (click)="drill.emit({})">See all</button></div>
          <app-rate-bars [rows]="moduleRows()" />
        </section>
        <section class="card p-5">
          <h2 class="mb-4 font-sans text-lg font-semibold">Method-wise success and failure</h2>
          <app-rate-bars [rows]="methodRows()" />
        </section>
      </div>

      <!-- Where it goes wrong -->
      <div class="mt-6 grid gap-6 lg:grid-cols-5">
        <section class="card p-5 lg:col-span-3">
          <h2 class="mb-1 font-sans text-lg font-semibold">Endpoints failing most</h2>
          <p class="mb-3 text-xs text-muted">Ranked by server errors (5xx). Click one to open it in the breakdown.</p>
          @if (d.topFailingEndpoints.length === 0) {
            <p class="grid h-24 place-items-center text-sm text-muted">No endpoint returned a server error in this period.</p>
          } @else {
            <div class="table-wrap !shadow-none"><table class="table-base !min-w-0">
              <thead><tr><th>Endpoint</th><th class="text-right">Failed</th><th class="text-right">Rate</th><th class="text-right">Requests</th></tr></thead>
              <tbody>
                @for (row of d.topFailingEndpoints; track $index) {
                  <tr class="cursor-pointer hover:bg-slate-50" tabindex="0" (click)="drill.emit({ module: row.module, method: row.method })" (keydown.enter)="drill.emit({ module: row.module, method: row.method })">
                    <td><span class="badge mr-2" [class]="methodTone(row.method ?? '')">{{ row.method }}</span><span class="font-mono text-xs">{{ row.service }}</span><span class="block text-xs text-muted">{{ row.module }}</span></td>
                    <td class="text-right font-medium text-red-600 tabular-nums">{{ row.serverErrors | number }}</td>
                    <td class="text-right tabular-nums">{{ row.failureRate | number: '1.0-1' }}%</td>
                    <td class="text-right text-slate-600 tabular-nums">{{ row.total | number }}</td>
                  </tr>
                }
              </tbody>
            </table></div>
          }
        </section>
        <section class="card p-5 lg:col-span-2">
          <h2 class="mb-1 font-sans text-lg font-semibold">Top error codes</h2>
          <p class="mb-3 text-xs text-muted">Why requests were rejected or failed.</p>
          @if (d.topErrors.length === 0) {
            <p class="grid h-24 place-items-center text-sm text-muted">No errors in this period.</p>
          } @else {
            <ul class="divide-y divide-line">
              @for (e of d.topErrors; track e.errorCode) {
                <li class="flex items-center gap-3 py-2.5 text-sm">
                  <span class="badge" [class]="statusTone(e.status)">{{ e.status }}</span>
                  <span class="min-w-0 flex-1"><span class="block truncate font-mono text-xs">{{ e.errorCode }}</span><span class="text-xs text-muted">last {{ e.lastSeen | date: 'MMM d, HH:mm' }}</span></span>
                  <span class="font-semibold tabular-nums">{{ e.total | number }}</span>
                </li>
              }
            </ul>
          }
        </section>
      </div>
      <p class="mt-4 text-xs text-muted">Showing {{ d.from | date: 'MMM d, HH:mm' }} – {{ d.to | date: 'MMM d, HH:mm' }}. Success means a response below 400; client errors are 4xx (such as wrong passwords or invalid forms); failures are 5xx.</p>
    }
  `,
})
export class MonitoringOverviewComponent {
  private readonly api = inject(AdminMonitoringService);
  private readonly destroyRef = inject(DestroyRef);

  readonly filters = input.required<MonitoringFilters>();
  readonly tick = input(0);
  readonly drill = output<{ module?: string; method?: string }>();

  protected readonly data = signal<MonitoringOverview | null>(null);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly methodTone = methodTone;
  protected readonly statusTone = statusTone;

  protected readonly uptime = computed(() => formatUptime(this.data()?.health.uptimeSeconds ?? 0));
  protected readonly requestsDelta = computed(() => {
    const d = this.data();
    return d ? deltaText(d.totals.total, d.previous.total) : null;
  });
  protected readonly successTone = computed(() => rateTone(this.data()?.totals.successRate ?? 0, this.data()?.totals.total ?? 0));
  protected readonly failTone = computed(() => failureTone(this.data()?.totals.failureRate ?? 0));
  protected readonly bannerTone = computed(() => {
    const status = this.data()?.health.status;
    return status === 'ok' ? 'border-green-200 bg-green-50 text-green-900' : status === 'degraded' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-red-200 bg-red-50 text-red-900';
  });

  protected readonly timeLabels = computed(() => this.data()?.series.map((p) => p.time) ?? []);
  protected readonly latencySeries = computed<LineSeries[]>(() => [{ name: 'Average', color: '#0ea5e9', unit: ' ms', values: (this.data()?.series ?? []).map((p) => (p.success + p.clientErrors + p.serverErrors > 0 ? p.avgMs : null)) }]);

  protected readonly outcomeSlices = computed<DonutSlice[]>(() => {
    const t = this.data()?.totals;
    return t
      ? [
          { label: 'Success', value: t.success, color: CHART_COLORS.success },
          { label: 'Client errors (4xx)', value: t.clientErrors, color: CHART_COLORS.clientError },
          { label: 'Server errors (5xx)', value: t.serverErrors, color: CHART_COLORS.serverError },
        ].filter((s) => s.value > 0)
      : [];
  });
  protected readonly moduleSlices = computed(() => toSlices((this.data()?.byModule ?? []).map((r) => ({ label: r.module ?? '', value: r.total }))));
  protected readonly failureSlices = computed(() => toSlices((this.data()?.byModule ?? []).map((r) => ({ label: r.module ?? '', value: r.serverErrors }))));
  protected readonly methodSlices = computed(() => toSlices((this.data()?.byMethod ?? []).map((r) => ({ label: r.method ?? '', value: r.total }))));
  protected readonly moduleRows = computed<RateRow[]>(() => (this.data()?.byModule ?? []).slice(0, 10).map((r) => ({ label: r.module ?? '', ...r })));
  protected readonly methodRows = computed<RateRow[]>(() => (this.data()?.byMethod ?? []).map((r) => ({ label: r.method ?? '', ...r })));

  private subscription?: Subscription;

  constructor() {
    this.destroyRef.onDestroy(() => this.subscription?.unsubscribe());
    effect(() => {
      this.filters();
      this.tick();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.error.set(null);
    // A newer request replaces an older one still in flight, so a slow response can never overwrite fresh data.
    this.subscription?.unsubscribe();
    this.subscription = this.api.overview(this.filters()).subscribe({
      next: (overview) => this.data.set(overview),
      error: (err: ApiError) => this.error.set(err),
    });
  }
}
