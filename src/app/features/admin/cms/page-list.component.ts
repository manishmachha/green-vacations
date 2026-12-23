import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../../core/models/api.models';
import { CmsPage } from '../../../core/models/cms.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

@Component({
  selector: 'app-page-list',
  imports: [DatePipe, RouterLink, IconComponent, StatusBadgeComponent, PaginationComponent, SearchInputComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <app-search-input placeholder="Search pages" (searchChange)="list.setFilters({ search: $event || undefined })" />
      <select class="input sm:w-40" aria-label="Filter by status" (change)="list.setFilters({ status: $any($event.target).value || undefined })"><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
      <a routerLink="/admin/cms/pages/new" class="btn-primary sm:ml-auto"><app-icon name="plus" class="size-4" /> New page</a>
    </div>
    <p class="mb-4 text-sm text-muted">The “home” entry stores the home page’s SEO title and description.</p>

    @if (list.loading()) { <app-table-skeleton /> }
    @else if (list.error(); as err) { <app-error-state [message]="err.message" (retry)="list.reload()" /> }
    @else if (list.items().length === 0) { <app-empty-state icon="document" title="No pages found" message="Create a page such as About us or Terms."><a routerLink="/admin/cms/pages/new" class="btn-primary">New page</a></app-empty-state> }
    @else {
      <div class="table-wrap">
        <table class="table-base">
          <thead><tr><th>Page</th><th>Address</th><th>Status</th><th>Updated</th><th class="text-right">Actions</th></tr></thead>
          <tbody>
            @for (p of list.items(); track p.id) {
              <tr>
                <td class="font-medium"><a [routerLink]="['/admin/cms/pages', p.id]" class="hover:text-brand-700">{{ p.title }}</a></td>
                <td class="text-slate-600">{{ p.slug === 'home' ? '/' : '/pages/' + p.slug }}</td>
                <td><app-status-badge [status]="p.status" /></td>
                <td class="whitespace-nowrap text-slate-600">{{ p.updatedAt | date: 'mediumDate' }}</td>
                <td><div class="flex justify-end gap-1">
                  <a [routerLink]="['/admin/cms/pages', p.id]" class="btn-icon" aria-label="Edit"><app-icon name="pencil" class="size-4" /></a>
                  @if (p.slug !== 'home') { <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="remove(p)"><app-icon name="trash" class="size-4" /></button> }
                </div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class PageListComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = createPagedList({
    fetch: (query) => this.admin.pages({ ...query }),
    initialFilters: {} as { search?: string; status?: string },
    pageSize: 20,
  });

  protected async remove(page: CmsPage): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete page?', message: `“${page.title}” will be permanently removed and its address will stop working.`, confirmLabel: 'Delete page', danger: true });
    if (!ok) return;
    this.admin.deletePage(page.id).subscribe({
      next: () => {
        this.toast.success('Page deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
