import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, untracked } from '@angular/core';
import { PetalsComponent } from '../fx/petals.component';
import { AutoplayDirective } from '../directives/autoplay.directive';
import { HeaderService } from '../services/header.service';
import { SrcsetPipe } from '../utils/images';
import { MandalaComponent, isVideo } from './motifs.component';

/**
 * Opening of an inner page. With an `image` it is a full-bleed photograph that the header floats over;
 * without one it is a quiet typographic header. Projected content (buttons, filters) follows the text.
 */
@Component({
  selector: 'app-page-hero',
  imports: [SrcsetPipe, AutoplayDirective, PetalsComponent, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (image()) {
      <section class="relative isolate flex items-end overflow-hidden rounded-b-[2rem] bg-brand-900 text-white lg:rounded-b-[3rem]"
               [class]="size() === 'full' ? 'min-h-[92svh]' : size() === 'tall' ? 'min-h-[34rem] lg:min-h-[40rem]' : 'min-h-[24rem] lg:min-h-[28rem]'">
        @if (video()) {
          <video appAutoplay [src]="image()" class="absolute inset-0 -z-20 size-full object-cover"></video>
        } @else {
          <img [src]="image()" [attr.srcset]="image() | srcset" sizes="100vw" alt="" fetchpriority="high"
               class="absolute inset-0 -z-20 size-full animate-[ken-burns_22s_ease-in-out_infinite_alternate] object-cover" [style.object-position]="focal() || 'center'" />
        }
        <div class="scrim absolute inset-0 -z-10"></div>
        <app-petals [density]="14" />
        <app-mandala class="absolute -top-24 -right-24 size-96 text-marigold-200/35" />
        <div class="container-page animate-slide-up relative pt-32 pb-10 lg:pb-16">
          @if (eyebrow()) { <p class="eyebrow !text-marigold-200">{{ eyebrow() }}</p> }
          <h1 class="mt-4 max-w-3xl text-[2.25rem] leading-[1.12] sm:text-5xl lg:text-[3.5rem]">{{ title() }}</h1>
          <span class="rule-festive mt-4 block w-28" aria-hidden="true"></span>
          @if (subtitle()) { <p class="mt-4 max-w-2xl text-base text-white/90 sm:text-lg">{{ subtitle() }}</p> }
          <div class="mt-7 flex flex-wrap gap-3 empty:hidden"><ng-content /></div>
        </div>
      </section>
    } @else {
      <header class="pattern-jaali relative overflow-hidden border-b border-line">
        <app-mandala class="absolute -top-32 -right-20 size-80 text-rani-600/20" />
        <div class="container-page animate-slide-up relative py-10 lg:py-14">
          @if (eyebrow()) { <p class="eyebrow">{{ eyebrow() }}</p> }
          <h1 class="mt-4 max-w-3xl text-[2rem] leading-[1.15] text-brand-900 sm:text-[2.75rem]">{{ title() }}</h1>
          <span class="rule-festive mt-4 block w-28" aria-hidden="true"></span>
          @if (subtitle()) { <p class="lead mt-3 max-w-2xl">{{ subtitle() }}</p> }
          <div class="mt-6 flex flex-wrap gap-3 empty:hidden"><ng-content /></div>
        </div>
      </header>
    }
  `,
})
export class PageHeroComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');
  readonly image = input<string | null | undefined>('');
  readonly focal = input<string | null>(null);
  protected readonly video = computed(() => isVideo(this.image()));
  readonly size = input<'full' | 'tall' | 'short'>('short');

  private readonly header = inject(HeaderService);
  private release: (() => void) | null = null;

  constructor() {
    effect(() => {
      const hasImage = !!this.image();
      untracked(() => {
        if (hasImage && !this.release) this.release = this.header.register();
        if (!hasImage && this.release) {
          this.release();
          this.release = null;
        }
      });
    });
    inject(DestroyRef).onDestroy(() => this.release?.());
  }
}
