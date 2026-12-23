import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CmsPage, SectionItem } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { FestiveCtaComponent, JourneyStepsComponent, StatsBandComponent } from '../../shared/components/flourish.components';
import { MandalaComponent } from '../../shared/components/motifs.component';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { RevealDirective } from '../../shared/directives/motion.directives';
import { SiteBlocksService } from '../../shared/services/site-blocks.service';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { CmsLinkDirective } from '../../shared/directives/cms-link.directive';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';

/** About page: copy from the CMS page, services from the home page's service tiles. */
@Component({
  selector: 'app-about',
  imports: [PageHeroComponent, SectionHeadingComponent, CmsLinkDirective, SrcsetPipe, StatsBandComponent, JourneyStepsComponent, FestiveCtaComponent, MandalaComponent, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero size="tall" [eyebrow]="page()?.eyebrow || 'About us'" [title]="page()?.title || 'About Green Vacations'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />
    <section class="section container-page">
      <div class="prose-content story mx-auto max-w-5xl" [innerHTML]="page()?.content ?? ''"></div>
    </section>

    <app-stats-band />

    @if (services().length) {
      <section class="section container-page">
        <app-section-heading eyebrow="Four ways" title="What we plan" />
        <div class="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          @for (item of services(); track item.title) {
            <a [appCmsLink]="item.url" class="group block" appReveal>
              <div class="arch arch-frame"><div class="arch media shine aspect-[3/4]">@if (item.imageUrl) { <img [src]="item.imageUrl" [attr.srcset]="item.imageUrl | srcset" sizes="(min-width: 1024px) 300px, 50vw" [alt]="item.title" loading="lazy" /> }</div></div>
              <h3 class="mt-4 text-2xl text-brand-900">{{ item.title }}</h3>
              <p class="mt-1.5 text-sm text-muted">{{ item.text }}</p>
            </a>
          }
        </div>
      </section>
    }

    @if (reasons().length) {
      <section class="panel pattern-jaali-light relative overflow-clip bg-brand-800 text-white">
        <app-mandala class="absolute -top-28 -right-28 size-96 text-marigold-200/25" />
        <div class="section container-page relative">
          <app-section-heading eyebrow="Why Green Vacations" [title]="reasonsTitle()" [inverse]="true" />
          <ul class="flex flex-wrap justify-center gap-4">
            @for (item of reasons(); track item.title) {
              <li class="group w-full rounded-3xl border border-white/15 bg-white/8 p-6 transition-transform duration-500 ease-spring hover:-translate-y-1.5 sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]" appReveal>
                <span class="block text-3xl text-marigold-400 transition-transform duration-700 group-hover:rotate-90" aria-hidden="true">✿</span>
                <span class="mt-3 block font-display text-xl">{{ item.title }}</span>
                <span class="mt-2 block text-sm text-white/75">{{ item.text }}</span>
              </li>
            }
          </ul>
        </div>
      </section>
    }

    <app-journey-steps class="mt-10" />
    <app-festive-cta />
  `,
})
export class AboutComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly services = signal<SectionItem[]>([]);
  private readonly blocks = inject(SiteBlocksService);
  protected readonly reasons = computed(() => this.blocks.section('why_choose_us')?.config.items ?? []);
  protected readonly reasonsTitle = computed(() => this.blocks.section('why_choose_us')?.title || 'Why travel with us');

  constructor() {
    this.catalog.page('about-us').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('About us'),
    });
    this.catalog.home().subscribe({
      next: (home) => this.services.set(home.sections.find((s) => s.sectionType === 'services')?.config.items ?? []),
      error: () => undefined,
    });
  }
}
