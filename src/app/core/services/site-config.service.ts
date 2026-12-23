import { Injectable, computed, inject, signal } from '@angular/core';
import { MenuItem, SiteMenus, SiteSettings } from '../models/cms.models';
import { CatalogService } from './catalog.service';

const item = (id: number, location: 'header' | 'footer', label: string, url: string): MenuItem =>
  ({ id, location, module: 'home', label, url, sortOrder: id, isActive: true });

/** Shown only if the CMS menus cannot be loaded, so navigation is never empty. */
const FALLBACK_MENUS: SiteMenus = {
  header: ['Holidays', 'Destinations', 'Events', 'MICE', 'Charters', 'Gallery', 'About', 'Contact'].map((label, i) =>
    item(i + 1, 'header', label, `/${label.toLowerCase()}`),
  ),
  footer: [item(20, 'footer', 'Privacy Policy', '/privacy-policy'), item(21, 'footer', 'Terms & Conditions', '/terms')],
};

/** Navigation menus and site settings managed in the CMS, loaded once for the public layout. */
@Injectable({ providedIn: 'root' })
export class SiteConfigService {
  private readonly catalog = inject(CatalogService);
  private loaded = false;

  readonly menus = signal<SiteMenus>(FALLBACK_MENUS);
  readonly settings = signal<SiteSettings | null>(null);
  /** The master price switch (Admin, CMS, Site settings). Prices stay hidden until settings arrive, so they never flash. */
  readonly showPrices = computed(() => {
    const settings = this.settings();
    return settings !== null && settings.showPrices !== 'false';
  });

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.catalog.menus().subscribe({ next: (menus) => this.menus.set(menus), error: () => (this.loaded = false) });
    this.reloadSettings();
  }

  /** Re-read after an administrator changes settings. */
  reloadSettings(): void {
    this.catalog.settings().subscribe({ next: (settings) => this.settings.set(settings), error: () => undefined });
  }
}
