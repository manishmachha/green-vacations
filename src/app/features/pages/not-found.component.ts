import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageMetaService } from '../../shared/services/page-meta.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-page py-24 text-center lg:py-32">
      <p class="font-display text-6xl text-brass-500">404</p>
      <h1 class="mt-4 text-3xl text-brand-900 sm:text-4xl">We can’t find that page</h1>
      <p class="lead mx-auto mt-3 max-w-md">It may have moved, or the address may be mistyped.</p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <a routerLink="/" class="btn-primary">Go to the home page</a>
        <a routerLink="/holidays" class="btn-secondary">Browse holidays</a>
      </div>
    </section>
  `,
})
export class NotFoundComponent {
  constructor() {
    inject(PageMetaService).set('Page not found');
  }
}
