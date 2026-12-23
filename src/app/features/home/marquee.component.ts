import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DestinationIndex } from '../../core/models/catalog.models';

/** Two ribbons of destinations drifting in opposite directions. Pauses on hover, focus or the button. */
@Component({
  selector: 'app-destination-marquee',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'marquee-host block overflow-hidden py-8', '[class.is-paused]': 'paused()' },
  template: `
    <div class="container-page mb-4 flex items-center justify-between gap-4">
      <p class="eyebrow">{{ title() }}</p>
      <button type="button" class="chip" [attr.aria-pressed]="paused()" (click)="paused.set(!paused())">{{ paused() ? 'Play' : 'Pause' }}</button>
    </div>
    @for (row of rows(); track $index; let odd = $odd) {
      <div class="marquee-row flex w-max gap-3 py-1.5" [class.marquee-reverse]="odd">
        @for (copy of [0, 1]; track copy) {
          @for (d of row; track d.id) {
            <a [routerLink]="['/destinations', d.slug]" class="group flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pr-5 pl-1.5 shadow-soft transition-colors hover:border-rani-600"
               [attr.aria-hidden]="copy ? true : null" [attr.tabindex]="copy ? -1 : null">
              <img [src]="d.imageUrl" alt="" loading="lazy" class="size-12 rounded-full object-cover transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
              <span class="leading-tight">
                <span class="block text-sm font-bold whitespace-nowrap text-brand-900">{{ d.name }}</span>
                <span class="text-xs text-muted">{{ d.country }}</span>
              </span>
            </a>
          }
        }
      </div>
    }
  `,
})
export class DestinationMarqueeComponent {
  readonly destinations = input.required<DestinationIndex[]>();
  readonly title = input('Where India is heading');
  protected readonly paused = signal(false);
  protected readonly rows = computed(() => {
    const list = this.destinations();
    const half = Math.ceil(list.length / 2);
    return [list.slice(0, half), list.slice(half)].filter((row) => row.length);
  });
}
