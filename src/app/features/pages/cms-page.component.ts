import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/api.models';
import { CmsPage } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/components/feedback.components';
import { PageHeroComponent } from '../../shared/components/page-hero.component';
import { PageMetaService } from '../../shared/services/page-meta.service';

/** A text page maintained in the CMS (privacy policy, terms and any other page). */
@Component({
  selector: 'app-cms-page',
  imports: [DatePipe, RouterLink, PageHeroComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <div class="container-page py-24">
        <app-error-state [title]="err.status === 404 ? 'Page not found' : 'We couldn’t load this page'" [message]="err.message" (retry)="load()" />
        <p class="mt-4 text-center"><a routerLink="/" class="link-arrow">Back to home</a></p>
      </div>
    } @else if (page(); as p) {
      <app-page-hero [eyebrow]="p.eyebrow ?? ''" [title]="p.title" [subtitle]="p.subtitle ?? ''" [image]="p.heroImageUrl" [focal]="p.heroFocal" />
      <div class="container-page section-tight">
        <div class="max-w-3xl">
          <p class="mb-8 text-sm text-muted">Last updated {{ p.updatedAt | date: 'longDate' }}</p>
          <div class="prose-content" [innerHTML]="p.content"></div>
        </div>
      </div>
    } @else {
      <div class="container-page section max-w-3xl space-y-4"><app-skeleton class="h-10 w-2/3" /><app-skeleton class="h-64 w-full" /></div>
    }
  `,
})
export class CmsPageComponent {
  private readonly catalog = inject(CatalogService);
  private readonly meta = inject(PageMetaService);

  /** From the URL (/pages/:slug) or fixed by the route (privacy policy, terms). */
  readonly slug = input.required<string>();
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  protected load(slug = this.slug()): void {
    this.page.set(null);
    this.error.set(null);
    this.catalog.page(slug).subscribe({
      next: (page) => {
        this.page.set(page);
        this.meta.set(page.seoTitle || page.title, page.seoDescription);
      },
      error: (error: ApiError) => this.error.set(error),
    });
  }
}
