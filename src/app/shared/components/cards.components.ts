import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Destination, Offer, ProductCard } from '../../core/models/catalog.models';
import { Offering } from '../../core/models/offerings.models';
import { SiteConfigService } from '../../core/services/site-config.service';
import { RevealDirective, SpotlightDirective, TiltDirective } from '../directives/motion.directives';
import { MoneyPipe } from '../pipes/money.pipe';
import { FavoritesService } from '../services/favorites.service';
import { SrcsetPipe } from '../utils/images';
import { IconComponent } from './icon.component';

/** Package card used in every listing, including the save-to-account toggle. */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink, IconComponent, MoneyPipe, SrcsetPipe, SpotlightDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  hostDirectives: [RevealDirective],
  template: `
    @let p = product();
    <article appSpotlight class="group card card-hover flex h-full flex-col overflow-hidden">
      <div class="media shine aspect-[4/3] !rounded-b-none">
        @if (p.heroImageUrl) {
          <img [src]="p.heroImageUrl" [attr.srcset]="p.heroImageUrl | srcset" sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw" [alt]="p.title" loading="lazy" decoding="async" [style.object-position]="p.imageFocal || 'center'" />
        }
        @if (p.discountPercent > 0 && config.showPrices()) { <span class="badge absolute bottom-3 left-3 bg-marigold-400 text-brand-900">{{ p.discountPercent }}% off</span> }
      </div>
      <div class="flex flex-1 flex-col p-5">
        <p class="flex items-center justify-between gap-3 text-xs font-semibold tracking-[0.1em] text-brass-700 uppercase">
          <span class="truncate">{{ p.destinationName }}</span>
          <span class="shrink-0 text-muted">{{ p.durationNights }}N · {{ p.durationDays }}D</span>
        </p>
        <h3 class="mt-2 text-xl leading-snug text-brand-900">
          <a [routerLink]="['/packages', p.slug]" class="after:absolute after:inset-0">{{ p.title }}</a>
        </h3>
        <p class="mt-2 line-clamp-2 text-sm text-muted">{{ p.shortDescription }}</p>
        @if (p.reviewCount > 0) {
          <p class="mt-2 flex items-center gap-1.5 text-sm"><app-icon name="star" [filled]="true" class="size-4 text-brass-500" />{{ p.rating.toFixed(1) }} <span class="text-muted">({{ p.reviewCount }})</span></p>
        }
        <div class="mt-auto pt-4">
          <div class="flex items-end justify-between gap-3 border-t border-line pt-4">
            <p class="leading-tight">
              @if (config.showPrices()) {
                <span class="block text-xs text-muted">From, per person</span>
                <span class="text-lg font-bold text-brand-900">{{ p.finalPrice | money }}</span>
                @if (p.finalPrice < p.price) { <s class="ml-1.5 text-xs text-muted">{{ p.price | money }}</s> }
              } @else {
                <span class="block text-sm font-semibold text-brand-900">Price on request</span>
              }
            </p>
            <span class="link-arrow pointer-events-none" aria-hidden="true">View</span>
          </div>
        </div>
      </div>
      <button type="button" class="absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-brand-900 transition-[color,transform] duration-300 ease-spring hover:scale-115 hover:text-rani-600 active:scale-95"
              [class.!text-rani-600]="saved()" [attr.aria-pressed]="saved()" [attr.aria-label]="(saved() ? 'Remove from saved: ' : 'Save: ') + p.title"
              [disabled]="busy()" (click)="favorites.toggle(p)">
        <app-icon name="heart" [filled]="saved()" class="size-5" />
      </button>
    </article>
  `,
})
export class ProductCardComponent {
  readonly product = input.required<ProductCard>();
  protected readonly favorites = inject(FavoritesService);
  protected readonly config = inject(SiteConfigService);
  protected readonly saved = computed(() => this.favorites.isSaved(this.product().id));
  protected readonly busy = computed(() => this.favorites.isBusy(this.product().id));
}

/** Image-led tile for a destination; fills whatever height its grid cell gives it. */
@Component({
  selector: 'app-destination-card',
  imports: [RouterLink, MoneyPipe, SrcsetPipe, TiltDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  hostDirectives: [RevealDirective],
  template: `
    @let d = destination();
    <a appTilt [routerLink]="['/destinations', d.slug]" class="group media shine block h-full min-h-72 text-white" [class.arch]="arch()">
      @if (d.imageUrl) {
        <img [src]="d.imageUrl" [attr.srcset]="d.imageUrl | srcset" sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" [alt]="d.name" loading="lazy" decoding="async" [style.object-position]="d.imageFocal || 'center'" />
      }
      <div class="scrim-card absolute inset-0"></div>
      <div class="absolute inset-x-0 bottom-0 p-5">
        <p><span class="stamp">{{ d.country }}</span></p>
        <h3 class="mt-2 text-[1.625rem] leading-tight">{{ d.name }}</h3>
        <p class="mt-1 text-sm text-white/85">
          {{ d.productCount }} {{ d.productCount === 1 ? 'package' : 'packages' }}
          @if (config.showPrices() && d.minPrice) { · from {{ d.minPrice | money }} }
        </p>
      </div>
    </a>
  `,
})
export class DestinationCardComponent {
  readonly destination = input.required<Destination>();
  /** Portrait cards can take the jharokha arch. */
  readonly arch = input(false);
  protected readonly config = inject(SiteConfigService);
}

/** A service under Events, MICE or Charters. */
@Component({
  selector: 'app-service-card',
  imports: [RouterLink, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  hostDirectives: [RevealDirective],
  template: `
    @let s = service();
    <a [routerLink]="['/' + s.module, s.slug]" class="group flex h-full flex-col">
      <div class="arch arch-frame"><div class="arch media shine aspect-[4/5]">
        @if (s.heroImageUrl) { <img [src]="s.heroImageUrl" [attr.srcset]="s.heroImageUrl | srcset" sizes="(min-width: 1024px) 320px, 50vw" [alt]="s.name" loading="lazy" decoding="async" /> }
      </div></div>
      <h3 class="mt-4 text-xl leading-snug" [class]="inverse() ? 'text-white' : 'text-brand-900'">{{ s.name }}</h3>
      <p class="mt-1.5 line-clamp-3 text-sm" [class]="inverse() ? 'text-white/75' : 'text-muted'">{{ s.shortDescription }}</p>
    </a>
  `,
})
export class ServiceCardComponent {
  readonly service = input.required<Offering>();
  readonly inverse = input(false);
}

@Component({
  selector: 'app-offer-card',
  imports: [RouterLink, DecimalPipe, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  hostDirectives: [RevealDirective],
  template: `
    @let o = offer();
    <a routerLink="/offers" [fragment]="o.slug" class="group media block h-full min-h-64 text-white">
      @if (o.bannerUrl) { <img [src]="o.bannerUrl" [attr.srcset]="o.bannerUrl | srcset" sizes="(min-width: 768px) 50vw, 100vw" [alt]="o.title" loading="lazy" decoding="async" /> }
      <div class="scrim absolute inset-0"></div>
      <div class="absolute inset-x-0 bottom-0 p-6">
        @if (config.showPrices() && o.discountValue) {
          <span class="badge bg-marigold-400 text-brand-900">@if (o.discountType === 'percentage') { {{ o.discountValue }}% off } @else { ₹{{ o.discountValue | number }} off }</span>
        }
        <h3 class="mt-2 text-2xl leading-tight">{{ o.title }}</h3>
        @if (o.description) { <p class="mt-1 line-clamp-2 max-w-md text-sm text-white/85">{{ o.description }}</p> }
        <p class="mt-2 text-xs text-white/75">Valid until {{ o.endDate }}</p>
      </div>
    </a>
  `,
})
export class OfferCardComponent {
  readonly offer = input.required<Offer>();
  protected readonly config = inject(SiteConfigService);
}
