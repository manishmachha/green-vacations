import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { BrandComponent } from '../../shared/components/brand.component';
import { SkylineComponent, ToranComponent } from '../../shared/components/motifs.component';
import { CelebrationOverlayComponent } from '../../shared/fx/celebration-overlay.component';
import { IconComponent } from '../../shared/components/icon.component';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';
import { CmsLinkDirective } from '../../shared/directives/cms-link.directive';
import { FavoritesService } from '../../shared/services/favorites.service';
import { HeaderService } from '../../shared/services/header.service';

/** Public site frame: announcement, header, page and footer. Navigation and contact details come from the CMS. */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, ToranComponent, SkylineComponent, CelebrationOverlayComponent, BrandComponent, IconComponent, ClickOutsideDirective, CmsLinkDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-layout.component.html',
})
export class PublicLayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly config = inject(SiteConfigService);
  private readonly favorites = inject(FavoritesService);
  private readonly header = inject(HeaderService);
  private readonly router = inject(Router);
  private readonly drawer = viewChild.required<ElementRef<HTMLDialogElement>>('drawer');

  protected readonly year = new Date().getFullYear();
  protected readonly scrolled = signal(false);
  protected readonly userMenuOpen = signal(false);
  protected readonly overlay = this.header.overlay;
  /** Transparent header with light text, over a photographic hero at the top of the page. */
  protected readonly light = computed(() => this.overlay() && !this.scrolled());

  protected readonly nav = computed(() => this.config.menus().header.filter((item) => item.module === 'home'));
  protected readonly footerLinks = computed(() => this.config.menus().footer);
  protected readonly siteName = computed(() => this.config.settings()?.siteName || 'Green Vacations');
  protected readonly announcement = computed(() => {
    const s = this.config.settings();
    return s?.announcementEnabled === 'true' && s.announcementText ? { text: s.announcementText, url: s.announcementUrl } : null;
  });
  protected readonly whatsapp = computed(() => {
    const number = this.config.settings()?.whatsapp?.replace(/\D/g, '');
    return number ? `https://wa.me/${number}` : null;
  });
  protected readonly socials = computed(() => {
    const s = this.config.settings();
    if (!s) return [];
    return [
      { label: 'Instagram', url: s.instagramUrl },
      { label: 'Facebook', url: s.facebookUrl },
      { label: 'X', url: s.twitterUrl },
      { label: 'YouTube', url: s.youtubeUrl },
      { label: 'LinkedIn', url: s.linkedinUrl },
    ].filter((social) => !!social.url);
  });

  protected readonly services = [
    { label: 'Holidays', url: '/holidays' },
    { label: 'Events and weddings', url: '/events' },
    { label: 'MICE', url: '/mice' },
    { label: 'Charters', url: '/charters' },
    { label: 'Plan my trip', url: '/plan-my-trip' },
  ];

  constructor() {
    this.config.load();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.url.set(this.router.url);
      this.closeDrawer();
      this.userMenuOpen.set(false);
    });
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  private readonly url = signal(this.router.url);

  /** Whether a navigation entry covers the current page. */
  protected active(link: string): boolean {
    const current = this.url().split(/[?#]/)[0];
    return link !== '/' && (current === link || current.startsWith(`${link}/`));
  }

  protected openDrawer(): void {
    this.drawer().nativeElement.showModal();
  }

  protected closeDrawer(): void {
    const dialog = this.drawer().nativeElement;
    if (dialog.open) dialog.close();
  }

  protected skip(event: Event): void {
    event.preventDefault();
    document.getElementById('content')?.focus();
  }

  protected signOut(): void {
    this.favorites.clear();
    this.userMenuOpen.set(false);
    this.closeDrawer();
    this.auth.signOut('/');
  }
}
