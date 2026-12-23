import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RevealDirective } from '../directives/motion.directives';
import { IconComponent } from './icon.component';

/** Colour-coded status pill (published, active, expired ...). */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge capitalize" [class]="tone()">{{ label() || status() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly label = input('');

  protected readonly tone = computed(() => {
    switch (this.status()) {
      case 'published': case 'active': case 'true': case 'confirmed':
        return 'bg-brand-50 text-brand-700 ring-1 ring-brand-200';
      case 'draft': case 'scheduled': case 'pending': case 'requested':
        return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
      case 'expired': case 'inactive': case 'false': case 'deactivated': case 'hidden': case 'rejected': case 'cancelled':
        return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200';
      default:
        return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200';
    }
  });
}

/** Star rating (read only). Shows the numeric value next to a single star. */
@Component({
  selector: 'app-rating',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (value() > 0) {
      <span class="inline-flex items-center gap-1 text-sm font-semibold text-slate-800">
        <app-icon name="star" [filled]="true" class="size-4 text-amber-400" /> {{ value().toFixed(1) }}
        @if (count() > 0) { <span class="font-normal text-muted">({{ count() }})</span> }
      </span>
    } @else if (showEmpty()) {
      <span class="text-xs text-muted">New</span>
    }
  `,
})
export class RatingComponent {
  readonly value = input.required<number>();
  readonly count = input(0);
  /** Show a "New" label instead of nothing when there are no reviews yet. */
  readonly showEmpty = input(true);
}

/** Heading block used at the top of customer-facing sections. Set `light` on dark backgrounds. */
@Component({
  selector: 'app-section-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [RevealDirective],
  template: `
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10" [class.flex-col]="center()" [class.items-center]="center()" [class.text-center]="center()">
      <div [class]="center() ? 'mx-auto max-w-2xl' : 'max-w-2xl'">
        @if (eyebrow()) {
          <p class="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase" [class]="light() ? 'text-gold-300' : 'text-brand-700'" [class.justify-center]="center()">
            <span class="h-px w-8" [class]="light() ? 'bg-gold-300' : 'bg-gold-500'"></span>{{ eyebrow() }}
          </p>
        }
        <h2 class="text-3xl leading-tight font-semibold sm:text-4xl" [class.text-white]="light()">{{ title() }}</h2>
        <span class="mt-3 block h-1 w-12 rounded-full bg-gold-400" [class.mx-auto]="center()"></span>
        @if (subtitle()) { <p class="mt-3 text-base sm:text-lg" [class]="light() ? 'text-white/80' : 'text-slate-600'">{{ subtitle() }}</p> }
      </div>
      <ng-content />
    </div>
  `,
})
export class SectionHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');
  readonly light = input(false);
  readonly center = input(false);
}

/** Title row for admin screens with an action slot on the right. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-sans text-2xl font-semibold">{{ title() }}</h1>
        @if (subtitle()) { <p class="mt-1 text-sm text-muted">{{ subtitle() }}</p> }
      </div>
      <div class="flex flex-wrap items-center gap-2"><ng-content /></div>
    </div>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
}
