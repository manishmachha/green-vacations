import { Directive, HostListener, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/**
 * An anchor whose destination comes from the CMS: site paths (with optional query or #fragment)
 * navigate in the app, full URLs behave as ordinary links.
 */
@Directive({ selector: 'a[appCmsLink]', host: { '[attr.href]': 'href()' } })
export class CmsLinkDirective {
  private readonly router = inject(Router);
  readonly url = input<string | null | undefined>(null, { alias: 'appCmsLink' });
  protected readonly href = computed(() => this.url() || '/');

  @HostListener('click', ['$event'])
  protected onClick(event: MouseEvent): void {
    const url = this.href();
    if (!url.startsWith('/') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(url);
  }
}
