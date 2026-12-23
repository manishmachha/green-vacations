import { ChangeDetectionStrategy, Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { isVideo } from '../../../shared/components/motifs.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { SpinnerComponent } from '../../../shared/components/feedback.components';
import { ToastService } from '../../../shared/services/toast.service';

const MAX_UPLOAD_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

/** Checks size and type in the browser before uploading (the server re-validates). */
function rejectionReason(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return `${file.name}: only JPG, PNG, WebP, GIF or AVIF images are allowed.`;
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `${file.name}: files must be ${MAX_UPLOAD_MB} MB or smaller.`;
  return null;
}

/** Single image field: upload a file to the media library or paste an image URL. Works with formControlName. */
@Component({
  selector: 'app-image-upload',
  imports: [IconComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageUploadComponent), multi: true }],
  template: `
    <div class="flex flex-col gap-3 sm:flex-row">
      <div class="relative grid aspect-[4/3] w-full shrink-0 place-items-center overflow-hidden border border-dashed border-slate-300 bg-slate-50 sm:w-44">
        @if (value()) {
          @if (isVideo(value())) { <video [src]="value()" class="size-full object-cover" muted preload="metadata"></video> }
          @else { <img [src]="value()" alt="Preview" class="size-full object-cover" /> }
        } @else {
          <app-icon name="photo" class="size-8 text-slate-300" />
        }
        @if (uploading()) {
          <div class="absolute inset-0 grid place-items-center bg-white/70"><app-spinner class="text-brand-600" /></div>
        }
      </div>
      <div class="flex flex-1 flex-col justify-center gap-2">
        <div class="flex flex-wrap gap-2">
          <label class="btn-secondary btn-sm cursor-pointer" [class.pointer-events-none]="uploading() || disabled()">
            <app-icon name="upload" class="size-4" /> Upload image
            <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" (change)="onFile($event)" />
          </label>
          @if (value()) {
            <button type="button" class="btn-ghost btn-sm text-red-600" [disabled]="disabled()" (click)="update(null)">
              <app-icon name="trash" class="size-4" /> Remove
            </button>
          }
        </div>
        <input class="input" type="url" placeholder="…or paste an image URL" [value]="value() ?? ''" [disabled]="disabled()"
               (change)="update($any($event.target).value.trim() || null)" (blur)="touched()" />
      </div>
    </div>
  `,
})
export class ImageUploadComponent implements ControlValueAccessor {
  private readonly admin = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  protected readonly value = signal<string | null>(null);
  protected readonly isVideo = isVideo;
  protected readonly uploading = signal(false);
  protected readonly disabled = signal(false);
  private onChange: (value: string | null) => void = () => undefined;
  protected touched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.value.set(value || null);
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected update(value: string | null): void {
    this.value.set(value);
    this.onChange(value);
    this.touched();
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const problem = rejectionReason(file);
    if (problem) {
      this.toast.error(problem);
      return;
    }
    this.uploading.set(true);
    this.admin.uploadMedia([file]).pipe(finalize(() => this.uploading.set(false))).subscribe({
      next: ([uploaded]) => this.update(uploaded.url),
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}

export interface GalleryImage {
  url: string;
  altText: string | null;
}

/** Ordered list of images (product gallery). The first image is shown first on the site. */
@Component({
  selector: 'app-gallery-editor',
  imports: [IconComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => GalleryEditorComponent), multi: true }],
  template: `
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      @for (image of images(); track image.url + $index; let i = $index) {
        <div class="rounded-xl group relative aspect-[4/3] overflow-hidden border border-line bg-slate-50">
          <img [src]="image.url" [alt]="image.altText ?? ''" class="size-full object-cover" />
          <div class="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-slate-900/70 to-transparent p-1.5 text-white">
            <span class="flex gap-0.5">
              <button type="button" class="rounded p-1 hover:bg-white/20 disabled:opacity-30" [disabled]="i === 0" (click)="move(i, -1)" aria-label="Move earlier"><app-icon name="chevron-left" class="size-4" /></button>
              <button type="button" class="rounded p-1 hover:bg-white/20 disabled:opacity-30" [disabled]="i === images().length - 1" (click)="move(i, 1)" aria-label="Move later"><app-icon name="chevron-right" class="size-4" /></button>
            </span>
            <button type="button" class="rounded p-1 hover:bg-red-500" (click)="remove(i)" aria-label="Remove image"><app-icon name="trash" class="size-4" /></button>
          </div>
          @if (i === 0) { <span class="badge absolute top-1.5 left-1.5 bg-white/95 text-slate-700">Cover</span> }
        </div>
      }
      <label class="grid aspect-[4/3] cursor-pointer place-items-center border-2 border-dashed border-slate-300 text-slate-500 transition hover:border-brand-600 hover:text-brand-700"
             [class.pointer-events-none]="uploading()">
        <span class="flex flex-col items-center gap-1 text-xs font-medium">
          @if (uploading()) { <app-spinner /> } @else { <app-icon name="plus" class="size-6" /> }
          Add images
        </span>
        <input type="file" multiple class="sr-only" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" (change)="onFiles($event)" />
      </label>
    </div>
    <div class="mt-3 flex gap-2">
      <input class="input" type="url" placeholder="Or paste an image URL and press Add" #urlInput (keydown.enter)="$event.preventDefault(); addUrl(urlInput)" />
      <button type="button" class="btn-secondary shrink-0" (click)="addUrl(urlInput)">Add</button>
    </div>
  `,
})
export class GalleryEditorComponent implements ControlValueAccessor {
  private readonly admin = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  readonly maxImages = input(24);
  protected readonly images = signal<GalleryImage[]>([]);
  protected readonly uploading = signal(false);
  private onChange: (value: GalleryImage[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: GalleryImage[] | null): void {
    this.images.set(value ?? []);
  }
  registerOnChange(fn: (value: GalleryImage[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  private commit(next: GalleryImage[]): void {
    this.images.set(next);
    this.onChange(next);
    this.onTouched();
  }

  protected remove(index: number): void {
    this.commit(this.images().filter((_, i) => i !== index));
  }

  protected move(index: number, direction: -1 | 1): void {
    const next = [...this.images()];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    this.commit(next);
  }

  protected addUrl(input: HTMLInputElement): void {
    const url = input.value.trim();
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
      this.toast.error('Enter a valid image URL starting with http(s)://');
      return;
    }
    this.commit([...this.images(), { url, altText: null }]);
    input.value = '';
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const chosen = Array.from(input.files ?? []);
    input.value = '';
    const room = this.maxImages() - this.images().length;
    const valid = chosen.slice(0, Math.max(0, room)).filter((file) => {
      const problem = rejectionReason(file);
      if (problem) this.toast.error(problem);
      return !problem;
    });
    if (valid.length === 0) return;
    this.uploading.set(true);
    this.admin.uploadMedia(valid).pipe(finalize(() => this.uploading.set(false))).subscribe({
      next: (uploaded) => this.commit([...this.images(), ...uploaded.map((file) => ({ url: file.url, altText: null }))]),
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
