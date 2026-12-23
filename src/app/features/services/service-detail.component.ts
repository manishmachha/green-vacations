import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { OfferingDetail, OfferingModule } from '../../core/models/offerings.models';
import { OfferingsService } from '../../core/services/offerings.service';
import { ServiceCardComponent } from '../../shared/components/cards.components';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { EnquireBandComponent, JourneyStepsComponent } from '../../shared/components/flourish.components';
import { MandalaComponent } from '../../shared/components/motifs.component';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { RevealDirective } from '../../shared/directives/motion.directives';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { SERVICE_CONFIG } from './service-config';

@Component({
  selector: 'app-service-detail',
  imports: [
    RouterLink, JourneyStepsComponent, EnquireBandComponent, MandalaComponent, RevealDirective, PageHeroComponent, SectionHeadingComponent, ServiceCardComponent, EnquiryFormComponent,
    LightboxComponent, ErrorStateComponent, SkeletonComponent, SrcsetPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <div class="container-page py-24">
        <app-error-state [title]="err.status === 404 ? 'Service not found' : 'We couldn’t load this page'" [message]="err.message" (retry)="load()" />
        <p class="mt-4 text-center"><a [routerLink]="'/' + module()" class="link-arrow">Back to {{ settings().label }}</a></p>
      </div>
    } @else if (service(); as s) {
      <app-page-hero size="tall" [eyebrow]="settings().label" [title]="s.name" [subtitle]="s.tagline || ''" [image]="s.heroImageUrl">
        <a class="btn-brass" [routerLink]="[]" fragment="enquire">{{ settings().cta }}</a>
      </app-page-hero>

      <section class="section container-page">
        <p class="mx-auto max-w-5xl font-display text-2xl leading-snug text-brand-900 sm:text-3xl">{{ s.shortDescription }}</p>
        @if (s.description) { <div class="prose-content story mx-auto mt-6 max-w-5xl" [innerHTML]="s.description"></div> }
      </section>

      @if (s.highlights.length) {
        <section class="panel pattern-jaali relative overflow-clip bg-sand">
          <app-mandala class="absolute -top-28 -right-28 size-96 text-rani-600/20" />
          <div class="section container-page relative">
            <app-section-heading eyebrow="In the plan" title="What is covered" />
            <ul class="flex flex-wrap justify-center gap-4">
              @for (h of s.highlights; track h; let i = $index) {
                <li class="card card-hover group w-full p-5 sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]" appReveal>
                  <span class="grid size-11 place-items-center rounded-full bg-marigold-400 font-display text-lg text-brand-900 transition-transform duration-500 ease-spring group-hover:rotate-12">{{ i + 1 }}</span>
                  <span class="mt-3 block font-display text-lg leading-snug text-brand-900">{{ h }}</span>
                </li>
              }
            </ul>
          </div>
        </section>
      }

      @if (s.showcase.length) {
        <section class="container-page section-tight">
          <app-section-heading title="For inspiration" />
          <div class="grid gap-2 sm:gap-3" [class]="showcaseGrid(s.showcase.length)">
            @for (item of s.showcase; track item.id; let i = $index) {
              <button type="button" class="group media shine block transition-transform duration-500 ease-spring hover:z-10 hover:scale-105" [class]="s.showcase.length < 3 ? 'aspect-[16/9]' : 'aspect-square'" (click)="lightbox.set(i)" [attr.aria-label]="'Open photo: ' + item.title">
                <img [src]="item.imageUrl" [attr.srcset]="item.imageUrl | srcset" [sizes]="s.showcase.length < 3 ? '100vw' : '(min-width: 1024px) 300px, 50vw'" [alt]="item.title" loading="lazy" />
              </button>
            }
          </div>
        </section>
      }

      <app-journey-steps />

      <app-enquire-band id="enquire" class="mt-10" [eyebrow]="s.name" [heading]="settings().formTitle" [intro]="settings().formIntro">
        @for (key of [s.id]; track key) { <app-enquiry-form [type]="settings().enquiryType" [offerings]="allInModule()" [offeringId]="s.id" /> }
      </app-enquire-band>

      @if (s.related.length) {
        <section class="section container-page">
          <app-section-heading [title]="'More from ' + settings().label" [linkLabel]="'All of ' + settings().label" [linkUrl]="'/' + module()" />
          <div class="grid grid-cols-2 gap-5 lg:grid-cols-4">@for (r of s.related.slice(0, 4); track r.id) { <app-service-card [service]="r" /> }</div>
        </section>
      }
    } @else {
      <app-skeleton class="h-[34rem] w-full !rounded-none" />
      <div class="container-page section"><app-skeleton class="h-48 w-full" /></div>
    }

    <app-lightbox [items]="lightboxItems()" [(index)]="lightbox" />
  `,
})
export class ServiceDetailComponent {
  private readonly offerings = inject(OfferingsService);
  private readonly meta = inject(PageMetaService);

  readonly module = input.required<OfferingModule>();
  readonly slug = input.required<string>();
  protected readonly settings = computed(() => SERVICE_CONFIG[this.module()]);
  protected readonly service = signal<OfferingDetail | null>(null);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly lightbox = signal<number | null>(null);
  protected readonly allInModule = computed(() => {
    const s = this.service();
    return s ? [s, ...s.related].sort((a, b) => a.sortOrder - b.sortOrder) : [];
  });
  protected readonly lightboxItems = computed<LightboxItem[]>(() => (this.service()?.showcase ?? []).map((s) => ({ url: s.imageUrl, alt: s.title, caption: s.caption || s.title })));

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  protected load(slug = this.slug()): void {
    this.service.set(null);
    this.error.set(null);
    this.offerings.detail(slug).subscribe({
      next: (service) => {
        this.service.set(service);
        this.meta.set(service.seoTitle || service.name, service.seoDescription || service.shortDescription, service.heroImageUrl);
      },
      error: (error: ApiError) => this.error.set(error),
    });
  }

  /** Columns follow the number of photos, so a short set never leaves empty cells. */
  protected showcaseGrid(count: number): string {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'sm:grid-cols-2';
    if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
    return 'grid-cols-2 lg:grid-cols-4';
  }
}
