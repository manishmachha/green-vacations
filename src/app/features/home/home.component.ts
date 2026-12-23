import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { HomeContent, HomeSection } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { DestinationCardComponent, OfferCardComponent, ProductCardComponent } from '../../shared/components/cards.components';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { StarRowComponent } from '../../shared/components/stars.components';
import { CountUpDirective, RevealDirective } from '../../shared/directives/motion.directives';
import { AutoplayDirective } from '../../shared/directives/autoplay.directive';
import { MandalaComponent, ToranComponent, isVideo } from '../../shared/components/motifs.component';
import { PetalsComponent } from '../../shared/fx/petals.component';
import { CmsLinkDirective } from '../../shared/directives/cms-link.directive';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { HomeHeroComponent } from './hero.component';
import { DestinationMarqueeComponent } from './marquee.component';
import { SeasonFinderComponent } from './season-finder.component';

/** The home page: renders the CMS sections in the order, and with the content, chosen by the administrator. */
@Component({
  selector: 'app-home',
  imports: [
    NgTemplateOutlet, RouterLink, HomeHeroComponent, SectionHeadingComponent, DestinationCardComponent, ProductCardComponent, OfferCardComponent,
    StarRowComponent, LightboxComponent, ErrorStateComponent, SkeletonComponent, RevealDirective, CmsLinkDirective, SrcsetPipe,
    CountUpDirective, AutoplayDirective, MandalaComponent, ToranComponent, PetalsComponent, DestinationMarqueeComponent, SeasonFinderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
})
export class HomeComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);

  protected readonly content = signal<HomeContent | null>(null);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly lightbox = signal<number | null>(null);

  protected readonly sections = computed(() => this.content()?.sections.filter((section) => this.hasContent(section)) ?? []);
  protected readonly photos = computed<LightboxItem[]>(() =>
    (this.sections().find((s) => s.sectionType === 'gallery_preview')?.data.photos ?? []).map((photo) => ({
      url: photo.imageUrl,
      alt: photo.altText,
      caption: photo.caption || photo.title,
    })),
  );

  protected readonly themeTabs = [
    { type: 'theme', label: 'By theme' },
    { type: 'category', label: 'By traveller' },
    { type: 'style', label: 'By style' },
  ] as const;
  protected readonly themeTab = signal<'theme' | 'category' | 'style'>('theme');
  /** Places shown in the featured block and the strip, so the month finder pictures different ones. */
  protected readonly pictured = computed(() =>
    (this.content()?.sections ?? [])
      .flatMap((s) => (s.sectionType === 'season_finder' ? [] : [...(s.data.destinations ?? []), ...(s.sectionType === 'destination_marquee' ? (s.data.index ?? []) : [])]))
      .map((d) => d.id),
  );

  /** The strip leaves out the featured places, so no picture appears twice. */
  protected readonly strip = computed(() => {
    const sections = this.content()?.sections ?? [];
    const featured = new Set(sections.find((s) => s.sectionType === 'featured_destinations')?.data.destinations?.map((d) => d.id));
    return sections.find((s) => s.sectionType === 'destination_marquee')?.data.index?.filter((d) => !featured.has(d.id)) ?? [];
  });

  /** Real figures from the catalogue, counted from the same list the finder and strip use. */
  protected readonly totals = computed(() => {
    const list = this.content()?.sections.find((s) => s.sectionType === 'season_finder')?.data.index ?? [];
    if (!list.length) return [];
    return [
      { value: new Set(list.map((d) => d.country)).size, label: 'Countries' },
      { value: list.length, label: 'Destinations' },
      { value: list.reduce((sum, d) => sum + d.productCount, 0), label: 'Holiday packages' },
    ];
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set(null);
    this.catalog.home().subscribe({
      next: (content) => {
        this.content.set(content);
        this.meta.set(content.seo.title, content.seo.description, content.sections.find((s) => s.sectionType === 'hero')?.data.banners?.find((b) => !isVideo(b.imageUrl))?.imageUrl);
      },
      error: (error: ApiError) => this.error.set(error),
    });
  }

  /** A section with nothing to show is left out rather than rendered as an empty block. */
  private hasContent(section: HomeSection): boolean {
    const data = section.data ?? {};
    const config = section.config ?? {};
    switch (section.sectionType) {
      case 'hero':
      case 'promo_banner':
        return !!data.banners?.length;
      case 'featured_destinations':
      case 'trending_destinations':
        return !!data.destinations?.length;
      case 'featured_products':
      case 'popular_tours':
      case 'recommended':
      case 'collection':
        return !!data.products?.length;
      case 'offers':
        return !!data.offers?.length;
      case 'categories':
        return !!data.categories?.length;
      case 'season_finder':
      case 'destination_marquee':
        return !!data.index?.length;
      case 'featured_itineraries':
        return !!data.itineraries?.length;
      case 'events_spotlight':
      case 'mice_spotlight':
      case 'charters_spotlight':
        return !!data.offerings?.length;
      case 'testimonials':
        return !!data.items?.length;
      case 'gallery_preview':
        return !!data.photos?.length;
      case 'services':
      case 'how_it_works':
      case 'why_choose_us':
      case 'video_moments':
        return !!config.items?.length;
      case 'custom_content':
        return !!(config.body || section.title);
      case 'cta':
        return !!section.title;
    }
  }
}
