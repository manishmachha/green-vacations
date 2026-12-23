import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DestinationIndex } from '../../core/models/catalog.models';
import { Banner } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { CmsLinkDirective } from '../../shared/directives/cms-link.directive';
import { HeaderService } from '../../shared/services/header.service';
import { SrcsetPipe } from '../../shared/utils/images';
import { AutoplayDirective } from '../../shared/directives/autoplay.directive';
import { MandalaComponent, isVideo } from '../../shared/components/motifs.component';
import { PetalsComponent } from '../../shared/fx/petals.component';
import { FxService } from '../../shared/fx/fx.service';
import { byCountry } from '../../shared/utils/destinations';

const INTERVAL_MS = 7000;

/** Full-screen opening: CMS banners as a slow slideshow, with a shortcut into the holiday listing. */
@Component({
  selector: 'app-home-hero',
  imports: [FormsModule, CmsLinkDirective, SrcsetPipe, AutoplayDirective, PetalsComponent, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="relative isolate flex min-h-[40rem] items-end overflow-hidden rounded-b-[2rem] bg-brand-900 text-white lg:h-[min(52rem,100svh)] lg:rounded-b-[3.5rem]"
             aria-roledescription="carousel" aria-label="Highlights" (mouseenter)="paused = true" (mouseleave)="paused = false" (focusin)="paused = true" (focusout)="paused = false">
      @for (banner of banners(); track banner.id; let i = $index) {
        @if (isVideo(banner.imageUrl)) {
          <video [appAutoplay]="i === index()" [src]="banner.imageUrl" class="absolute inset-0 -z-20 size-full object-cover transition-opacity duration-[1400ms]" [class.opacity-0]="i !== index()"></video>
        } @else {
          <img [src]="banner.imageUrl" [attr.srcset]="banner.imageUrl | srcset" sizes="100vw" alt="" [attr.loading]="i === 0 ? 'eager' : 'lazy'" [attr.fetchpriority]="i === 0 ? 'high' : null"
               class="absolute inset-0 -z-20 size-full bg-transparent object-cover transition-[opacity,transform] duration-[1800ms] ease-out-soft"
               [class.opacity-0]="i !== index()" [class.scale-110]="i !== index()" />
        }
      }
      <div class="scrim absolute inset-0 -z-10"></div>
      <app-petals />
      <app-mandala class="absolute -top-40 -right-40 size-[36rem] text-marigold-200/25" />

      <div class="container-page relative pt-32 pb-8 lg:pb-12">
        @if (current(); as banner) {
          <div class="max-w-3xl" aria-live="polite">
            <p class="mb-3 font-hand text-2xl text-marigold-200 sm:text-3xl">Namaste, where shall we go?</p>
            <h1 class="text-[2.5rem] leading-[1.08] sm:text-6xl lg:text-[4.25rem]">{{ banner.title }}</h1>
            <span class="rule-festive mt-5 block w-32" aria-hidden="true"></span>
            @if (banner.subtitle) { <p class="mt-5 max-w-xl text-base text-white/90 sm:text-lg">{{ banner.subtitle }}</p> }
            @if (banner.ctaLabel && banner.ctaUrl) { <a [appCmsLink]="banner.ctaUrl" class="btn-brass mt-7">{{ banner.ctaLabel }}</a> }
          </div>
        }

        <div class="mt-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <form class="grid w-full gap-px overflow-hidden rounded-[1.75rem] bg-line text-ink shadow-lift sm:grid-cols-[1fr_1fr_auto] lg:max-w-3xl" (ngSubmit)="search()" role="search" aria-label="Find a holiday">
            <label class="block bg-white px-4 py-2.5">
              <span class="block text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">Destination</span>
              <select class="mt-0.5 min-h-8 w-full bg-transparent py-1 text-sm font-semibold focus:outline-2 focus:outline-brass-500" name="destination" [(ngModel)]="destination">
                <option value="">Anywhere</option>
                @for (group of groups(); track group.country) {
                  <optgroup [label]="group.country">@for (d of group.destinations; track d.id) { <option [value]="d.slug">{{ d.name }}</option> }</optgroup>
                }
              </select>
            </label>
            <label class="block bg-white px-4 py-2.5">
              <span class="block text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">Where to</span>
              <select class="mt-0.5 min-h-8 w-full bg-transparent py-1 text-sm font-semibold focus:outline-2 focus:outline-brass-500" name="type" [(ngModel)]="holidayType">
                <option value="">India or abroad</option>
                <option value="domestic">Within India</option>
                <option value="international">International</option>
              </select>
            </label>
            <button type="submit" class="btn-primary !min-h-14 !rounded-none !translate-y-0 sm:!px-8">Find holidays</button>
          </form>

          <div class="flex flex-wrap gap-2 lg:flex-col lg:items-end" role="group" aria-label="Celebrate">
            <button type="button" class="chip !border-white/40 !bg-white/10 !text-white backdrop-blur-sm" (click)="fx.celebrate('holi')">Throw some colour</button>
            <button type="button" class="chip !border-white/40 !bg-white/10 !text-white backdrop-blur-sm" (click)="fx.celebrate('fireworks')">Light the sky</button>
          </div>

          @if (banners().length > 1) {
            <div class="flex shrink-0 gap-1" role="group" aria-label="Choose slide">
              @for (banner of banners(); track banner.id; let i = $index) {
                <button type="button" class="grid h-8 w-10 place-items-center" [attr.aria-label]="'Show slide ' + (i + 1)" [attr.aria-current]="i === index()" (click)="index.set(i)">
                  <span class="block h-2 rounded-full transition-all duration-300" [class]="i === index() ? 'w-8 bg-marigold-400' : 'w-2 bg-white/50'"></span>
                </button>
              }
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class HomeHeroComponent {
  readonly banners = input.required<Banner[]>();

  private readonly router = inject(Router);
  protected readonly index = signal(0);
  protected readonly current = computed(() => this.banners()[this.index()] ?? this.banners()[0]);
  private readonly destinations = signal<DestinationIndex[]>([]);
  protected readonly groups = computed(() => byCountry(this.destinations()));
  protected readonly fx = inject(FxService);
  protected readonly isVideo = isVideo;
  protected destination = '';
  protected holidayType = '';
  protected paused = false;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(inject(HeaderService).register());
    inject(CatalogService)
      .destinationIndex()
      .subscribe({ next: (list) => this.destinations.set(list), error: () => undefined });
    if (typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setInterval(() => {
        const count = this.banners().length;
        if (count > 1 && !this.paused && !document.hidden) this.index.update((i) => (i + 1) % count);
      }, INTERVAL_MS);
      destroy.onDestroy(() => clearInterval(timer));
    }
  }

  protected search(): void {
    const queryParams: Record<string, string> = {};
    if (this.destination) queryParams['destination'] = this.destination;
    if (this.holidayType) queryParams['holidayType'] = this.holidayType;
    void this.router.navigate(['/holidays'], { queryParams });
  }
}
