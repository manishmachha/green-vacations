import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CmsPage } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { EnquireBandComponent, JourneyStepsComponent, StatsBandComponent, StoryComponent } from '../../shared/components/flourish.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

/** Customised holiday requirements. */
@Component({
  selector: 'app-plan-trip',
  imports: [StoryComponent, PageHeroComponent, EnquiryFormComponent, EnquireBandComponent, JourneyStepsComponent, StatsBandComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="page()?.eyebrow || 'Tailor-made'" [title]="page()?.title || 'Plan my trip'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />
    <app-enquire-band eyebrow="Tailor-made" heading="Your trip, your way" intro="Share your dates and who is travelling. We reply with an itinerary and quotation you can change.">
      <app-enquiry-form type="custom" />
    </app-enquire-band>
    <app-story [html]="page()?.content" />
    <app-journey-steps />
    <app-stats-band class="mt-10" />
  `,
})
export class PlanTripComponent {
  private readonly meta = inject(PageMetaService);
  protected readonly page = signal<CmsPage | null>(null);

  constructor() {
    inject(CatalogService).page('plan-my-trip').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('Plan my trip'),
    });
  }
}
