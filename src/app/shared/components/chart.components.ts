import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

/** Colours shared by every chart so a status always looks the same. */
export const CHART_COLORS = {
  success: '#16a34a',
  clientError: '#f59e0b',
  serverError: '#dc2626',
  neutral: '#94a3b8',
  categories: ['#15803d', '#0ea5e9', '#e0a42f', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'],
} as const;

/** Rounds a maximum up to a tidy axis limit (e.g. 87 → 100, 1340 → 1500). */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]) {
    if (step * magnitude >= value) return step * magnitude;
  }
  return 10 * magnitude;
}

function formatTick(iso: string, bucketSeconds: number): string {
  const date = new Date(iso);
  return bucketSeconds >= 2 * 3600
    ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
    : date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatFull(iso: string, bucketSeconds: number): string {
  const date = new Date(iso);
  return bucketSeconds >= 2 * 3600
    ? date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    : date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

export interface ChartBucket {
  time: string;
  success: number;
  clientErrors: number;
  serverErrors: number;
}

/** Requests over time, stacked by outcome. Hover a column for the exact counts. */
@Component({
  selector: 'app-stacked-bar-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="block w-full" role="img" [attr.aria-label]="label()" (mouseleave)="hover.set(-1)">
        @for (tick of yTicks(); track tick.value) {
          <line [attr.x1]="L" [attr.x2]="W - R" [attr.y1]="tick.y" [attr.y2]="tick.y" stroke="#e5e7eb" stroke-width="1" />
          <text [attr.x]="L - 6" [attr.y]="tick.y + 3" text-anchor="end" class="fill-slate-500" font-size="10">{{ tick.value | number: '1.0-0' }}</text>
        }
        @for (bar of bars(); track bar.index) {
          @if (bar.success > 0) { <rect [attr.x]="bar.x" [attr.y]="bar.ySuccess" [attr.width]="bar.w" [attr.height]="bar.hSuccess" fill="#16a34a" /> }
          @if (bar.client > 0) { <rect [attr.x]="bar.x" [attr.y]="bar.yClient" [attr.width]="bar.w" [attr.height]="bar.hClient" fill="#f59e0b" /> }
          @if (bar.server > 0) { <rect [attr.x]="bar.x" [attr.y]="bar.yServer" [attr.width]="bar.w" [attr.height]="bar.hServer" fill="#dc2626" /> }
        }
        @for (tick of xTicks(); track tick.index) {
          <text [attr.x]="tick.x" [attr.y]="H - 8" text-anchor="middle" class="fill-slate-500" font-size="10">{{ tick.label }}</text>
        }
        @for (bar of bars(); track bar.index) {
          <rect [attr.x]="bar.slotX" [attr.y]="T" [attr.width]="bar.slotW" [attr.height]="H - T - B" fill="transparent" [attr.fill-opacity]="hover() === bar.index ? 0.06 : 0" (mouseenter)="hover.set(bar.index)" />
        }
        @if (hover() >= 0 && bars()[hover()]; as h) {
          <rect [attr.x]="h.slotX" [attr.y]="T" [attr.width]="h.slotW" [attr.height]="H - T - B" fill="#0f172a" fill-opacity="0.06" pointer-events="none" />
        }
      </svg>
      @if (hover() >= 0 && bars()[hover()]; as h) {
        <div class="pointer-events-none absolute top-1 z-10 w-44 rounded-lg border border-line bg-white p-2.5 text-xs shadow-lg" [style.left]="tooltipLeft(h.centerX)">
          <p class="mb-1 font-semibold text-slate-800">{{ h.when }}</p>
          <p class="flex justify-between"><span class="text-slate-600">Success</span><span class="font-medium text-green-700">{{ h.success | number }}</span></p>
          <p class="flex justify-between"><span class="text-slate-600">Client errors</span><span class="font-medium text-amber-600">{{ h.client | number }}</span></p>
          <p class="flex justify-between"><span class="text-slate-600">Server errors</span><span class="font-medium text-red-600">{{ h.server | number }}</span></p>
        </div>
      }
    </div>
  `,
})
export class StackedBarChartComponent {
  readonly points = input.required<ChartBucket[]>();
  readonly bucketSeconds = input(900);
  readonly label = input('Requests over time by outcome');

  protected readonly W = 820;
  protected readonly H = 250;
  protected readonly L = 44;
  protected readonly R = 8;
  protected readonly T = 10;
  protected readonly B = 26;
  protected readonly hover = signal(-1);

  private readonly max = computed(() => niceMax(Math.max(0, ...this.points().map((p) => p.success + p.clientErrors + p.serverErrors))));

  protected readonly yTicks = computed(() => {
    const max = this.max();
    return [0, 1, 2, 3, 4].map((i) => ({ value: (max / 4) * i, y: this.H - this.B - ((this.H - this.T - this.B) * i) / 4 }));
  });

  protected readonly bars = computed(() => {
    const points = this.points();
    const n = Math.max(points.length, 1);
    const innerW = this.W - this.L - this.R;
    const innerH = this.H - this.T - this.B;
    const slotW = innerW / n;
    const w = Math.max(1, slotW * 0.76);
    const scale = innerH / this.max();
    const bucket = this.bucketSeconds();
    return points.map((p, index) => {
      const slotX = this.L + index * slotW;
      const x = slotX + (slotW - w) / 2;
      const hSuccess = p.success * scale;
      const hClient = p.clientErrors * scale;
      const hServer = p.serverErrors * scale;
      const base = this.H - this.B;
      return {
        index, x, w, slotX, slotW, centerX: slotX + slotW / 2,
        success: p.success, client: p.clientErrors, server: p.serverErrors,
        hSuccess, hClient, hServer,
        ySuccess: base - hSuccess, yClient: base - hSuccess - hClient, yServer: base - hSuccess - hClient - hServer,
        when: formatFull(p.time, bucket),
      };
    });
  });

  protected readonly xTicks = computed(() => {
    const bars = this.bars();
    const points = this.points();
    const step = Math.max(1, Math.ceil(points.length / 7));
    return bars.filter((_, i) => i % step === 0).map((bar) => ({ index: bar.index, x: bar.centerX, label: formatTick(points[bar.index].time, this.bucketSeconds()) }));
  });

  /** Keeps the tooltip inside the chart near the edges. */
  protected tooltipLeft(centerX: number): string {
    const percent = (centerX / this.W) * 100;
    return `clamp(0.25rem, calc(${percent}% - 5.5rem), calc(100% - 11.25rem))`;
  }
}

export interface LineSeries {
  name: string;
  color: string;
  values: (number | null)[];
  unit?: string;
}

/** One or more lines over time (response time, memory, database latency). */
@Component({
  selector: 'app-line-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="block w-full" role="img" [attr.aria-label]="label()" (mouseleave)="hover.set(-1)">
        @for (tick of yTicks(); track tick.value) {
          <line [attr.x1]="L" [attr.x2]="W - R" [attr.y1]="tick.y" [attr.y2]="tick.y" stroke="#e5e7eb" stroke-width="1" />
          <text [attr.x]="L - 6" [attr.y]="tick.y + 3" text-anchor="end" class="fill-slate-500" font-size="10">{{ tick.value | number: '1.0-0' }}</text>
        }
        @for (path of paths(); track path.name) {
          <path [attr.d]="path.d" fill="none" [attr.stroke]="path.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        }
        @for (tick of xTicks(); track tick.index) {
          <text [attr.x]="tick.x" [attr.y]="H - 8" text-anchor="middle" class="fill-slate-500" font-size="10">{{ tick.label }}</text>
        }
        @if (hover() >= 0) {
          <line [attr.x1]="xAt(hover())" [attr.x2]="xAt(hover())" [attr.y1]="T" [attr.y2]="H - B" stroke="#94a3b8" stroke-dasharray="3 3" />
        }
        @for (slot of slots(); track slot.index) {
          <rect [attr.x]="slot.x" [attr.y]="T" [attr.width]="slot.w" [attr.height]="H - T - B" fill="transparent" (mouseenter)="hover.set(slot.index)" />
        }
      </svg>
      @if (hover() >= 0 && times()[hover()]; as when) {
        <div class="pointer-events-none absolute top-1 z-10 w-48 rounded-lg border border-line bg-white p-2.5 text-xs shadow-lg" [style.left]="tooltipLeft(xAt(hover()))">
          <p class="mb-1 font-semibold text-slate-800">{{ when }}</p>
          @for (s of series(); track s.name) {
            <p class="flex items-center justify-between gap-2"><span class="flex items-center gap-1.5 text-slate-600"><span class="size-2 rounded-full" [style.background]="s.color"></span>{{ s.name }}</span>
              <span class="font-medium">{{ s.values[hover()] === null || s.values[hover()] === undefined ? '–' : (s.values[hover()] | number: '1.0-1') + (s.unit ?? '') }}</span></p>
          }
        </div>
      }
    </div>
  `,
})
export class LineChartComponent {
  readonly series = input.required<LineSeries[]>();
  readonly timeLabels = input.required<string[]>();
  readonly bucketSeconds = input(900);
  /** Fixed top of the axis, e.g. 100 for percentages. */
  readonly yMax = input<number | null>(null);
  readonly label = input('Trend over time');

  protected readonly W = 820;
  protected readonly H = 210;
  protected readonly L = 44;
  protected readonly R = 8;
  protected readonly T = 10;
  protected readonly B = 26;
  protected readonly hover = signal(-1);

  protected readonly times = computed(() => this.timeLabels().map((t) => formatFull(t, this.bucketSeconds())));
  private readonly max = computed(() => this.yMax() ?? niceMax(Math.max(0, ...this.series().flatMap((s) => s.values.map((v) => v ?? 0)))));

  protected xAt(index: number): number {
    const n = this.timeLabels().length;
    return n <= 1 ? this.L : this.L + (index * (this.W - this.L - this.R)) / (n - 1);
  }

  protected readonly yTicks = computed(() => {
    const max = this.max();
    return [0, 1, 2, 3, 4].map((i) => ({ value: (max / 4) * i, y: this.H - this.B - ((this.H - this.T - this.B) * i) / 4 }));
  });

  protected readonly paths = computed(() => {
    const max = this.max() || 1;
    const innerH = this.H - this.T - this.B;
    return this.series().map((s) => {
      let d = '';
      let drawing = false;
      s.values.forEach((value, i) => {
        if (value === null || value === undefined) {
          drawing = false;
          return;
        }
        const y = this.H - this.B - (Math.min(value, max) / max) * innerH;
        d += `${drawing ? 'L' : 'M'}${this.xAt(i).toFixed(1)},${y.toFixed(1)} `;
        drawing = true;
      });
      return { name: s.name, color: s.color, d };
    });
  });

  protected readonly slots = computed(() => {
    const n = this.timeLabels().length;
    const w = (this.W - this.L - this.R) / Math.max(n - 1, 1);
    return this.timeLabels().map((_, index) => ({ index, x: this.xAt(index) - w / 2, w }));
  });

  protected readonly xTicks = computed(() => {
    const labels = this.timeLabels();
    const step = Math.max(1, Math.ceil(labels.length / 7));
    return labels.map((t, index) => ({ index, x: this.xAt(index), label: formatTick(t, this.bucketSeconds()) })).filter((_, i) => i % step === 0);
  });

  protected tooltipLeft(x: number): string {
    return `clamp(0.25rem, calc(${(x / this.W) * 100}% - 6rem), calc(100% - 12.25rem))`;
  }
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

/** Share-of-total pie (drawn as a donut so the total fits in the middle). */
@Component({
  selector: 'app-donut-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() === 0) {
      <p class="grid h-40 place-items-center text-sm text-muted">{{ emptyText() }}</p>
    } @else {
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="relative size-36 shrink-0">
          <svg viewBox="0 0 120 120" class="size-full -rotate-90" role="img" [attr.aria-label]="label()">
            <circle cx="60" cy="60" r="46" fill="none" stroke="#f1f5f9" stroke-width="18" />
            @for (arc of arcs(); track arc.label) {
              <circle cx="60" cy="60" r="46" fill="none" [attr.stroke]="arc.color" stroke-width="18" [attr.stroke-dasharray]="arc.dash" [attr.stroke-dashoffset]="arc.offset" [class.opacity-40]="active() !== null && active() !== arc.label" (mouseenter)="active.set(arc.label)" (mouseleave)="active.set(null)" />
            }
          </svg>
          <div class="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div><p class="text-lg leading-tight font-semibold">{{ centerValue() }}</p><p class="text-[11px] text-muted">{{ centerLabel() }}</p></div>
          </div>
        </div>
        <ul class="min-w-0 flex-1 space-y-1.5 text-sm">
          @for (arc of arcs(); track arc.label) {
            <li class="flex items-center gap-2" (mouseenter)="active.set(arc.label)" (mouseleave)="active.set(null)">
              <span class="size-2.5 shrink-0 rounded-full" [style.background]="arc.color"></span>
              <span class="min-w-0 flex-1 truncate text-slate-700" [title]="arc.label">{{ arc.label }}</span>
              <span class="font-medium tabular-nums">{{ arc.value | number }}</span>
              <span class="w-12 text-right text-xs text-muted tabular-nums">{{ arc.percent | number: '1.0-1' }}%</span>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class DonutChartComponent {
  readonly slices = input.required<DonutSlice[]>();
  readonly label = input('Share of total');
  readonly centerLabel = input('total');
  readonly emptyText = input('No data in this period');
  protected readonly active = signal<string | null>(null);

  protected readonly total = computed(() => this.slices().reduce((sum, s) => sum + s.value, 0));
  protected readonly centerValue = computed(() => {
    const total = this.total();
    return total >= 10000 ? `${(total / 1000).toFixed(1)}k` : String(total);
  });

  protected readonly arcs = computed(() => {
    const total = this.total() || 1;
    const circumference = 2 * Math.PI * 46;
    let consumed = 0;
    return this.slices().filter((s) => s.value > 0).map((s) => {
      const length = (s.value / total) * circumference;
      const arc = { ...s, percent: (s.value / total) * 100, dash: `${length} ${circumference - length}`, offset: -consumed };
      consumed += length;
      return arc;
    });
  });
}

export interface RateRow {
  label: string;
  sublabel?: string;
  total: number;
  success: number;
  clientErrors: number;
  serverErrors: number;
}

/** Horizontal 100% bars: how each module / method splits into success and failure. */
@Component({
  selector: 'app-rate-bars',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (rows().length === 0) {
      <p class="grid h-24 place-items-center text-sm text-muted">No data in this period</p>
    } @else {
      <ul class="space-y-3">
        @for (row of rows(); track row.label + (row.sublabel ?? '')) {
          <li>
            <div class="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span class="min-w-0 truncate font-medium" [title]="row.label">{{ row.label }}@if (row.sublabel) { <span class="ml-1.5 text-xs font-normal text-muted">{{ row.sublabel }}</span> }</span>
              <span class="shrink-0 text-xs text-muted tabular-nums">{{ row.total | number }} req · <span class="font-medium text-green-700">{{ pct(row.success, row.total) | number: '1.0-1' }}% ok</span>@if (row.serverErrors > 0) { · <span class="font-medium text-red-600">{{ pct(row.serverErrors, row.total) | number: '1.0-1' }}% failed</span> }</span>
            </div>
            <div class="flex h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" [attr.aria-label]="row.label + ': ' + row.success + ' successful, ' + row.clientErrors + ' client errors, ' + row.serverErrors + ' server errors'">
              <span class="bg-green-600" [style.width.%]="pct(row.success, row.total)"></span>
              <span class="bg-amber-500" [style.width.%]="pct(row.clientErrors, row.total)"></span>
              <span class="bg-red-600" [style.width.%]="pct(row.serverErrors, row.total)"></span>
            </div>
          </li>
        }
      </ul>
    }
  `,
})
export class RateBarsComponent {
  readonly rows = input.required<RateRow[]>();
  protected pct(part: number, whole: number): number {
    return whole > 0 ? (part / whole) * 100 : 0;
  }
}
