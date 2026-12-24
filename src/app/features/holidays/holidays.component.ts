import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Category, DestinationIndex, ProductCard, ProductQuery } from '../../core/models/catalog.models';
import { CmsPage } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { EmptyStateComponent, ErrorStateComponent, ProductGridSkeletonComponent, SpinnerComponent } from '../../shared/components/feedback.components';
import { FestiveCtaComponent, JourneyStepsComponent, StoryComponent } from '../../shared/components/flourish.components';
import { MandalaComponent } from '../../shared/components/motifs.component';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { SrcsetPipe } from '../../shared/utils/images';
import { SeasonFinderComponent } from '../home/season-finder.component';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { byCountry, focusOrder } from '../../shared/utils/destinations';
import { SORT_OPTIONS } from '../../shared/utils/labels';
import { createPagedList } from '../../shared/utils/paged-list';

const TEXT_KEYS = ['search', 'destination', 'region', 'category', 'theme', 'style', 'holidayType', 'tourType', 'sort'] as const;
const NUMBER_KEYS = ['minDays', 'maxDays', 'maxPrice'] as const;

/** The URL holds the filters, so every search can be shared and the back button works. */
function queryFromParams(params: ParamMap): ProductQuery {
  const query: Record<string, string | number> = {};
  for (const key of TEXT_KEYS) {
    const value = params.get(key);
    if (value) query[key] = value;
  }
  for (const key of NUMBER_KEYS) {
    const value = Number(params.get(key));
    if (value > 0) query[key] = value;
  }
  return query as ProductQuery;
}

@Component({
  selector: 'app-holidays',
  imports: [StoryComponent, ReactiveFormsModule, RouterLink, SrcsetPipe, MandalaComponent, SectionHeadingComponent, SeasonFinderComponent, JourneyStepsComponent, FestiveCtaComponent, PageHeroComponent, ProductCardComponent, ProductGridSkeletonComponent, EmptyStateComponent, ErrorStateComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="page()?.eyebrow || 'Packages'" [title]="page()?.title || 'Holidays'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />

    <div class="container-page section-tight">
      <app-section-heading eyebrow="Themes" title="What are you in the mood for?" />
      <div class="grid grid-cols-3 gap-2.5 sm:gap-3 md:grid-cols-4 xl:grid-cols-7" role="group" aria-label="Theme">
        <button type="button" class="group relative flex min-h-16 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-rani-700 px-2 text-center text-white ring-offset-2 transition-[transform,box-shadow] duration-500 ease-spring hover:-translate-y-1 hover:shadow-lift"
                [class]="allThemesSpan()" [class.ring-4]="!filters().theme" [class.ring-marigold-400]="!filters().theme" [attr.aria-pressed]="!filters().theme" (click)="update({ theme: undefined })">
          <app-mandala class="absolute -inset-6 text-marigold-200/40" />
          <span class="relative font-display text-base leading-tight sm:text-lg">All themes</span>
        </button>
        @for (t of themes(); track t.id) {
          <button type="button" class="group media shine block aspect-[5/4] text-white ring-offset-2 transition-[transform,box-shadow] duration-500 ease-spring hover:-translate-y-1 hover:shadow-lift"
                  [class.ring-4]="filters().theme === t.slug" [class.ring-rani-600]="filters().theme === t.slug" [attr.aria-pressed]="filters().theme === t.slug" (click)="update({ theme: filters().theme === t.slug ? undefined : t.slug })">
            @if (t.imageUrl) { <img [src]="t.imageUrl" [attr.srcset]="t.imageUrl | srcset" sizes="(min-width: 1024px) 200px, 33vw" alt="" loading="lazy" /> }
            <span class="scrim-card absolute inset-0"></span>
            <span class="absolute inset-x-0 bottom-0 p-2 text-left font-display text-sm leading-tight sm:p-3 sm:text-lg">{{ t.name }}</span>
          </button>
        }
      </div>

      <p class="eyebrow mt-8 mb-3">Who is travelling</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" role="group" aria-label="Who is travelling">
        <button type="button" class="chip justify-center" [class.chip-active]="!filters().category" [attr.aria-pressed]="!filters().category" (click)="update({ category: undefined })">All holidays</button>
        @for (c of categories(); track c.id) {
          <button type="button" class="chip justify-center" [class.chip-active]="filters().category === c.slug" [attr.aria-pressed]="filters().category === c.slug" (click)="update({ category: c.slug })">{{ c.name }}</button>
        }
      </div>

      <div class="card mt-5 grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4 xl:grid-cols-7">
        <label class="col-span-2 block"><span class="field-label">Search</span><input class="input" type="search" [formControl]="searchControl" placeholder="Place or package" /></label>
        <label class="block"><span class="field-label">Region</span>
          <select class="input" (change)="update({ holidayType: undefined, region: value($event) })">
            <option value="" [selected]="!filters().region">All regions</option>
            @for (r of regions; track r.value) { <option [value]="r.value" [selected]="filters().region === r.value">{{ r.label }}</option> }
          </select>
        </label>
        <label class="block"><span class="field-label">Destination</span>
          <select class="input" (change)="update({ destination: value($event) })">
            <option value="" [selected]="!filters().destination">All destinations</option>
            @for (group of groups(); track group.country) {
              <optgroup [label]="group.country">@for (d of group.destinations; track d.id) { <option [value]="d.slug" [selected]="filters().destination === d.slug">{{ d.name }}</option> }</optgroup>
            }
          </select>
        </label>
        <label class="block"><span class="field-label">Travel style</span>
          <select class="input" (change)="update({ style: value($event) })">
            <option value="" [selected]="!filters().style">Any style</option>
            @for (s of styles(); track s.id) { <option [value]="s.slug" [selected]="filters().style === s.slug">{{ s.name }}</option> }
          </select>
        </label>
        <label class="block"><span class="field-label">Duration</span>
          <select class="input" (change)="duration(value($event))">
            @for (d of durations; track d.value) { <option [value]="d.value" [selected]="durationValue() === d.value">{{ d.label }}</option> }
          </select>
        </label>
        @if (config.showPrices()) {
          <label class="block"><span class="field-label">Budget per person</span>
            <select class="input" (change)="update({ maxPrice: number($event) })">
              <option value="" [selected]="!filters().maxPrice">Any budget</option>
              @for (b of budgets; track b) { <option [value]="b" [selected]="filters().maxPrice === b">Up to ₹{{ b.toLocaleString('en-IN') }}</option> }
            </select>
          </label>
        }
      </div>

      <div class="mt-5 mb-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-muted" role="status">
          @if (!list.loading() && list.pagination(); as p) { {{ p.totalRecords }} {{ p.totalRecords === 1 ? 'package' : 'packages' }} }
          @if (filtered()) { <button type="button" class="link-arrow ml-3" (click)="clear()">Clear filters</button> }
        </p>
        <label class="flex items-center gap-2 text-sm text-muted">Sort
          <select class="input !min-h-10 !w-auto !py-1.5" (change)="update({ sort: value($event) })">
            @for (s of sorts(); track s.value) { <option [value]="s.value" [selected]="(filters().sort || 'recommended') === s.value">{{ s.label }}</option> }
          </select>
        </label>
      </div>

      @if (list.error(); as err) {
        <app-error-state [message]="err.message" (retry)="list.reload()" />
      } @else if (list.loading()) {
        <app-product-grid-skeleton [count]="8" />
      } @else if (list.items().length === 0) {
        <app-empty-state icon="search" title="No packages match these filters" message="Try widening your search, or tell us what you have in mind and we will build it.">
          <button type="button" class="btn-secondary" (click)="clear()">Clear filters</button>
          <a routerLink="/plan-my-trip" class="btn-primary">Plan my trip</a>
        </app-empty-state>
      } @else {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (p of list.items(); track p.id) { <app-product-card [product]="p" /> }
        </div>
        @if (list.hasMore()) {
          <div class="mt-10 text-center">
            <button type="button" class="btn-secondary" [disabled]="list.loadingMore()" (click)="list.loadMore()">@if (list.loadingMore()) { <app-spinner /> } Show more packages</button>
          </div>
        }
      }
    </div>

    @if (destinations().length) {
      <section class="container-page section">
        <app-section-heading eyebrow="Season finder" title="Where will you go?" intro="Pick your month and see where the weather is at its best." />
        <app-season-finder [destinations]="destinations()" [focusFirst]="true" />
      </section>
    }
    <app-story [html]="page()?.content" />
    <app-journey-steps />
    <app-festive-cta />
  `,
})
export class HolidaysComponent {
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(PageMetaService);
  protected readonly config = inject(SiteConfigService);

  protected readonly page = signal<CmsPage | null>(null);
  private readonly terms = signal<Category[]>([]);
  protected readonly categories = computed(() => this.terms().filter((t) => t.type === 'category'));
  protected readonly themes = computed(() => this.terms().filter((t) => t.type === 'theme'));
  /** "All themes" takes whatever the themes leave of a row, so no row is left with a lone tile. */
  protected readonly allThemesSpan = computed(() => {
    const count = this.themes().length;
    return [
      ['col-span-3', 'col-span-2', 'col-span-1'][count % 3],
      ['md:col-span-4', 'md:col-span-3', 'md:col-span-2', 'md:col-span-1'][count % 4],
      ['xl:col-span-7', 'xl:col-span-6', 'xl:col-span-5', 'xl:col-span-4', 'xl:col-span-3', 'xl:col-span-2', 'xl:col-span-1'][count % 7],
    ].join(' ');
  });
  protected readonly styles = computed(() => this.terms().filter((t) => t.type === 'style'));
  protected readonly destinations = signal<DestinationIndex[]>([]);
  protected readonly groups = computed(() => {
    const order = focusOrder(this.destinations());
    return byCountry(this.destinations()).sort((a, b) => order(a.country, b.country));
  });
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly regions = [
    { value: 'india', label: 'India' }, { value: 'europe', label: 'Europe' }, { value: 'asia', label: 'Asia' },
    { value: 'middle_east', label: 'Middle East' }, { value: 'africa', label: 'Africa' }, { value: 'americas', label: 'Americas' },
  ];
  protected readonly durations = [
    { value: '', label: 'Any length' }, { value: '1-4', label: 'Up to 4 days' }, { value: '5-7', label: '5 to 7 days' },
    { value: '8-30', label: '8 days or more' },
  ];
  protected readonly budgets = [50000, 100000, 150000, 250000, 400000];
  protected readonly sorts = computed(() => (this.config.showPrices() ? SORT_OPTIONS : SORT_OPTIONS.filter((s) => !s.value.startsWith('price'))));

  protected readonly list = createPagedList<ProductCard, ProductQuery>({
    fetch: (query) => this.catalog.products(query),
    initialFilters: {},
    pageSize: 12,
    mode: 'infinite',
    autoLoad: false,
  });

  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly filters = computed(() => queryFromParams(this.params()));
  protected readonly filtered = computed(() => Object.keys(this.filters()).some((key) => key !== 'sort'));
  protected readonly durationValue = computed(() => {
    const { minDays, maxDays } = this.filters();
    return minDays && maxDays ? `${minDays}-${maxDays}` : '';
  });

  constructor() {
    this.catalog.page('holidays').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('Holiday packages'),
    });
    this.catalog.categories().subscribe({ next: (list) => this.terms.set(list), error: () => undefined });
    this.catalog.destinationIndex().subscribe({ next: (list) => this.destinations.set(list), error: () => undefined });

    effect(() => {
      const filters = this.filters();
      untracked(() => {
        if ((this.searchControl.value.trim() || undefined) !== filters.search) this.searchControl.setValue(filters.search ?? '', { emitEvent: false });
        this.list.replaceFilters(filters);
      });
    });

    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((value) => this.update({ search: value.trim() || undefined }));
  }

  protected value(event: Event): string | undefined {
    return (event.target as HTMLSelectElement).value || undefined;
  }

  protected number(event: Event): number | undefined {
    return Number((event.target as HTMLSelectElement).value) || undefined;
  }

  protected duration(value: string | undefined): void {
    const [minDays, maxDays] = (value ?? '').split('-').map(Number);
    this.update({ minDays: minDays || undefined, maxDays: maxDays || undefined });
  }

  protected update(patch: Partial<ProductQuery>): void {
    const queryParams = Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, value === undefined || value === '' ? null : String(value)]));
    void this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected clear(): void {
    this.searchControl.setValue('', { emitEvent: false });
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
}
