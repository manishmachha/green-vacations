import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CmsPage } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { FestiveCtaComponent, JourneyStepsComponent, StoryComponent } from '../../shared/components/flourish.components';
import { MandalaComponent } from '../../shared/components/motifs.component';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

@Component({
  selector: 'app-contact',
  imports: [StoryComponent, PageHeroComponent, EnquiryFormComponent, JourneyStepsComponent, FestiveCtaComponent, MandalaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [eyebrow]="page()?.eyebrow || 'Talk to us'" [title]="page()?.title || 'Contact us'" [subtitle]="page()?.subtitle || ''" [image]="page()?.heroImageUrl" [focal]="page()?.heroFocal ?? null" />
    <div class="pattern-jaali relative overflow-hidden">
      <app-mandala class="absolute -top-32 -right-28 size-96 text-rani-600/20" />
      <div class="container-page section-tight relative grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
        <div>
          <p class="eyebrow mb-4">Namaste</p>
          @if (config.settings(); as s) {
            <dl class="space-y-3">
              @if (s.contactPhone) { <div class="card card-hover p-5"><dt class="field-label">Phone</dt><dd><a [href]="'tel:' + s.contactPhone.replaceAll(' ', '')" class="font-display text-2xl text-brand-900">{{ s.contactPhone }}</a></dd></div> }
              @if (whatsapp(); as link) { <div class="card card-hover p-5"><dt class="field-label">WhatsApp</dt><dd><a [href]="link" target="_blank" rel="noopener" class="link-arrow">Start a chat</a></dd></div> }
              @if (s.contactEmail) { <div class="card card-hover p-5"><dt class="field-label">Email</dt><dd><a [href]="'mailto:' + s.contactEmail" class="font-semibold break-all">{{ s.contactEmail }}</a></dd></div> }
              @if (s.address) {
                <div class="card card-hover p-5"><dt class="field-label">Office</dt><dd class="max-w-sm whitespace-pre-line">{{ s.address }}</dd>
                  <dd class="mt-3"><a [href]="map()" target="_blank" rel="noopener" class="link-arrow">Open in Maps</a></dd></div>
              }
              @if (s.businessHours) { <div class="card card-hover p-5"><dt class="field-label">Hours</dt><dd>{{ s.businessHours }}</dd></div> }
            </dl>
          }
        </div>
        <div><app-enquiry-form type="contact" /></div>
      </div>
    </div>
    <app-story [html]="page()?.content" />
    <app-journey-steps />
    <app-festive-cta />
  `,
})
export class ContactComponent {
  protected readonly config = inject(SiteConfigService);
  private readonly meta = inject(PageMetaService);
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly whatsapp = computed(() => {
    const number = this.config.settings()?.whatsapp?.replace(/\D/g, '');
    return number ? `https://wa.me/${number}` : null;
  });
  protected readonly map = computed(() => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(this.config.settings()?.address ?? '')}`);

  constructor() {
    inject(CatalogService).page('contact-us').subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription, page.heroImageUrl);
      },
      error: () => this.meta.set('Contact us'),
    });
  }
}
