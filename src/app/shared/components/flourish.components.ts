import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Params, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { DestinationIndex } from '../../core/models/catalog.models';
import { CatalogService } from '../../core/services/catalog.service';
import { CmsLinkDirective } from '../directives/cms-link.directive';
import { CountUpDirective, RevealDirective } from '../directives/motion.directives';
import { PetalsComponent } from '../fx/petals.component';
import { SiteBlocksService } from '../services/site-blocks.service';
import { MandalaComponent, ToranComponent } from './motifs.component';
import { SectionHeadingComponent } from './section-heading.component';

/** "How it works" as a journey: numbered marigold stops joined by a dotted path. */
@Component({
  selector: 'app-journey-steps',
  imports: [SectionHeadingComponent, RevealDirective, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (block(); as b) {
      <section class="panel pattern-jaali relative overflow-clip bg-sand">
        <app-mandala class="absolute -bottom-40 -left-32 size-96 text-rani-600/20" />
        <div class="section container-page relative">
          <app-section-heading eyebrow="The journey" [title]="b.title || 'How it works'" [intro]="b.subtitle" />
          <ol class="relative grid gap-y-10 sm:grid-cols-2 sm:gap-x-5 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
            <li class="absolute inset-x-[10%] top-7 hidden border-t-2 border-dashed border-marigold-500/70 lg:block" aria-hidden="true"></li>
            @for (item of b.config.items; track item.title; let i = $index) {
              <li class="group relative flex flex-col items-center text-center" appReveal>
                <span class="relative z-10 grid size-14 place-items-center rounded-full border-4 border-white bg-marigold-400 font-display text-xl text-brand-900 shadow-soft transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:rotate-12">{{ i + 1 }}</span>
                <span class="card card-hover mt-4 block w-full flex-1 p-5">
                  <span class="block font-display text-xl leading-snug text-brand-900">{{ item.title }}</span>
                  <span class="mt-2 block text-sm text-muted">{{ item.text }}</span>
                </span>
              </li>
            }
          </ol>
        </div>
      </section>
    }
  `,
})
export class JourneyStepsComponent {
  private readonly blocks = inject(SiteBlocksService);
  protected readonly block = computed(() => this.blocks.section('how_it_works'));
}

/** Real catalogue figures on a pine band, counting up as they come into view. */
@Component({
  selector: 'app-stats-band',
  imports: [CountUpDirective, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'container-page block' },
  template: `
    @if (totals().length) {
      <dl class="pattern-jaali-light relative grid grid-cols-3 gap-3 overflow-hidden rounded-[2rem] bg-brand-800 px-4 py-8 text-center text-white sm:py-12">
        <app-mandala class="absolute -top-24 -right-24 size-72 text-marigold-200/30" />
        @for (total of totals(); track total.label) {
          <div class="relative"><dd class="font-display text-3xl text-marigold-200 sm:text-6xl" [appCountUp]="total.value">{{ total.value }}</dd><dt class="mt-1 text-xs tracking-[0.14em] uppercase sm:text-sm">{{ total.label }}</dt></div>
        }
      </dl>
    }
  `,
})
export class StatsBandComponent {
  private readonly index = toSignal(inject(CatalogService).destinationIndex().pipe(catchError(() => of([] as DestinationIndex[]))), {
    initialValue: [] as DestinationIndex[],
  });
  protected readonly totals = computed(() => {
    const list = this.index();
    if (!list.length) return [];
    return [
      { value: new Set(list.map((d) => d.country)).size, label: 'Countries' },
      { value: list.length, label: 'Destinations' },
      { value: list.reduce((sum, d) => sum + d.productCount, 0), label: 'Holiday packages' },
    ];
  });
}

/** The closing invitation, taken from the home page's call to action. */
@Component({
  selector: 'app-festive-cta',
  imports: [CmsLinkDirective, PetalsComponent, MandalaComponent, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (block(); as b) {
      <section class="container-page section-tight">
        <div class="pattern-jaali-light relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-900 via-brand-700 to-rani-700 text-center text-white">
          <app-petals />
          <app-mandala class="absolute -bottom-40 -left-32 size-96 text-marigold-200/35" />
          <app-mandala class="absolute -top-40 -right-32 size-96 text-marigold-200/35" />
          <div class="relative px-5 py-14 lg:py-20" appReveal>
            <h2 class="mx-auto max-w-2xl text-3xl sm:text-5xl">{{ b.title }}</h2>
            @if (b.subtitle) { <p class="mx-auto mt-4 max-w-xl text-white/85">{{ b.subtitle }}</p> }
            @if (b.config.ctaLabel && b.config.ctaUrl) { <a [appCmsLink]="b.config.ctaUrl" class="btn-brass mt-8">{{ b.config.ctaLabel }}</a> }
          </div>
        </div>
      </section>
    }
  `,
})
export class FestiveCtaComponent {
  private readonly blocks = inject(SiteBlocksService);
  protected readonly block = computed(() => this.blocks.section('cta'));
}

export interface RibbonItem {
  label: string;
  link: string | unknown[];
  params?: Params;
}

/** A drifting ribbon of names separated by little flowers. Pauses on hover, focus or the button. */
@Component({
  selector: 'app-ribbon',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'marquee-host relative mx-2 mt-3 block overflow-hidden rounded-full bg-brand-800 py-4 text-white sm:mx-4', '[class.is-paused]': 'paused()' },
  template: `
    <div class="mr-24 overflow-hidden"><div class="marquee-row flex w-max items-center">
      @for (copy of [0, 1]; track copy) {
        @for (item of filled(); track $index) {
          <a [routerLink]="item.link" [queryParams]="item.params" class="flex items-center gap-4 px-4 font-display text-lg whitespace-nowrap transition-colors hover:text-marigold-200"
             [attr.aria-hidden]="copy || $index >= items().length ? true : null" [attr.tabindex]="copy || $index >= items().length ? -1 : null">
            {{ item.label }}<span class="text-marigold-400" aria-hidden="true">✿</span>
          </a>
        }
      }
    </div></div>
    <button type="button" class="absolute top-1/2 right-5 -translate-y-1/2 rounded-full border border-white/40 bg-brand-900 px-3 py-1 text-xs font-semibold" [attr.aria-pressed]="paused()" (click)="paused.set(!paused())">{{ paused() ? 'Play' : 'Pause' }}</button>
  `,
})
export class RibbonComponent {
  readonly items = input.required<RibbonItem[]>();
  protected readonly paused = signal(false);
  /** Short lists are repeated so the ribbon never shows a gap on a wide screen. */
  protected readonly filled = computed(() => {
    const items = this.items();
    if (!items.length) return [];
    return Array.from({ length: Math.ceil(12 / items.length) }, () => items).flat();
  });
}

/** An enquiry form under a marigold toran, with its heading alongside. */
@Component({
  selector: 'app-enquire-band',
  imports: [SectionHeadingComponent, ToranComponent, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="panel pattern-jaali relative mb-4 overflow-clip bg-sand">
      <app-toran />
      <app-mandala class="absolute -bottom-32 -left-32 size-96 text-rani-600/20" />
      <div class="section container-page relative grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <app-section-heading [eyebrow]="eyebrow()" [title]="heading()" [intro]="intro()" />
        <div class="min-w-0"><ng-content /></div>
      </div>
    </div>
  `,
})
export class EnquireBandComponent {
  readonly eyebrow = input('');
  readonly heading = input.required<string>();
  readonly intro = input('');
}

/** Longer information about a page, written in the admin portal as simple HTML. */
@Component({
  selector: 'app-story',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (html()) {
      <section class="container-page section-tight"><div class="prose-content story mx-auto max-w-5xl" [innerHTML]="html()"></div></section>
    }
  `,
})
export class StoryComponent {
  readonly html = input<string | null | undefined>('');
}
