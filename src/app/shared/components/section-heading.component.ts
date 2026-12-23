import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../directives/motion.directives';

/** Eyebrow, title and introduction above a block of content, with an optional "see all" link. */
@Component({
  selector: 'app-section-heading',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [RevealDirective],
  host: { class: 'mb-8 block lg:mb-10' },
  template: `
    <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
      <div class="max-w-2xl">
        @if (eyebrow()) { <p class="eyebrow mb-3" [class.!text-brass-200]="inverse()">{{ eyebrow() }}</p> }
        <h2 class="title-section" [class.!text-white]="inverse()">{{ title() }}</h2>
        <span class="rule-festive mt-3 block w-24" aria-hidden="true"></span>
        @if (intro()) { <p class="lead mt-3" [class.!text-white/80]="inverse()">{{ intro() }}</p> }
      </div>
      @if (linkLabel() && linkUrl()) {
        <a [routerLink]="linkUrl()" class="link-arrow shrink-0 pb-2" [class.!text-white]="inverse()">{{ linkLabel() }} <span aria-hidden="true">→</span></a>
      }
    </div>
  `,
})
export class SectionHeadingComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input<string | null | undefined>('');
  readonly intro = input<string | null | undefined>('');
  readonly linkLabel = input<string | null | undefined>('');
  readonly linkUrl = input<string | null | undefined>('');
  readonly inverse = input(false);
}
