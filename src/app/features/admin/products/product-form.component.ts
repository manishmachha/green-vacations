import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, finalize } from 'rxjs';
import { AdminProduct, DestinationOption, ProductPayload } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { Category } from '../../../core/models/catalog.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { GalleryEditorComponent, ImageUploadComponent } from '../components/media-inputs.components';

/** Multi-line text boxes edit lists: one entry per line. */
const toLines = (list: string[]) => list.join('\n');
const fromLines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, PageHeaderComponent, ImageUploadComponent, GalleryEditorComponent, ErrorStateComponent, SkeletonComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent {
  private readonly admin = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** `:id` route parameter; absent on /products/new. */
  readonly id = input<string>();
  protected readonly productId = computed(() => (this.id() ? Number(this.id()) : null));

  protected readonly destinations = signal<DestinationOption[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<ApiError | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    slug: ['', [Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    destinationId: [0, [Validators.required, Validators.min(1)]],
    shortDescription: ['', Validators.maxLength(400)],
    description: [''],
    durationDays: [3, [Validators.required, Validators.min(1), Validators.max(180)]],
    durationNights: [2, [Validators.required, Validators.min(0), Validators.max(180)]],
    price: [0, [Validators.required, Validators.min(1)]],
    discountPrice: this.nullableNumber(),
    holidayType: ['domestic' as ProductPayload['holidayType']],
    adventureLevel: ['easy' as ProductPayload['adventureLevel']],
    tourType: ['group' as ProductPayload['tourType']],
    highlights: [''],
    inclusions: [''],
    exclusions: [''],
    accommodation: [''],
    travelInfo: [''],
    heroImageUrl: this.nullableText(),
    imageFocal: [''],
    seoTitle: ['', Validators.maxLength(160)],
    seoDescription: ['', Validators.maxLength(320)],
    images: [[] as { url: string; altText: string | null }[]],
    categoryIds: [[] as number[]],
    status: ['draft' as ProductPayload['status']],
    isFeatured: [false],
    isTrending: [false],
    trendingRank: this.nullableNumber(),
    isRecommended: [false],
  });

  constructor() {
    queueMicrotask(() => this.load());
  }

  // Nullable controls need explicit typing with a nonNullable builder.
  private nullableNumber() {
    return [null as number | null];
  }
  private nullableText() {
    return [null as string | null];
  }

  private load(): void {
    const id = this.productId();
    forkJoin({
      destinations: this.admin.destinationOptions(),
      categories: this.admin.categories({ page: 1, pageSize: 100 }),
      product: id ? this.admin.product(id) : [null],
    }).subscribe({
      next: ({ destinations, categories, product }) => {
        this.destinations.set(destinations);
        this.categories.set(categories.items);
        if (product) this.patch(product as AdminProduct);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  private patch(product: AdminProduct): void {
    this.form.patchValue({
      ...product,
      highlights: toLines(product.highlights),
      inclusions: toLines(product.inclusions),
      exclusions: toLines(product.exclusions),
      accommodation: product.accommodation ?? '',
      travelInfo: product.travelInfo ?? '',
      description: product.description ?? '',
      imageFocal: product.imageFocal ?? '',
      seoTitle: product.seoTitle ?? '',
      seoDescription: product.seoDescription ?? '',
    });
  }

  protected toggleCategory(id: number): void {
    const control = this.form.controls.categoryIds;
    const current = control.value;
    control.setValue(current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
    control.markAsDirty();
  }

  protected categoriesOfType(type: 'category' | 'theme' | 'style'): Category[] {
    return this.categories().filter((category) => category.type === type);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please fix the highlighted fields.');
      return;
    }
    const value = this.form.getRawValue();
    const payload: ProductPayload = {
      ...value,
      slug: value.slug || undefined,
      highlights: fromLines(value.highlights),
      inclusions: fromLines(value.inclusions),
      exclusions: fromLines(value.exclusions),
      accommodation: value.accommodation.trim() || null,
      travelInfo: value.travelInfo.trim() || null,
      discountPrice: value.discountPrice || null,
      imageFocal: value.imageFocal || null,
      seoTitle: value.seoTitle.trim() || null,
      seoDescription: value.seoDescription.trim() || null,
      trendingRank: value.isTrending ? value.trendingRank || null : null,
    };
    const id = this.productId();
    this.saving.set(true);
    (id ? this.admin.updateProduct(id, payload) : this.admin.createProduct(payload)).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.toast.success(id ? 'Package saved.' : 'Package created.');
        this.form.markAsPristine();
        if (id) {
          this.patch(saved);
        } else {
          void this.router.navigate(['/admin/products', saved.id]);
        }
      },
      error: (error: ApiError) => {
        if (!applyServerErrors(this.form, error)) this.toast.error(error.message);
        else this.toast.error('Please fix the highlighted fields.');
      },
    });
  }
}
