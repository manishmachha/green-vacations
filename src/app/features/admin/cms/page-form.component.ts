import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { ImageUploadComponent } from '../components/media-inputs.components';

@Component({
  selector: 'app-page-form',
  imports: [ReactiveFormsModule, RouterLink, ImageUploadComponent, FormFieldComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-skeleton class="h-96 w-full " />
    } @else if (loadError(); as err) {
      <app-error-state [message]="err.message" />
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-6">
        <section class="card space-y-5 p-5 sm:p-6">
          <h2 class="font-sans text-lg font-semibold">{{ pageId() ? 'Edit page' : 'New page' }}</h2>
          <div class="grid gap-5 sm:grid-cols-2">
            <app-form-field label="Title" for="title" [required]="true" [control]="form.controls.title"><input id="title" class="input" formControlName="title" /></app-form-field>
            <app-form-field label="URL slug" for="slug" hint="Leave empty to generate from the title. Built-in pages such as about-us or events must keep their address." [control]="form.controls.slug"><input id="slug" class="input" formControlName="slug" /></app-form-field>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <app-form-field label="Small label above the heading" for="eyebrow"><input id="eyebrow" class="input" formControlName="eyebrow" maxlength="80" /></app-form-field>
            <app-form-field label="Introduction under the heading" for="subtitle"><input id="subtitle" class="input" formControlName="subtitle" maxlength="400" /></app-form-field>
          </div>
          <div class="grid gap-5 sm:grid-cols-[2fr_1fr]">
            <app-form-field label="Header image"><app-image-upload formControlName="heroImageUrl" /></app-form-field>
            <app-form-field label="Image focal point" for="heroFocal"><select id="heroFocal" class="input" formControlName="heroFocal">
              <option value="">Centre</option><option value="50% 20%">Top</option><option value="50% 80%">Bottom</option><option value="20% 50%">Left</option><option value="80% 50%">Right</option>
            </select></app-form-field>
          </div>
          <app-form-field label="Content" for="content" hint="HTML is supported: headings, paragraphs, lists and links. Scripts are removed automatically."><textarea id="content" class="input !min-h-72 font-mono text-xs" formControlName="content"></textarea></app-form-field>
        </section>
        <section class="card space-y-5 p-5 sm:p-6">
          <h2 class="font-sans text-lg font-semibold">SEO & publishing</h2>
          <app-form-field label="SEO title" for="seoTitle" hint="Shown in browser tabs and search results (max 160 characters)."><input id="seoTitle" class="input" formControlName="seoTitle" maxlength="160" /></app-form-field>
          <app-form-field label="SEO description" for="seoDescription" hint="Max 320 characters."><textarea id="seoDescription" class="input !min-h-20" formControlName="seoDescription" maxlength="320"></textarea></app-form-field>
          <app-form-field label="Status" for="status" class="max-w-xs"><select id="status" class="input" formControlName="status"><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></app-form-field>
        </section>
        <div class="flex justify-end gap-3">
          <a routerLink="/admin/cms/pages" class="btn-secondary">Cancel</a>
          <button type="submit" class="btn-primary min-w-32" [disabled]="saving()">@if (saving()) { <app-spinner /> } {{ pageId() ? 'Save changes' : 'Create page' }}</button>
        </div>
      </form>
    }
  `,
})
export class PageFormComponent {
  private readonly admin = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly id = input<string>();
  protected readonly pageId = computed(() => (this.id() ? Number(this.id()) : null));
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<ApiError | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    slug: ['', Validators.pattern(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/)],
    content: [''],
    eyebrow: [''],
    subtitle: [''],
    heroImageUrl: [null as string | null],
    heroFocal: [''],
    seoTitle: [''],
    seoDescription: [''],
    status: ['draft' as 'draft' | 'published'],
  });

  constructor() {
    queueMicrotask(() => this.load());
  }

  private load(): void {
    const id = this.pageId();
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.admin.page(id).subscribe({
      next: (page) => {
        this.form.patchValue({ title: page.title, slug: page.slug, content: page.content ?? '', eyebrow: page.eyebrow ?? '', subtitle: page.subtitle ?? '', heroImageUrl: page.heroImageUrl ?? null, heroFocal: page.heroFocal ?? '', seoTitle: page.seoTitle ?? '', seoDescription: page.seoDescription ?? '', status: page.status });
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const id = this.pageId();
    this.saving.set(true);
    this.admin
      .savePage({ ...value, eyebrow: value.eyebrow.trim() || null, subtitle: value.subtitle.trim() || null, heroFocal: value.heroFocal || null, slug: value.slug || undefined, seoTitle: value.seoTitle.trim() || null, seoDescription: value.seoDescription.trim() || null }, id ?? undefined)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (saved) => {
          this.toast.success(id ? 'Page saved.' : 'Page created.');
          this.form.markAsPristine();
          if (!id) void this.router.navigate(['/admin/cms/pages', saved.id]);
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        },
      });
  }
}
