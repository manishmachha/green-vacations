import { REGION_LABELS } from '../../shared/utils/labels';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, expand, reduce } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { Destination, Region } from '../../core/models/catalog.models';
import { CmsPage } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { DestinationCardComponent } from '../../shared/components/cards.components';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { FestiveCtaComponent, RibbonComponent, StatsBandComponent, StoryComponent } from '../../shared/components/flourish.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { MONTH_NAMES, focusOrder, monthsIn } from '../../shared/utils/destinations';
import { PageMetaService } from '../../shared/services/page-meta.service';

@Component({
  selector: 'app-destinations',
  imports: [StoryComponent, RouterLink, RibbonComponent, StatsBandComponent, FestiveCtaComponent, SectionHeadingComponent, PageHeroComponent, DestinationCardComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="page()?.eyebrow || 'Where to go'" [title]="page()?.title || 'Destinations'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />

    @if (ribbon().length) { <app-ribbon [items]="ribbon()" /> }

    <div class="container-page section-tight">
      <app-section-heading eyebrow="Season finder" title="Where will you go?" intro="Pick the month you can travel, then narrow it down by region or country." />
      <div class="mb-6 grid grid-cols-4 gap-2 sm:grid-cols-7 lg:grid-cols-[1.6fr_repeat(12,minmax(0,1fr))]" role="group" aria-label="Month of travel">
        <button type="button" class="chip col-span-4 justify-center !px-2 sm:col-span-2 lg:col-span-1" [class.chip-active]="month() === null" [attr.aria-pressed]="month() === null" (click)="month.set(null)">Any month</button>
        @for (name of months; track name; let i = $index) {
          <button type="button" class="chip justify-center !px-2" [class.chip-active]="month() === i" [attr.aria-pressed]="month() === i" [attr.aria-label]="name" (click)="month.set(i)">{{ name.slice(0, 3) }}</button>
        }
      </div>
      <div class="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Region">
          <button type="button" class="chip" [class.chip-active]="!region()" [attr.aria-pressed]="!region()" (click)="pickRegion(null)">All</button>
          @for (r of regions(); track r) {
            <button type="button" class="chip" [class.chip-active]="region() === r" [attr.aria-pressed]="region() === r" (click)="pickRegion(r)">{{ labels[r] }}</button>
          }
        </div>
        <label class="block w-full lg:w-72"><span class="sr-only">Search destinations</span>
          <input class="input" type="search" placeholder="Search destinations" (input)="search.set(value($event))" />
        </label>
      </div>

      @if (countries().length > 1) {
        <div class="mb-8 flex gap-2 overflow-x-auto py-1" role="group" aria-label="Country">
          <button type="button" class="chip shrink-0" [class.chip-active]="!country()" [attr.aria-pressed]="!country()" (click)="country.set(null)">Every country</button>
          @for (name of countries(); track name) {
            <button type="button" class="chip shrink-0" [class.chip-active]="country() === name" [attr.aria-pressed]="country() === name" (click)="country.set(name)">{{ name }}</button>
          }
        </div>
      }

      @if (error(); as err) {
        <app-error-state [message]="err.message" (retry)="load()" />
      } @else if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">@for (_ of [1, 2, 3, 4, 5, 6]; track $index) { <app-skeleton class="h-80" /> }</div>
      } @else if (visible().length === 0) {
        <div class="rounded-card border border-line bg-white px-6 py-14 text-center">
          <h2 class="title-sub">No destination by that name yet</h2>
          <p class="mt-2 text-muted">We can still plan a trip there for you.</p>
          <a routerLink="/plan-my-trip" class="btn-primary mt-6">Plan my trip</a>
        </div>
      } @else {
        @if (focus().length) {
          <section class="mb-12" aria-label="Our focus">
            <app-section-heading eyebrow="Our focus" title="Europe, Dubai and African safaris" intro="Paris, the Swiss Alps, rail journeys, Turkey, Dubai and the game parks of Africa." />
            <div class="grid auto-rows-[20rem] gap-4 sm:grid-cols-2 lg:grid-cols-4">
              @for (d of focus(); track d.id) { <app-destination-card [destination]="d" /> }
            </div>
          </section>
        }
        @for (group of grouped(); track group.country) {
          <section class="mb-12 last:mb-0" [attr.aria-label]="group.country">
            <div class="mb-4 flex items-end justify-between gap-4">
              <h2 class="title-sub">{{ group.country }}</h2>
              <p class="pb-1 text-sm text-muted">{{ group.destinations.length }} {{ group.destinations.length === 1 ? 'place' : 'places' }}</p>
            </div>
            <div class="grid auto-rows-[20rem] gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (d of group.destinations; track d.id; let last = $last) { <app-destination-card [destination]="d" [class]="last ? closingSpan(group.destinations.length) : ''" /> }
            </div>
          </section>
        }
      }
    </div>

    <app-story [html]="page()?.content" />
    <app-stats-band />
    <app-festive-cta />
  `,
})
export class DestinationsComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);

  protected readonly labels = REGION_LABELS;
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly all = signal<Destination[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly region = signal<Region | null>(null);
  protected readonly search = signal('');
  protected readonly country = signal<string | null>(null);
  private readonly order = computed(() => focusOrder(this.all()));
  protected readonly countries = computed(() =>
    [...new Set(this.all().filter((d) => !this.region() || d.region === this.region()).map((d) => d.country))].sort(this.order()),
  );
  protected readonly months = MONTH_NAMES;
  protected readonly month = signal<number | null>(null);
  /** Country names drifting under the opening photograph; each one filters the list. */
  protected readonly ribbon = computed(() =>
    [...new Set(this.all().map((d) => d.country))]
      .sort(this.order())
      .map((country) => ({ label: country, link: '/destinations', params: { country } })),
  );
  protected readonly regions = computed(() => [...new Set(this.all().map((d) => d.region))]);
  protected readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.all().filter(
      (d) => (!this.region() || d.region === this.region()) && (!this.country() || d.country === this.country()) && (this.month() === null || monthsIn(d.bestTime).includes(this.month()!)) && (!term || `${d.name} ${d.country} ${d.city ?? ''}`.toLowerCase().includes(term)),
    );
  });

  /** The focus places, shown on their own until the visitor starts narrowing the list. */
  protected readonly focus = computed(() =>
    this.region() || this.country() || this.month() !== null || this.search().trim()
      ? []
      : this.all().filter((d) => d.focusRank !== null).sort((a, b) => a.focusRank! - b.focusRank!),
  );
  protected readonly grouped = computed(() =>
    this.countries()
      .map((country) => ({ country, destinations: this.visible().filter((d) => d.country === country && !this.focus().includes(d)) }))
      .filter((group) => group.destinations.length),
  );

  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);

  constructor() {
    effect(() => {
      const country = this.params()?.get('country');
      if (country) {
        untracked(() => {
          this.region.set(null);
          this.country.set(country);
        });
      }
    });
    this.catalog.page('destinations').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('Destinations'),
    });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    // The catalogue is larger than one page, so pages are read until it is complete.
    const fetch = (page: number) => this.catalog.destinations({ page, pageSize: 60 });
    fetch(1)
      .pipe(
        expand((result) => (result.pagination.page < result.pagination.totalPages ? fetch(result.pagination.page + 1) : EMPTY)),
        reduce((items, result) => [...items, ...result.items], [] as Destination[]),
      )
      .subscribe({
      next: (items) => {
        this.all.set(items);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  /** The last card of a country stretches over what is left of its row. */
  protected closingSpan(count: number): string {
    return `${count % 2 ? 'sm:col-span-2' : ''} ${['lg:col-span-1', 'lg:col-span-3', 'lg:col-span-2'][count % 3]}`;
  }

  protected pickRegion(region: Region | null): void {
    this.region.set(region);
    this.country.set(null);
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
