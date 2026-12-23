import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The Green Vacations wordmark: a leaf-wing over a horizon line, with the name set in the display face. */
@Component({
  selector: 'app-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-2.5' },
  template: `
    <svg viewBox="0 0 48 40" class="h-8 w-auto shrink-0" aria-hidden="true">
      <path d="M2 29c8-1.6 13.2-7 16.6-14.6C20.6 9.8 24 6.4 28.6 5.4c5-1 10.6.7 15.4 3.8-6-.2-10.2 2.4-13.2 7.2C24.6 26.2 15 31.2 2 29Z" fill="#c29e62" />
      <path d="M2 36h44" stroke="currentColor" stroke-width="1.6" />
    </svg>
    <span class="font-display text-[1.3rem] leading-none whitespace-nowrap">{{ name() }}</span>
  `,
})
export class BrandComponent {
  readonly name = input('Green Vacations');
}
