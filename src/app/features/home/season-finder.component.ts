import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DestinationIndex } from '../../core/models/catalog.models';
import { MONTH_NAMES, monthsIn } from '../../shared/utils/destinations';
import { SrcsetPipe } from '../../shared/utils/images';

/** Pick a month and see where the weather is at its best, in India or abroad. */
@Component({
  selector: 'app-season-finder',
  imports: [RouterLink, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="mb-4 flex gap-2 overflow-x-auto py-1" role="group" aria-label="Month of travel">
      @for (name of months; track name; let i = $index) {
        <button type="button" class="chip shrink-0" [class.chip-active]="month() === i" [attr.aria-pressed]="month() === i" (click)="month.set(i)">{{ name }}</button>
      }
    </div>
    <div class="mb-6 flex flex-wrap gap-2" role="group" aria-label="Where">
      @for (option of scopes; track option.value) {
        <button type="button" class="chip shrink-0" [class.chip-active]="scope() === option.value" [attr.aria-pressed]="scope() === option.value" (click)="scope.set(option.value)">{{ option.label }}</button>
      }
    </div>
    <p class="mb-4 text-sm font-semibold text-muted" aria-live="polite">{{ matches().length }} places at their best in {{ months[month()] }}</p>
    @for (key of [month() + scope()]; track key) {
      <div class="animate-slide-up grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        @for (d of shown(); track d.id) {
          <a [routerLink]="['/destinations', d.slug]" class="group media shine block aspect-[3/4] text-white">
            @if (d.imageUrl) { <img [src]="d.imageUrl" [attr.srcset]="d.imageUrl | srcset" sizes="(min-width: 1024px) 200px, 50vw" [alt]="d.name" loading="lazy" /> }
            <span class="scrim-card absolute inset-0"></span>
            <span class="absolute inset-x-0 bottom-0 p-3">
              <span class="block font-display text-lg leading-tight">{{ d.name }}</span>
              <span class="text-xs text-white/80">{{ d.country }}</span>
            </span>
          </a>
        }
      </div>
    }
    @if (matches().length > 12) {
      <button type="button" class="btn-secondary mt-6" (click)="shuffle()">Show me other places</button>
    }
  `,
})
export class SeasonFinderComponent {
  readonly destinations = input.required<DestinationIndex[]>();
  /** Puts the focus places at the front of each month. */
  readonly focusFirst = input(false);

  /** Places already pictured elsewhere on the page. */
  readonly exclude = input<number[]>([]);

  protected readonly months = MONTH_NAMES;
  protected readonly scopes = [
    { value: 'all', label: 'Anywhere' },
    { value: 'india', label: 'Within India' },
    { value: 'abroad', label: 'Abroad' },
  ] as const;
  protected readonly month = signal(new Date().getMonth());
  protected readonly scope = signal<'all' | 'india' | 'abroad'>('all');
  private readonly page = signal(0);

  protected readonly matches = computed(() => {
    const month = this.month();
    const scope = this.scope();
    return this.destinations()
      .filter((d) => monthsIn(d.bestTime).includes(month) && (scope === 'all' || (d.country === 'India') === (scope === 'india')))
      .sort((a, b) => (this.focusFirst() ? (a.focusRank ?? 10000) - (b.focusRank ?? 10000) : 0) || ((a.id * 7) % 31) - ((b.id * 7) % 31));
  });
  protected readonly shown = computed(() => {
    const hidden = new Set(this.exclude());
    const list = this.matches().filter((d) => !hidden.has(d.id));
    if (list.length <= 12) return list;
    const start = (this.page() * 12) % list.length;
    return [...list, ...list].slice(start, start + 12);
  });

  protected shuffle(): void {
    this.page.update((page) => page + 1);
  }
}
