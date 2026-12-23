import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { DestinationDetail, ProductCard } from '../../core/models/catalog.models';
import { GalleryPhoto } from '../../core/models/engage.models';
import { CatalogService } from '../../core/services/catalog.service';
import { EngagementService } from '../../core/services/engagement.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { DestinationCardComponent, ProductCardComponent } from '../../shared/components/cards.components';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { ErrorStateComponent, ProductGridSkeletonComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { EnquireBandComponent } from '../../shared/components/flourish.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { MONTH_NAMES, monthsIn } from '../../shared/utils/destinations';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { REGION_LABELS } from '../../shared/utils/labels';

@Component({
  selector: 'app-destination-detail',
  imports: [
    RouterLink, EnquireBandComponent, PageHeroComponent, SectionHeadingComponent, ProductCardComponent, DestinationCardComponent, EnquiryFormComponent,
    LightboxComponent, ErrorStateComponent, SkeletonComponent, ProductGridSkeletonComponent, MoneyPipe, SrcsetPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <div class="container-page py-24">
        <app-error-state [title]="err.status === 404 ? 'Destination not found' : 'We couldn’t load this destination'" [message]="err.message" (retry)="load()" />
        <p class="mt-4 text-center"><a routerLink="/destinations" class="link-arrow">See all destinations</a></p>
      </div>
    } @else if (destination(); as d) {
      <app-page-hero size="tall" [eyebrow]="d.name === d.country ? regionLabel() : d.country" [title]="d.name" [subtitle]="d.shortDescription" [image]="d.imageUrl" [focal]="d.imageFocal">
        <a class="btn-brass" [routerLink]="[]" fragment="packages">View packages</a>
        <a class="btn-onimage" [routerLink]="[]" fragment="enquire">Plan this trip</a>
      </app-page-hero>

      <div class="border-b border-line bg-white">
        <dl class="container-page grid grid-cols-2 gap-6 py-6 text-sm lg:grid-cols-4">
          <div><dt class="field-label">Region</dt><dd class="font-semibold">{{ regionLabel() }}</dd></div>
          @if (d.bestTime) { <div><dt class="field-label">Best time to go</dt><dd class="font-semibold">{{ d.bestTime }}</dd></div> }
          <div><dt class="field-label">Packages</dt><dd class="font-semibold">{{ d.productCount }}</dd></div>
          @if (config.showPrices() && d.minPrice) { <div><dt class="field-label">Starting from</dt><dd class="font-semibold">{{ d.minPrice | money }} per person</dd></div> }
          @else if (d.reviewCount > 0) { <div><dt class="field-label">Traveller rating</dt><dd class="font-semibold">{{ d.rating.toFixed(1) }} from {{ d.reviewCount }}</dd></div> }
        </dl>
      </div>

      @if (bestMonths().length) {
        <section class="container-page pt-10">
          <p class="eyebrow mb-3">When to go</p>
          <ol class="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12" [attr.aria-label]="'Best months: ' + d.bestTime">
            @for (name of months; track name; let i = $index) {
              <li class="rounded-2xl border py-3 text-center text-sm font-bold" [class]="bestMonths().includes(i) ? 'border-marigold-500 bg-marigold-400 text-brand-900' : 'border-line bg-white text-muted'">
                {{ name.slice(0, 3) }}<span class="block text-base leading-none" aria-hidden="true">{{ bestMonths().includes(i) ? '✿' : '·' }}</span>
              </li>
            }
          </ol>
        </section>
      }

      @if (d.description) {
        <section class="container-page section-tight">
          <div class="prose-content story mx-auto max-w-5xl" [innerHTML]="d.description"></div>
        </section>
      }

      <section id="packages" class="container-page section-tight">
        <app-section-heading [title]="'Holiday packages in ' + d.name" intro="Each itinerary can be adjusted to your dates and group." />
        @if (loadingProducts()) {
          <app-product-grid-skeleton [count]="4" />
        } @else if (products().length) {
          <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">@for (p of products(); track p.id) { <app-product-card [product]="p" /> }</div>
        } @else {
          <p class="rounded-card border border-line bg-white p-6 text-muted">Packages for {{ d.name }} are being prepared. Send us your dates below and we will suggest an itinerary.</p>
        }
      </section>

      @if (photos().length) {
        <section class="container-page section-tight">
          <app-section-heading [title]="d.name + ' in pictures'" linkLabel="Full gallery" linkUrl="/gallery" />
          <div class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            @for (photo of photos(); track photo.id; let i = $index) {
              <button type="button" class="group media shine block aspect-square odd:-rotate-1 even:rotate-1 transition-transform duration-500 ease-spring hover:z-10 hover:rotate-0 hover:scale-105" (click)="lightbox.set(i)" [attr.aria-label]="'Open photo: ' + photo.title">
                <img [src]="photo.imageUrl" [attr.srcset]="photo.imageUrl | srcset" sizes="(min-width: 1024px) 300px, 50vw" [alt]="photo.altText" loading="lazy" />
              </button>
            }
          </div>
        </section>
      }

      <app-enquire-band id="enquire" eyebrow="Tailor-made" [heading]="'Plan your ' + d.name + ' trip'" intro="Share your dates and who is travelling. We reply with an itinerary and quotation you can change.">
        @for (key of [d.id]; track key) { <app-enquiry-form type="custom" [destinationId]="d.id" /> }
      </app-enquire-band>

      @if (d.similarDestinations.length) {
        <section class="section container-page">
          <app-section-heading title="You may also like" linkLabel="All destinations" linkUrl="/destinations" />
          <div class="grid auto-rows-[20rem] gap-4 sm:grid-cols-2 lg:grid-cols-4">@for (s of d.similarDestinations; track s.id) { <app-destination-card [destination]="s" /> }</div>
        </section>
      }
    } @else {
      <app-skeleton class="h-[34rem] w-full !rounded-none" />
      <div class="container-page section"><app-product-grid-skeleton [count]="4" /></div>
    }

    <app-lightbox [items]="lightboxItems()" [(index)]="lightbox" />
  `,
})
export class DestinationDetailComponent {
  private readonly catalog = inject(CatalogService);
  private readonly engagement = inject(EngagementService);
  private readonly meta = inject(PageMetaService);
  protected readonly config = inject(SiteConfigService);

  readonly slug = input.required<string>();
  protected readonly destination = signal<DestinationDetail | null>(null);
  protected readonly products = signal<ProductCard[]>([]);
  protected readonly photos = signal<GalleryPhoto[]>([]);
  protected readonly loadingProducts = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly lightbox = signal<number | null>(null);
  protected readonly regionLabel = computed(() => {
    const region = this.destination()?.region;
    return region ? REGION_LABELS[region] : '';
  });
  protected readonly lightboxItems = computed<LightboxItem[]>(() => this.photos().map((p) => ({ url: p.imageUrl, alt: p.altText, caption: p.caption || p.title, credit: p.credit, creditUrl: p.sourceUrl })));

  protected readonly months = MONTH_NAMES;
  protected readonly bestMonths = computed(() => monthsIn(this.destination()?.bestTime));

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  protected load(slug = this.slug()): void {
    this.error.set(null);
    this.destination.set(null);
    this.products.set([]);
    this.photos.set([]);
    this.loadingProducts.set(true);
    this.catalog.destination(slug).subscribe({
      next: (destination) => {
        this.destination.set(destination);
        this.meta.set(destination.seoTitle || `${destination.name} holiday packages`, destination.seoDescription || destination.shortDescription, destination.imageUrl);
      },
      error: (error: ApiError) => this.error.set(error),
    });
    this.catalog.products({ destination: slug, page: 1, pageSize: 24 }).subscribe({
      next: (page) => {
        this.products.set(page.items);
        this.loadingProducts.set(false);
      },
      error: () => this.loadingProducts.set(false),
    });
    this.engagement.gallery({ destination: slug, page: 1, pageSize: 8 }).subscribe({ next: (page) => this.photos.set(page.items), error: () => undefined });
  }
}
