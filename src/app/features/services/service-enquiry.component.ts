import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Offering, OfferingModule } from '../../core/models/offerings.models';
import { OfferingsService } from '../../core/services/offerings.service';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { SkeletonComponent } from '../../shared/components/feedback.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';
import { SERVICE_CONFIG } from './service-config';

/** A focused enquiry page for one service line (linked from calls to action and campaigns). */
@Component({
  selector: 'app-service-enquiry',
  imports: [PageHeroComponent, EnquiryFormComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="settings().label" [title]="settings().formTitle" [subtitle]="settings().formIntro" />
    <div class="container-page section-tight max-w-4xl">
      @if (ready()) {
        @for (key of [module()]; track key) { <app-enquiry-form [type]="settings().enquiryType" [offerings]="services()" /> }
      } @else {
        <app-skeleton class="h-96 w-full" />
      }
    </div>
  `,
})
export class ServiceEnquiryComponent {
  private readonly offerings = inject(OfferingsService);
  private readonly meta = inject(PageMetaService);

  readonly module = input.required<OfferingModule>();
  protected readonly settings = computed(() => SERVICE_CONFIG[this.module()]);
  protected readonly services = signal<Offering[]>([]);
  protected readonly ready = signal(false);

  constructor() {
    effect(() => {
      const module = this.module();
      untracked(() => {
        this.meta.set(SERVICE_CONFIG[module].formTitle, SERVICE_CONFIG[module].formIntro);
        this.ready.set(false);
        this.offerings.list(module).subscribe({
          next: (list) => {
            this.services.set(list);
            this.ready.set(true);
          },
          error: () => this.ready.set(true),
        });
      });
    });
  }
}
