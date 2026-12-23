import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE_NAME = 'Green Vacations';
const DEFAULT_DESCRIPTION = 'Holidays, weddings and events, MICE and private charters, planned from Hyderabad by Green Vacations.';

/** Keeps the title, description, social tags and canonical link in step during client-side navigation. */
@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /** `title` is suffixed with the site name unless it already contains it. */
  set(title: string | null | undefined, description?: string | null, image?: string | null): void {
    const full = !title ? `${SITE_NAME} | Holidays, events, MICE and charters` : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
    const text = description || DEFAULT_DESCRIPTION;
    const url = `${this.document.location.origin}${this.document.location.pathname}`;
    this.title.setTitle(full);
    this.meta.updateTag({ name: 'description', content: text });
    this.meta.updateTag({ property: 'og:title', content: full });
    this.meta.updateTag({ property: 'og:description', content: text });
    this.meta.updateTag({ property: 'og:url', content: url });
    if (image) this.meta.updateTag({ property: 'og:image', content: new URL(image, this.document.location.origin).href });
    else this.meta.removeTag("property='og:image'");
    this.document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }
}
