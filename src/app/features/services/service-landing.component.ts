import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { CmsPage } from '../../core/models/cms.models';
import { Offering, OfferingModule, ShowcaseItem } from '../../core/models/offerings.models';
import { CatalogService } from '../../core/services/catalog.service';
import { OfferingsService } from '../../core/services/offerings.service';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { LightboxComponent, LightboxItem } from '../../shared/components/lightbox.component';
import { EnquireBandComponent, JourneyStepsComponent, RibbonComponent, StoryComponent } from '../../shared/components/flourish.components';
import { MandalaComponent, ToranComponent } from '../../shared/components/motifs.component';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PetalsComponent } from '../../shared/fx/petals.component';
import { SectionHeadingComponent } from '../../shared/components/section-heading.component';
import { RevealDirective } from '../../shared/directives/motion.directives';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { SERVICE_CONFIG } from './service-config';

/** Landing page for Events, MICE and Charters: CMS heading, the services, inspiration photos and an enquiry form. */
@Component({
  selector: 'app-service-landing',
  imports: [RouterLink, StoryComponent, RibbonComponent, JourneyStepsComponent, EnquireBandComponent, ToranComponent, MandalaComponent, PetalsComponent, PageHeroComponent, SectionHeadingComponent, EnquiryFormComponent, LightboxComponent, ErrorStateComponent, SkeletonComponent, RevealDirective, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero size="tall" [eyebrow]="page()?.eyebrow || settings().label" [title]="page()?.title || settings().label" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null">
      <a class="btn-brass" [routerLink]="[]" fragment="enquire">{{ settings().cta }}</a>
      <a class="btn-onimage" [routerLink]="[]" fragment="services">{{ settings().listTitle }}</a>
    </app-page-hero>

    @if (ribbon().length) { <app-ribbon [items]="ribbon()" /> }

    <section id="services" class="panel relative mt-3 overflow-clip" [class]="module() === 'events' ? 'bg-rani-700/5' : module() === 'mice' ? 'pattern-jaali bg-peacock-500/10' : 'pattern-jaali bg-sand'">
      @if (module() === 'events') { <app-toran /> <app-petals [density]="18" /> }
      <app-mandala class="absolute -top-28 -right-28 size-96" [class]="module() === 'mice' ? 'text-peacock-500/25' : 'text-rani-600/20'" />
      @if (module() === 'charters') {
        <svg viewBox="0 0 1200 90" preserveAspectRatio="none" class="pointer-events-none absolute inset-x-0 top-2 h-20 w-full" aria-hidden="true">
          <path d="M-20 70C220-10 430 90 640 40S1020 0 1220 45" fill="none" stroke="#c2185b" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round" />
          <path d="M-14 0h19L-3-10h5l11 10h7c5 0 5 4 0 4H2L-9 17h-4l9-13h-19l-4 5h-3l3-7-3-7h3Z" fill="#17493f" style="offset-path: path('M-20 70C220-10 430 90 640 40S1020 0 1220 45'); offset-rotate: auto; animation: fly 24s linear infinite" />
        </svg>
      }
      <div class="section container-page relative">
        <app-section-heading [eyebrow]="settings().label" [title]="settings().listTitle" />
        @if (error(); as err) {
          <app-error-state [message]="err.message" (retry)="load()" />
        } @else if (loading()) {
          <div class="grid gap-4 sm:grid-cols-2">@for (_ of [1, 2, 3, 4]; track $index) { <app-skeleton class="h-72 w-full" /> }</div>
        } @else if (services().length === 0) {
          <p class="rounded-card border border-line bg-white p-6 text-muted">Details are being updated. Send us an enquiry below and we will help.</p>
        } @else if (module() === 'events') {
          <!-- The photograph is a large tile the cards flow around, so no column is ever left empty. -->
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            @if (cover().length) {
              <li class="sm:col-span-2 lg:row-span-2">
                <div class="arch arch-frame h-full"><div class="arch media h-full min-h-[24rem]">
                  @for (shot of cover(); track shot.id; let i = $index) {
                    <img [src]="shot.imageUrl" [attr.srcset]="shot.imageUrl | srcset" sizes="(min-width: 1024px) 50vw, 100vw" [alt]="shot.title" loading="lazy" class="crossfade absolute inset-0 size-full object-cover" [style.animation-delay.s]="i * 4" />
                  }
                </div></div>
              </li>
            }
            @for (s of services(); track s.id) {
              <li appReveal>
                <a [routerLink]="['/events', s.slug]" class="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-rani-600 hover:shadow-lift">
                  <span class="media shine block aspect-[16/10] !rounded-b-none">@if (s.heroImageUrl) { <img [src]="s.heroImageUrl" [attr.srcset]="s.heroImageUrl | srcset" sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" /> }</span>
                  <span class="block p-4">
                    <span class="block font-display text-xl leading-snug text-brand-900">{{ s.name }}</span>
                    <span class="mt-1 line-clamp-2 text-sm text-muted">{{ s.tagline || s.shortDescription }}</span>
                  </span>
                </a>
              </li>
            }
            <li [class]="closingSpan()">
              <a [routerLink]="[]" fragment="enquire" class="pattern-jaali-light flex h-full min-h-48 flex-col items-center justify-center gap-4 rounded-3xl bg-gradient-to-br from-brand-800 to-rani-700 p-6 text-center text-white transition-transform duration-300 hover:-translate-y-1">
                <span class="font-display text-2xl">Something else in mind?</span>
                <span class="btn-brass">{{ settings().cta }}</span>
              </a>
            </li>
          </ul>
        } @else {
          <div class="flex flex-wrap justify-center gap-4">
            @for (s of services(); track s.id; let i = $index) {
              <a [routerLink]="['/' + s.module, s.slug]" class="group media shine block min-h-80 w-full text-white sm:w-[calc(50%-0.5rem)]" [class]="i < 2 ? 'lg:min-h-[28rem]' : 'lg:w-[calc(33.333%-0.7rem)] lg:min-h-96'" appReveal>
                @if (s.heroImageUrl) { <img [src]="s.heroImageUrl" [attr.srcset]="s.heroImageUrl | srcset" sizes="(min-width: 1024px) 600px, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" /> }
                <span class="scrim absolute inset-0"></span>
                <span class="absolute top-4 left-5 font-display text-5xl text-white/70">0{{ i + 1 }}</span>
                <span class="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <span class="block font-display text-2xl leading-tight sm:text-3xl">{{ s.name }}</span>
                  @if (s.tagline) { <span class="mt-1.5 block text-sm text-white/85">{{ s.tagline }}</span> }
                  <span class="mt-3 flex flex-wrap gap-1.5">
                    @for (h of s.highlights.slice(0, 3); track h) { <span class="rounded-full border border-white/40 bg-black/25 px-3 py-1 text-xs backdrop-blur-sm">{{ h }}</span> }
                  </span>
                </span>
              </a>
            }
          </div>
        }
      </div>
    </section>

    <app-story [html]="page()?.content" />

    @if (inspiration().length) {
      <section class="container-page section">
        <app-section-heading eyebrow="Inspiration" title="For inspiration" intro="Photographs to help you picture it." />
        <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          @for (item of inspiration(); track item.id; let i = $index) {
            <button type="button" class="group media shine block aspect-[4/5] text-left text-white odd:-rotate-2 even:rotate-2 transition-transform duration-500 ease-spring hover:z-10 hover:rotate-0 hover:scale-105" (click)="lightbox.set(i)" [attr.aria-label]="'Open photo: ' + item.title">
              <img [src]="item.imageUrl" [attr.srcset]="item.imageUrl | srcset" sizes="(min-width: 1024px) 300px, 50vw" [alt]="item.title" loading="lazy" />
              <span class="scrim-card absolute inset-0"></span>
              <span class="absolute inset-x-0 bottom-0 p-3 font-hand text-base">{{ item.title }}</span>
            </button>
          }
        </div>
      </section>
    }

    <app-journey-steps />

    <app-enquire-band id="enquire" class="mt-10" [eyebrow]="settings().label" [heading]="settings().formTitle" [intro]="settings().formIntro">
      @if (!loading()) {
        @for (key of [module()]; track key) { <app-enquiry-form [type]="settings().enquiryType" [offerings]="services()" /> }
      } @else {
        <app-skeleton class="h-96 w-full" />
      }
    </app-enquire-band>

    <app-lightbox [items]="lightboxItems()" [(index)]="lightbox" />
  `,
})
export class ServiceLandingComponent {
  private readonly catalog = inject(CatalogService);
  private readonly offerings = inject(OfferingsService);
  private readonly meta = inject(PageMetaService);

  readonly module = input.required<OfferingModule>();
  protected readonly settings = computed(() => SERVICE_CONFIG[this.module()]);
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly services = signal<Offering[]>([]);
  protected readonly showcase = signal<ShowcaseItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly lightbox = signal<number | null>(null);
  protected readonly ribbon = computed(() => this.services().map((s) => ({ label: s.name, link: ['/' + s.module, s.slug] })));
  /** Events show their first photographs in the arch, so the grid below carries the others. */
  protected readonly cover = computed(() => (this.module() === 'events' ? this.showcase().slice(0, 4) : []));
  /** The closing tile takes whatever is left of the last row; the photograph counts as four cells on wide screens. */
  protected readonly closingSpan = computed(() => {
    const cards = this.services().length;
    const wide = 4 - ((cards + (this.cover().length ? 4 : 0)) % 4);
    const medium = cards % 2 ? 'sm:col-span-1' : 'sm:col-span-2';
    return `${medium} ${['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4'][wide]}`;
  });
  protected readonly inspiration = computed(() => this.showcase().slice(this.cover().length));
  protected readonly lightboxItems = computed<LightboxItem[]>(() => this.inspiration().map((s) => ({ url: s.imageUrl, alt: s.title, caption: s.caption || s.title })));

  constructor() {
    effect(() => {
      this.module();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    const module = this.module();
    this.page.set(null);
    this.services.set([]);
    this.showcase.set([]);
    this.loading.set(true);
    this.error.set(null);
    this.catalog.page(module).subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set(this.settings().label),
    });
    this.offerings.list(module).subscribe({
      next: (list) => {
        this.services.set(list);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
    this.offerings.showcase(module, 8).subscribe({ next: (list) => this.showcase.set(list), error: () => undefined });
  }
}
