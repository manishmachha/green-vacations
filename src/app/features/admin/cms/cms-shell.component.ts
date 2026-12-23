import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { TabLink, TabNavComponent } from '../../../shared/components/navigation.components';

/** Tabbed frame for every content-management screen. */
@Component({
  selector: 'app-cms-shell',
  imports: [RouterOutlet, PageHeaderComponent, TabNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Content management" subtitle="Change what appears on the website without touching code." />
    <app-tab-nav [tabs]="tabs" />
    <div class="pt-6"><router-outlet /></div>
  `,
})
export class CmsShellComponent {
  protected readonly tabs: TabLink[] = [
    { label: 'Home sections', link: '/admin/cms/sections', icon: 'grid' },
    { label: 'Banners', link: '/admin/cms/banners', icon: 'photo' },
    { label: 'Pages', link: '/admin/cms/pages', icon: 'document' },
    { label: 'Collections', link: '/admin/cms/collections', icon: 'layers' },
    { label: 'Menus', link: '/admin/cms/menus', icon: 'menu' },
    { label: 'Site settings', link: '/admin/cms/settings', icon: 'sliders' },
  ];
}
