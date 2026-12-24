import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { FxService } from '../fx/fx.service';

/** A marigold toran: the garland hung over an Indian doorway. Sways gently; purely decorative. */
@Component({
  selector: 'app-toran',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none flex h-12 w-full justify-center overflow-hidden', 'aria-hidden': 'true' },
  template: `
    @for (i of strands; track i) {
      <svg width="56" height="48" viewBox="0 0 56 48" class="shrink-0 overflow-visible">
        <path d="M0 4q28 16 56 0" fill="none" stroke="#17493f" stroke-width="1.5" />
        <g [style.animation]="'sway ' + (3 + (i % 4) * 0.5) + 's ease-in-out infinite'" style="transform-origin: 28px 12px">
          <circle cx="28" cy="15" r="6.5" [attr.fill]="i % 2 ? '#f59700' : '#ffb02e'" />
          <circle cx="28" cy="15" r="3" [attr.fill]="i % 2 ? '#ffb02e' : '#f59700'" />
          <circle cx="28" cy="26" r="4.5" [attr.fill]="i % 3 ? '#ff7a1a' : '#c2185b'" />
          <path d="M28 31c5 4 5 10 0 16-5-6-5-12 0-16Z" fill="#2f6c5f" />
        </g>
        <circle cx="10" cy="10" r="3" fill="#ffd166" /><circle cx="46" cy="10" r="3" fill="#ffd166" />
      </svg>
    }
  `,
})
export class ToranComponent {
  protected readonly strands = Array.from({ length: 40 }, (_, i) => i);
}

/** Line-drawn rangoli mandala used as a slowly turning watermark. */
@Component({
  selector: 'app-mandala',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none block', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="-100 -100 200 200" class="size-full animate-[spin-slow_90s_linear_infinite]" fill="none" stroke="currentColor" stroke-width="0.6">
      <circle r="18" /><circle r="44" stroke-dasharray="1.5 3" /><circle r="78" /><circle r="96" stroke-dasharray="0.5 4" stroke-width="1.6" />
      @for (angle of angles; track angle) {
        <g [attr.transform]="'rotate(' + angle + ')'">
          <path d="M0-18C10-28 10-38 0-44c-10 6-10 16 0 26Z" />
          <path d="M0-44C18-56 16-70 0-78c-16 8-18 22 0 34Z" />
          <path d="M0-78c6-6 6-12 0-18-6 6-6 12 0 18Z" />
          <circle cy="-61" r="3.5" />
        </g>
      }
    </svg>
  `,
})
export class MandalaComponent {
  protected readonly angles = Array.from({ length: 16 }, (_, i) => i * 22.5);
}

/** A side-on airliner pointing right, centred on 0,3. */
const PLANE = 'M-22 0h30l-12-16h7l18 16h11c8 0 8 6 0 6H21L3 22h-7L8 6h-30l-6 8h-5l4-11-4-11h5Z';

/**
 * A dashed flight path with the footer's plane flying along it. The path is drawn at the element's real
 * width: stretching one drawing to fit would squash the plane.
 */
@Component({
  selector: 'app-flight-path',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none block h-20', 'aria-hidden': 'true' },
  template: `
    <svg class="size-full">
      <path [attr.d]="route()" fill="none" stroke="#c2185b" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round" />
      <g [style.offset-path]="'path(\\'' + route() + '\\')'" style="offset-rotate: auto; animation: fly 24s linear infinite">
        <path [attr.d]="plane" fill="#17493f" [attr.transform]="'scale(' + size() + ') translate(0 -3)'" />
      </g>
    </svg>
  `,
})
export class FlightPathComponent {
  protected readonly plane = PLANE;
  private readonly width = signal(1200);
  /** Smaller on a phone, so the flight stays clear of the heading under it. */
  protected readonly size = computed(() => (this.width() < 640 ? 0.6 : 1));
  protected readonly route = computed(() => {
    const x = (share: number) => Math.round(this.width() * share);
    const y = (height: number) => Math.round(height * this.size());
    return `M-40 ${y(56)}C${x(0.18)} ${y(14)} ${x(0.36)} ${y(66)} ${x(0.53)} ${y(40)}S${x(0.85)} ${y(18)} ${this.width() + 40} ${y(40)}`;
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.width.set(host.offsetWidth));
      observer.observe(host);
      destroyed.onDestroy(() => observer.disconnect());
    });
  }
}

/**
 * The footer scene: domes, temple spires, palms, a balloon, a plane, the sea and a lit diya, which
 * sets off a small shower of petals when tapped. The height grows with the width, so the sky is never
 * cropped on wide screens.
 */
@Component({
  selector: 'app-skyline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block h-[max(11rem,18.5vw)] w-full overflow-hidden sm:h-[max(14rem,18.5vw)]' },
  template: `
    <svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="absolute inset-0 size-full" aria-hidden="true">
      <g class="animate-[float_7s_ease-in-out_infinite] max-lg:translate-x-[300px]">
        <path d="M188 30c22 0 32 16 32 30 0 18-22 34-27 42h-10c-5-8-27-24-27-42 0-14 10-30 32-30Z" fill="#c2185b" />
        <path d="M188 30c-8 8-12 18-12 30 0 18 6 32 8 42h8c2-10 8-24 8-42 0-12-4-22-12-30Z" fill="#ffb02e" />
        <rect x="181" y="108" width="14" height="11" rx="3" fill="#d4b479" />
      </g>
      <g style="offset-path: path('M-60 90 C 260 0, 700 140, 1260 30'); animation: fly 26s linear infinite; offset-rotate: auto">
        <path [attr.d]="plane" fill="#ffe1a8" />
      </g>
      <g fill="#1f5a4b">
        <path d="M0 220v-48h40v-22h14v-14c0-16 14-24 26-36 12 12 26 20 26 36v14h14v22h40v48Z" />
        <path d="M300 220v-60h20l6-44 8-34 8 34 6 44h14v-30l10-22 10 22v30h14l6-44 8-34 8 34 6 44h20v60Z" />
        <path d="M640 220v-52h36v-20c0-34 30-40 44-66 14 26 44 32 44 66v20h36v52Zm80-138v-20h2v20Z" />
        <path d="M900 220v-40h24v-34h10v-10h4v10h10v34h60v-34h10v-10h4v10h10v34h24v40Z" />
        <path d="M1105 220c6-50 4-84-4-112l8-2c10 30 12 62 8 114Zm-2-112c-22-14-40-8-48 6 18-6 30-4 48-2Zm6-2c-2-26 14-38 30-38-14 10-22 22-24 38Zm2 2c20-14 40-8 46 8-18-8-30-8-46-4Z" />
      </g>
      <g fill="none" stroke="#2f6c5f" stroke-width="3" opacity=".8">
        <path d="M-40 196q30-12 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0" class="animate-[wave_3s_linear_infinite]" />
        <path d="M0 210q30-10 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0" />
      </g>
    </svg>
    <button type="button" class="absolute bottom-2 left-1/2 z-10 grid size-14 -translate-x-1/2 place-items-center rounded-full" aria-label="Shower petals" (click)="celebrate()">
      <svg viewBox="0 0 48 48" class="size-12" aria-hidden="true">
        <circle cx="24" cy="18" r="16" fill="#ffb02e" opacity=".22" class="animate-pulse" />
        <path d="M24 6c5 7 7 11 7 15a7 7 0 0 1-14 0c0-4 2-8 7-15Z" fill="#ffb02e" />
        <path d="M24 16c2 3 3 5 3 7a3 3 0 0 1-6 0c0-2 1-4 3-7Z" fill="#fff3c4" />
        <path d="M4 30h40c-2 10-10 14-20 14S6 40 4 30Z" fill="#c2185b" />
        <path d="M10 33q14 6 28 0" fill="none" stroke="#ffd166" stroke-width="2" />
      </svg>
    </button>
  `,
})
export class SkylineComponent {
  private readonly fx = inject(FxService);
  protected readonly plane = PLANE;

  protected celebrate(): void {
    this.fx.celebrate('petals');
  }
}

/** A video that plays quietly only while it is on screen, or an image when the source is a picture. */
export const isVideo = (url: string | null | undefined): boolean => !!url && /\.(mp4|webm)(\?.*)?$/i.test(url);
