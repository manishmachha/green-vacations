import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { ProductCard, ProductDetail } from '../../core/models/catalog.models';
import { CatalogService } from '../../core/services/catalog.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { ProductCardComponent } from '../../shared/components/cards.components';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { IconComponent } from '../../shared/components/icon.component';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { BreadcrumbsComponent } from '../../shared/components/navigation.components';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { FavoritesService } from '../../shared/services/favorites.service';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { ADVENTURE_LEVEL_LABELS, HOLIDAY_TYPE_LABELS, TOUR_TYPE_LABELS } from '../../shared/utils/labels';
import { ReviewsSectionComponent } from './reviews-section.component';
import { EnquireBandComponent } from '../../shared/components/flourish.components';

@Component({
  selector: 'app-package-detail',
  imports: [EnquireBandComponent, 
    RouterLink, BreadcrumbsComponent, IconComponent, ProductCardComponent, SectionHeadingComponent, EnquiryFormComponent, ReviewsSectionComponent,
    LightboxComponent, ErrorStateComponent, SkeletonComponent, MoneyPipe, SrcsetPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './package-detail.component.html',
})
export class PackageDetailComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);
  protected readonly config = inject(SiteConfigService);
  protected readonly favorites = inject(FavoritesService);

  readonly slug = input.required<string>();
  protected readonly product = signal<ProductDetail | null>(null);
  protected readonly related = signal<ProductCard[]>([]);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly lightbox = signal<number | null>(null);
  protected readonly labels = { level: ADVENTURE_LEVEL_LABELS, holiday: HOLIDAY_TYPE_LABELS, tour: TOUR_TYPE_LABELS };

  /** Hero first, then the gallery images, without repeats. */
  protected readonly images = computed<LightboxItem[]>(() => {
    const p = this.product();
    if (!p) return [];
    const all = [...(p.heroImageUrl ? [{ url: p.heroImageUrl, alt: p.title }] : []), ...p.images.map((i) => ({ url: i.url, alt: i.altText || p.title }))];
    return all.filter((image, index) => all.findIndex((other) => other.url === image.url) === index);
  });
  protected readonly tiles = computed(() => this.images().slice(0, this.images().length >= 5 ? 5 : this.images().length >= 3 ? 3 : 1));

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  protected load(slug = this.slug()): void {
    this.error.set(null);
    this.product.set(null);
    this.related.set([]);
    this.catalog.product(slug).subscribe({
      next: (product) => {
        this.product.set(product);
        this.meta.set(product.seoTitle || product.title, product.seoDescription || product.shortDescription, product.heroImageUrl);
      },
      error: (error: ApiError) => this.error.set(error),
    });
    this.catalog.relatedProducts(slug, 4).subscribe({ next: (list) => this.related.set(list), error: () => undefined });
  }
}
