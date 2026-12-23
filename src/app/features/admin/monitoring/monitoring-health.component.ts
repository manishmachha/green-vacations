import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { HealthHistory, MonitoringRange } from '../../../core/models/monitoring.models';
import { AdminMonitoringService } from '../../../core/services/monitoring.service';
import { LineChartComponent, LineSeries } from '../../../shared/components/chart.components';
import { ErrorStateComponent, SkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { formatUptime } from './monitoring.utils';

/** Live state of the app and its database, plus how they behaved over the chosen range. */
@Component({
  selector: 'app-monitoring-health',
  imports: [DatePipe, DecimalPipe, IconComponent, ErrorStateComponent, SkeletonComponent, LineChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (!data()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">@for (_ of [1, 2, 3, 4]; track $index) { <app-skeleton class="h-28 w-full " /> }</div>
      <app-skeleton class="mt-6 h-64 w-full " />
    } @else if (data(); as d) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="card p-5">
          <p class="flex items-center gap-2 text-sm text-muted"><app-icon name="layers" class="size-4" /> Database</p>
          <p class="mt-1 text-2xl font-semibold" [class]="d.live.database.ok ? 'text-green-700' : 'text-red-600'">{{ d.live.database.ok ? 'Connected' : 'Unreachable' }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.live.database.ok ? d.live.database.latencyMs + ' ms · MySQL ' + d.live.database.version : d.live.database.error }}</p>
        </div>
        <div class="card p-5">
          <p class="flex items-center gap-2 text-sm text-muted"><app-icon name="check-circle" class="size-4" /> Database availability</p>
          <p class="mt-1 text-2xl font-semibold tabular-nums">{{ d.uptimePercent === null ? '–' : (d.uptimePercent | number: '1.0-2') + '%' }}</p>
          <p class="mt-1 text-xs text-muted">{{ d.checks - d.failedChecks | number }} of {{ d.checks | number }} checks passed · avg {{ d.avgLatencyMs ?? '–' }} ms</p>
        </div>
        <div class="card p-5">
          <p class="flex items-center gap-2 text-sm text-muted"><app-icon name="bolt" class="size-4" /> Memory</p>
          <p class="mt-1 text-2xl font-semibold tabular-nums">{{ d.live.memory.heapPercent }}% <span class="text-sm font-normal text-muted">of heap</span></p>
          <p class="mt-1 text-xs text-muted">{{ d.live.memory.heapUsedMb }} of {{ d.live.memory.heapLimitMb }} MB · {{ d.live.memory.rssMb }} MB resident</p>
        </div>
        <div class="card p-5">
          <p class="flex items-center gap-2 text-sm text-muted"><app-icon name="clock" class="size-4" /> Uptime</p>
          <p class="mt-1 text-2xl font-semibold">{{ uptime() }}</p>
          <p class="mt-1 text-xs text-muted">Node {{ d.live.nodeVersion }} · {{ d.live.environment }}</p>
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <section class="card p-5">
          <h2 class="mb-1 font-sans text-lg font-semibold">Database response time</h2>
          <p class="mb-3 text-xs text-muted">How long a health check query took (milliseconds). Gaps mean no check ran.</p>
          <app-line-chart [series]="latencySeries()" [timeLabels]="labels()" [bucketSeconds]="d.bucketSeconds" label="Database latency over time" />
        </section>
        <section class="card p-5">
          <h2 class="mb-1 font-sans text-lg font-semibold">Memory use</h2>
          <p class="mb-3 text-xs text-muted">Share of the Node.js heap in use. Above 85% raises an alert.</p>
          <app-line-chart [series]="memorySeries()" [timeLabels]="labels()" [bucketSeconds]="d.bucketSeconds" [yMax]="100" label="Heap usage over time" />
        </section>
        <section class="card p-5">
          <h2 class="mb-1 font-sans text-lg font-semibold">Server responsiveness</h2>
          <p class="mb-3 text-xs text-muted">Worst event-loop delay (ms). High values mean the server was too busy to answer promptly.</p>
          <app-line-chart [series]="loopSeries()" [timeLabels]="labels()" [bucketSeconds]="d.bucketSeconds" label="Event loop delay over time" />
        </section>
        <section class="card p-5">
          <h2 class="mb-1 font-sans text-lg font-semibold">Alert emails</h2>
          <p class="mb-3 text-xs text-muted">Notifications sent to the team since the app last started.</p>
          <dl class="grid grid-cols-2 gap-4 text-sm">
            <div><dt class="text-xs text-muted">Sending</dt><dd class="font-medium" [class]="d.live.email.enabled ? 'text-green-700' : 'text-amber-600'">{{ d.live.email.enabled ? 'Enabled' : 'Not configured' }}</dd></div>
            <div><dt class="text-xs text-muted">Last sent</dt><dd class="font-medium">{{ d.live.email.lastSentAt ? (d.live.email.lastSentAt | date: 'MMM d, HH:mm') : '–' }}</dd></div>
            <div><dt class="text-xs text-muted">Sent</dt><dd class="font-medium tabular-nums">{{ d.live.email.sent | number }}</dd></div>
            <div><dt class="text-xs text-muted">Failed to send</dt><dd class="font-medium tabular-nums" [class.text-red-600]="d.live.email.failed > 0">{{ d.live.email.failed | number }}</dd></div>
            <div><dt class="text-xs text-muted">Collapsed as repeats</dt><dd class="font-medium tabular-nums">{{ d.live.email.suppressed | number }}</dd></div>
            <div><dt class="text-xs text-muted">Held back by hourly cap</dt><dd class="font-medium tabular-nums">{{ d.live.email.capped | number }}</dd></div>
          </dl>
          @if (d.live.email.lastError) { <p class="mt-4 bg-red-50 p-3 text-xs break-words text-red-800">Last error: {{ d.live.email.lastError }}</p> }
        </section>
      </div>
      <p class="mt-4 text-xs text-muted">The app checks itself every couple of minutes and keeps the history for the retention period. Last check {{ d.live.lastCheckAt ? (d.live.lastCheckAt | date: 'MMM d, HH:mm:ss') : 'pending' }}.</p>
    }
  `,
})
export class MonitoringHealthComponent {
  private readonly api = inject(AdminMonitoringService);
  private readonly destroyRef = inject(DestroyRef);

  readonly range = input.required<MonitoringRange>();
  readonly tick = input(0);

  protected readonly data = signal<HealthHistory | null>(null);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly uptime = computed(() => formatUptime(this.data()?.live.uptimeSeconds ?? 0));
  protected readonly labels = computed(() => this.data()?.history.map((p) => p.time) ?? []);
  private pick = (values: (p: HealthHistory['history'][number]) => number | null): (number | null)[] =>
    (this.data()?.history ?? []).map((p) => (p.checks > 0 ? values(p) : null));

  protected readonly latencySeries = computed<LineSeries[]>(() => [
    { name: 'Average', color: '#0ea5e9', unit: ' ms', values: this.pick((p) => p.avgLatencyMs) },
    { name: 'Slowest', color: '#f59e0b', unit: ' ms', values: this.pick((p) => p.maxLatencyMs) },
  ]);
  protected readonly memorySeries = computed<LineSeries[]>(() => [
    { name: 'Average', color: '#15803d', unit: '%', values: this.pick((p) => p.avgHeap) },
    { name: 'Peak', color: '#dc2626', unit: '%', values: this.pick((p) => p.maxHeap) },
  ]);
  protected readonly loopSeries = computed<LineSeries[]>(() => [{ name: 'Worst delay', color: '#8b5cf6', unit: ' ms', values: this.pick((p) => p.maxEventLoopMs) }]);

  private subscription?: Subscription;

  constructor() {
    this.destroyRef.onDestroy(() => this.subscription?.unsubscribe());
    effect(() => {
      this.range();
      this.tick();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.error.set(null);
    this.subscription?.unsubscribe();
    this.subscription = this.api.health(this.range()).subscribe({
      next: (history) => this.data.set(history),
      error: (err: ApiError) => this.error.set(err),
    });
  }
}
