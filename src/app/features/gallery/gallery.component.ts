import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CmsPage } from '../../core/models/cms.models';
import { GalleryFilters, GalleryPhoto } from '../../core/models/engage.models';
import { CatalogService } from '../../core/services/catalog.service';
import { EngagementService } from '../../core/services/engagement.service';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../shared/components/feedback.components';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { FestiveCtaComponent, StoryComponent } from '../../shared/components/flourish.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { createPagedList } from '../../shared/utils/paged-list';

const ASPECT: Record<GalleryPhoto['orientation'], string> = { landscape: 'aspect-[4/3]', portrait: 'aspect-[3/4]', square: 'aspect-square' };

@Component({
  selector: 'app-gallery',
  imports: [StoryComponent, FestiveCtaComponent, PageHeroComponent, LightboxComponent, EmptyStateComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="page()?.eyebrow || 'In pictures'" [title]="page()?.title || 'Gallery'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />

    <div class="container-page section-tight">
      <div class="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Category">
          <button type="button" class="chip" [class.chip-active]="!category()" [attr.aria-pressed]="!category()" (click)="filter({ category: null })">All photos</button>
          @for (c of filters()?.categories ?? []; track c.slug) {
            <button type="button" class="chip" [class.chip-active]="category() === c.slug" [attr.aria-pressed]="category() === c.slug" (click)="filter({ category: c.slug })">{{ c.name }}</button>
          }
        </div>
        <label class="block w-full lg:w-64"><span class="sr-only">Destination</span>
          <select class="input" (change)="filter({ destination: value($event) })">
            <option value="" [selected]="!destination()">All destinations</option>
            @for (group of groups(); track group.country) {
              <optgroup [label]="group.country">@for (d of group.destinations; track d.slug) { <option [value]="d.slug" [selected]="destination() === d.slug">{{ d.name }}</option> }</optgroup>
            }
          </select>
        </label>
      </div>

      @if (list.error(); as err) {
        <app-error-state [message]="err.message" (retry)="list.reload()" />
      } @else if (list.loading()) {
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">@for (_ of [1, 2, 3, 4, 5, 6, 7, 8]; track $index) { <app-skeleton class="aspect-square" /> }</div>
      } @else if (list.items().length === 0) {
        <app-empty-state icon="photo" title="No photos here yet" message="Try another category or destination.">
          <button type="button" class="btn-secondary" (click)="filter({ category: null, destination: null })">Show all photos</button>
        </app-empty-state>
      } @else {
        <div class="columns-2 gap-2 sm:gap-3 md:columns-3 lg:columns-4">
          @for (photo of list.items(); track photo.id; let i = $index) {
            <figure class="group/print mb-3 break-inside-avoid rounded-[1.75rem] border border-line bg-white p-2 shadow-soft transition-[transform,box-shadow] duration-500 ease-spring odd:-rotate-1 even:rotate-1 hover:rotate-0 hover:shadow-lift">
              <button type="button" class="group media shine block w-full" [class]="aspect[photo.orientation]" (click)="lightbox.set(i)" [attr.aria-label]="'Open photo: ' + photo.title">
                <img [src]="photo.imageUrl" [attr.srcset]="photo.imageUrl | srcset" sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw" [alt]="photo.altText" loading="lazy" />
              </button>
              <figcaption class="truncate px-2 pt-2 pb-1 font-hand text-sm text-brand-900">{{ photo.title }}</figcaption>
            </figure>
          }
        </div>
        @if (list.hasMore()) {
          <div class="mt-8 text-center"><button type="button" class="btn-secondary" [disabled]="list.loadingMore()" (click)="list.loadMore()">@if (list.loadingMore()) { <app-spinner /> } Show more photos</button></div>
        }
      }
    </div>

    <app-story [html]="page()?.content" />
    <app-festive-cta />

    <app-lightbox [items]="lightboxItems()" [(index)]="lightbox" />
  `,
})
export class GalleryComponent {
  private readonly engagement = inject(EngagementService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(PageMetaService);

  protected readonly aspect = ASPECT;
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly filters = signal<GalleryFilters | null>(null);
  protected readonly lightbox = signal<number | null>(null);

  protected readonly groups = computed(() => {
    const groups = new Map<string, { name: string; slug: string }[]>();
    for (const d of this.filters()?.destinations ?? []) groups.set(d.country, [...(groups.get(d.country) ?? []), d]);
    return [...groups].map(([country, destinations]) => ({ country, destinations }));
  });

  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly category = computed(() => this.params().get('category') ?? '');
  protected readonly destination = computed(() => this.params().get('destination') ?? '');

  protected readonly list = createPagedList<GalleryPhoto, { category?: string; destination?: string }>({
    fetch: (query) => this.engagement.gallery(query),
    initialFilters: {},
    pageSize: 24,
    mode: 'infinite',
    autoLoad: false,
  });

  protected readonly lightboxItems = computed<LightboxItem[]>(() =>
    this.list.items().map((p) => ({ url: p.imageUrl, alt: p.altText, caption: [p.title, p.destinationName].filter(Boolean).join(' · '), credit: p.credit, creditUrl: p.sourceUrl })),
  );

  constructor() {
    inject(CatalogService).page('gallery').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('Gallery'),
    });
    this.engagement.galleryFilters().subscribe({ next: (filters) => this.filters.set(filters), error: () => undefined });
    effect(() => {
      const category = this.category() || undefined;
      const destination = this.destination() || undefined;
      untracked(() => this.list.replaceFilters({ category, destination }));
    });
  }

  protected value(event: Event): string | null {
    return (event.target as HTMLSelectElement).value || null;
  }

  protected filter(queryParams: { category?: string | null; destination?: string | null }): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
