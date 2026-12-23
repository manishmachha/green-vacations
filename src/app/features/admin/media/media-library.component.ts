import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { MediaFile } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/navigation.components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { createPagedList } from '../../../shared/utils/paged-list';
import { SearchInputComponent } from '../components/search-input.component';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-media-library',
  imports: [IconComponent, PageHeaderComponent, PaginationComponent, SearchInputComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Media library" subtitle="Images for packages, destinations, banners and offers.">
      <label class="btn-primary cursor-pointer" [class.pointer-events-none]="uploading()" [class.opacity-60]="uploading()">
        @if (uploading()) { <app-spinner /> } @else { <app-icon name="upload" class="size-4" /> } Upload images
        <input type="file" multiple class="sr-only" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" (change)="onFiles($event)" />
      </label>
    </app-page-header>
    <div class="mb-4"><app-search-input placeholder="Search by file name" (searchChange)="list.setFilters({ search: $event || undefined })" /></div>

    @if (list.loading()) {
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">@for (_ of placeholders; track $index) { <app-skeleton class="aspect-square w-full " /> }</div>
    } @else if (list.error(); as err) {
      <app-error-state [message]="err.message" (retry)="list.reload()" />
    } @else if (list.items().length === 0) {
      <app-empty-state icon="photo" title="No media yet" message="Upload JPG, PNG, WebP, GIF or AVIF images up to 5 MB each." />
    } @else {
      <ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        @for (file of list.items(); track file.id) {
          <li class="card group overflow-hidden">
            <div class="relative aspect-square bg-slate-100">
              <img [src]="file.url" [alt]="file.altText || file.originalName" loading="lazy" class="size-full object-cover" />
              <div class="absolute inset-0 flex items-end justify-between gap-1 bg-gradient-to-t from-slate-900/70 via-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button type="button" class="rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium shadow-sm hover:bg-white" (click)="copy(file)"><app-icon name="copy" class="mr-1 inline size-3.5" />Copy URL</button>
                <button type="button" class="rounded-lg bg-white/95 p-1.5 text-red-600 shadow-sm hover:bg-white" aria-label="Delete file" (click)="remove(file)"><app-icon name="trash" class="size-4" /></button>
              </div>
            </div>
            <div class="p-2.5"><p class="truncate text-xs font-medium" [title]="file.originalName">{{ file.originalName }}</p><p class="text-xs text-muted">{{ size(file.sizeBytes) }}</p></div>
          </li>
        }
      </ul>
      <app-pagination [pagination]="list.pagination()" (pageChange)="list.goToPage($event)" />
    }
  `,
})
export class MediaLibraryComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly placeholders = Array.from({ length: 12 });
  protected readonly uploading = signal(false);
  protected readonly list = createPagedList({
    fetch: (query) => this.admin.media({ ...query }),
    initialFilters: {} as { search?: string },
    pageSize: 24,
  });

  protected size(bytes: number): string {
    return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const chosen = Array.from(input.files ?? []);
    input.value = '';
    const valid = chosen.filter((file) => {
      const problem = !ALLOWED.includes(file.type) ? 'is not a supported image type' : file.size > MAX_BYTES ? 'is larger than 5 MB' : null;
      if (problem) this.toast.error(`${file.name} ${problem}.`);
      return !problem;
    });
    if (valid.length === 0) return;
    this.uploading.set(true);
    this.admin.uploadMedia(valid).pipe(finalize(() => this.uploading.set(false))).subscribe({
      next: (uploaded) => {
        this.toast.success(`Uploaded ${uploaded.length} file(s).`);
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  protected async copy(file: MediaFile): Promise<void> {
    try {
      await navigator.clipboard.writeText(file.url);
      this.toast.success('Image URL copied.');
    } catch {
      this.toast.info(`Image URL: ${file.url}`);
    }
  }

  protected async remove(file: MediaFile): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete file?',
      message: `“${file.originalName}” will be permanently deleted. Any product, banner or offer still using this image will show a broken image.`,
      confirmLabel: 'Delete file',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteMedia(file.id).subscribe({
      next: () => {
        this.toast.success('File deleted.');
        this.list.reload();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
