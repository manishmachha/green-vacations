import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { Offering, OfferingModule, ShowcaseItem } from '../../../core/models/offerings.models';
import { AdminOfferingsService } from '../../../core/services/offerings.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { ImageUploadComponent } from '../components/media-inputs.components';

const ICON_CHOICES = ['heart', 'music', 'cake', 'cap', 'sparkles', 'users', 'briefcase', 'trophy', 'presentation', 'building', 'gift', 'calendar', 'globe', 'star', 'map', 'camera'];

/**
 * One screen for the Events and MICE content: the service types shown on the website and the inspiration
 * photos beneath them. The module filter keeps both modules in the same portal.
 */
@Component({
  selector: 'app-admin-offerings',
  imports: [
    ReactiveFormsModule, IconComponent, PageHeaderComponent, StatusBadgeComponent, TableSkeletonComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent,
    FormFieldComponent, ImageUploadComponent, SpinnerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Services" subtitle="Events, MICE and charter services, with the inspiration photos shown on their pages.">
      <button type="button" class="btn-primary" (click)="tab() === 'services' ? openService() : openPhoto()"><app-icon name="plus" class="size-4" /> {{ tab() === 'services' ? 'New service' : 'New photo' }}</button>
    </app-page-header>

    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-full bg-slate-100 p-1" role="tablist">
        <button type="button" role="tab" class="rounded-full px-4 py-1.5 text-sm font-semibold transition" [class]="tab() === 'services' ? 'bg-white shadow-sm text-brand-700' : 'text-slate-600'" [attr.aria-selected]="tab() === 'services'" (click)="tab.set('services')">Services ({{ visibleServices().length }})</button>
        <button type="button" role="tab" class="rounded-full px-4 py-1.5 text-sm font-semibold transition" [class]="tab() === 'photos' ? 'bg-white shadow-sm text-brand-700' : 'text-slate-600'" [attr.aria-selected]="tab() === 'photos'" (click)="tab.set('photos')">Inspiration photos ({{ visiblePhotos().length }})</button>
      </div>
      <div class="flex gap-2" role="group" aria-label="Module">
        @for (option of moduleOptions; track option.value) {
          <button type="button" class="chip" [class.chip-active]="moduleFilter() === option.value" [attr.aria-pressed]="moduleFilter() === option.value" (click)="moduleFilter.set(option.value)">{{ option.label }}</button>
        }
      </div>
    </div>

    @if (loading()) { <app-table-skeleton /> }
    @else if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else if (tab() === 'services') {
      @if (visibleServices().length === 0) {
        <app-empty-state icon="sparkles" title="No services yet" message="Add the events, programmes or charters you offer."><button type="button" class="btn-primary" (click)="openService()">Add service</button></app-empty-state>
      } @else {
        <div class="table-wrap">
          <table class="table-base">
            <thead><tr><th>Service</th><th>Module</th><th>Order</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
            <tbody>
              @for (s of visibleServices(); track s.id) {
                <tr>
                  <td><div class="flex items-center gap-3">
                    @if (s.heroImageUrl) { <img [src]="s.heroImageUrl" alt="" loading="lazy" class="size-11 rounded-lg object-cover" /> } @else { <span class="grid size-11 place-items-center rounded-lg bg-slate-100 text-slate-400"><app-icon name="photo" class="size-4" /></span> }
                    <div><p class="flex items-center gap-1.5 font-medium">{{ s.name }} @if (s.isFeatured) { <app-icon name="star" [filled]="true" class="size-3.5 text-amber-400" /> }</p><p class="text-xs text-muted">/{{ s.module }}/{{ s.slug }}</p></div></div></td>
                  <td><span class="badge bg-sand text-ink">{{ moduleLabels[s.module] }}</span></td>
                  <td>{{ s.sortOrder }}</td>
                  <td><app-status-badge [status]="s.status" /></td>
                  <td><div class="flex justify-end gap-1">
                    <button type="button" class="btn-icon" aria-label="Edit" (click)="openService(s)"><app-icon name="pencil" class="size-4" /></button>
                    <button type="button" class="btn-icon text-red-600 hover:bg-red-50" aria-label="Delete" (click)="removeService(s)"><app-icon name="trash" class="size-4" /></button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    } @else {
      @if (visiblePhotos().length === 0) {
        <app-empty-state icon="camera" title="No inspiration photos" message="Photos appear on the Events, MICE and Charters pages."><button type="button" class="btn-primary" (click)="openPhoto()">Add photo</button></app-empty-state>
      } @else {
        <ul class="grid auto-rows-[15rem] grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          @for (p of visiblePhotos(); track p.id) {
            <li class="card group relative h-full overflow-hidden" [class.opacity-60]="!p.isActive">
              <img [src]="p.imageUrl" [alt]="p.title" loading="lazy" class="absolute inset-0 size-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
              <div class="absolute inset-x-0 bottom-0 p-3 text-white">
                <p class="line-clamp-1 text-sm font-semibold">{{ p.title }}</p>
                <p class="line-clamp-1 text-xs text-white/75">{{ moduleLabels[p.module] }}{{ p.offeringName ? ' · ' + p.offeringName : '' }}</p>
              </div>
              <div class="absolute top-2 right-2 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <button type="button" class="grid size-8 place-items-center rounded-full bg-white text-slate-700 shadow" aria-label="Edit" (click)="openPhoto(p)"><app-icon name="pencil" class="size-4" /></button>
                <button type="button" class="grid size-8 place-items-center rounded-full bg-white text-red-600 shadow" aria-label="Delete" (click)="removePhoto(p)"><app-icon name="trash" class="size-4" /></button>
              </div>
            </li>
          }
        </ul>
      }
    }

    <app-modal [open]="serviceOpen()" [title]="editingService() ? 'Edit service' : 'New service'" size="lg" [dismissible]="!saving()" (closed)="serviceOpen.set(false)">
      <form id="service-form" class="space-y-4" [formGroup]="serviceForm" (ngSubmit)="saveService()" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Module" for="s-module"><select id="s-module" class="input" formControlName="module"><option value="events">Events</option><option value="mice">MICE</option><option value="charters">Charters</option></select></app-form-field>
          <app-form-field label="Name" for="s-name" [required]="true" [control]="serviceForm.controls.name"><input id="s-name" class="input" formControlName="name" /></app-form-field>
        </div>
        <app-form-field label="Tagline" for="s-tagline" hint="One short line shown under the name." [control]="serviceForm.controls.tagline"><input id="s-tagline" class="input" formControlName="tagline" /></app-form-field>
        <app-form-field label="Short description" for="s-short" [required]="true" hint="Shown on cards." [control]="serviceForm.controls.shortDescription"><textarea id="s-short" class="input !min-h-20" formControlName="shortDescription"></textarea></app-form-field>
        <app-form-field label="Full description" for="s-desc" hint="Plain text or simple HTML such as paragraphs." [control]="serviceForm.controls.description"><textarea id="s-desc" class="input !min-h-32" formControlName="description"></textarea></app-form-field>
        <app-form-field label="What we take care of" for="s-highlights" hint="One item per line (up to 12)."><textarea id="s-highlights" class="input !min-h-28" formControlName="highlights"></textarea></app-form-field>
        <app-form-field label="Hero image"><app-image-upload formControlName="heroImageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-3">
          <app-form-field label="Icon" for="s-icon"><select id="s-icon" class="input" formControlName="icon">@for (i of icons; track i) { <option [value]="i">{{ i }}</option> }</select></app-form-field>
          <app-form-field label="Status" for="s-status"><select id="s-status" class="input" formControlName="status"><option value="published">Published</option><option value="draft">Draft</option></select></app-form-field>
          <app-form-field label="Order" for="s-order" hint="Lower numbers first."><input id="s-order" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
        </div>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isFeatured" /> Featured</label>
        <fieldset class="grid gap-4 border-t border-line pt-4">
          <legend class="field-label">Search engines</legend>
          <app-form-field label="SEO title" for="s-seo-title" hint="Leave blank to use the name."><input id="s-seo-title" class="input" formControlName="seoTitle" maxlength="200" /></app-form-field>
          <app-form-field label="SEO description" for="s-seo-desc"><textarea id="s-seo-desc" class="input !min-h-20" formControlName="seoDescription" maxlength="300"></textarea></app-form-field>
        </fieldset>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="serviceOpen.set(false)">Cancel</button>
        <button type="submit" form="service-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>

    <app-modal [open]="photoOpen()" [title]="editingPhoto() ? 'Edit photo' : 'New inspiration photo'" [dismissible]="!saving()" (closed)="photoOpen.set(false)">
      <form id="photo-form" class="space-y-4" [formGroup]="photoForm" (ngSubmit)="savePhoto()" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Module" for="p-module"><select id="p-module" class="input" formControlName="module"><option value="events">Events</option><option value="mice">MICE</option><option value="charters">Charters</option></select></app-form-field>
          <app-form-field label="Linked service" for="p-service" hint="Optional."><select id="p-service" class="input" formControlName="offeringId"><option [ngValue]="null">None</option>@for (s of servicesForPhotoModule(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }</select></app-form-field>
        </div>
        <app-form-field label="Title" for="p-title" [required]="true" [control]="photoForm.controls.title"><input id="p-title" class="input" formControlName="title" /></app-form-field>
        <app-form-field label="Image" [required]="true" [control]="photoForm.controls.imageUrl"><app-image-upload formControlName="imageUrl" /></app-form-field>
        <div class="grid gap-4 sm:grid-cols-2">
          <app-form-field label="Caption" for="p-caption"><input id="p-caption" class="input" formControlName="caption" /></app-form-field>
          <app-form-field label="Location" for="p-location"><input id="p-location" class="input" formControlName="location" /></app-form-field>
          <app-form-field label="Order" for="p-order"><input id="p-order" class="input" type="number" min="0" formControlName="sortOrder" /></app-form-field>
          <label class="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Visible on the website</label>
        </div>
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="photoOpen.set(false)">Cancel</button>
        <button type="submit" form="photo-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class AdminOfferingsComponent {
  private readonly api = inject(AdminOfferingsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly icons = ICON_CHOICES;
  protected readonly moduleOptions: { value: 'all' | OfferingModule; label: string }[] = [
    { value: 'all', label: 'All' }, { value: 'events', label: 'Events' }, { value: 'mice', label: 'MICE' }, { value: 'charters', label: 'Charters' },
  ];
  protected readonly moduleLabels: Record<OfferingModule, string> = { events: 'Events', mice: 'MICE', charters: 'Charters' };

  protected readonly tab = signal<'services' | 'photos'>('services');
  protected readonly moduleFilter = signal<'all' | OfferingModule>('all');
  protected readonly services = signal<Offering[]>([]);
  protected readonly photos = signal<ShowcaseItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly saving = signal(false);

  protected readonly visibleServices = computed(() => this.services().filter((s) => this.moduleFilter() === 'all' || s.module === this.moduleFilter()));
  protected readonly visiblePhotos = computed(() => this.photos().filter((p) => this.moduleFilter() === 'all' || p.module === this.moduleFilter()));

  protected readonly serviceOpen = signal(false);
  protected readonly editingService = signal<Offering | null>(null);
  protected readonly serviceForm = this.fb.group({
    module: ['events' as OfferingModule],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    tagline: [''],
    shortDescription: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    description: [''],
    highlights: [''],
    heroImageUrl: [null as string | null],
    icon: ['sparkles'],
    status: ['published' as 'draft' | 'published'],
    sortOrder: [0],
    isFeatured: [false],
    seoTitle: [''],
    seoDescription: [''],
  });

  protected readonly photoOpen = signal(false);
  protected readonly editingPhoto = signal<ShowcaseItem | null>(null);
  protected readonly photoForm = this.fb.group({
    module: ['events' as OfferingModule],
    offeringId: [null as number | null],
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    imageUrl: ['', Validators.required],
    caption: [''],
    location: [''],
    sortOrder: [0],
    isActive: [true],
  });
  private readonly photoModule = signal<OfferingModule>('events');
  protected readonly servicesForPhotoModule = computed(() => this.services().filter((s) => s.module === this.photoModule()));

  constructor() {
    this.photoForm.controls.module.valueChanges.subscribe((module) => {
      this.photoModule.set(module);
      this.photoForm.controls.offeringId.setValue(null);
    });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ services: this.api.list(), photos: this.api.showcase() }).subscribe({
      next: ({ services, photos }) => {
        this.services.set(services);
        this.photos.set(photos);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  private defaultModule(): OfferingModule {
    const filter = this.moduleFilter();
    return filter === 'all' ? 'events' : filter;
  }

  // -- Services -------------------------------------------------------------------
  protected openService(service?: Offering): void {
    this.editingService.set(service ?? null);
    this.serviceForm.reset({
      module: service?.module ?? this.defaultModule(),
      name: service?.name ?? '',
      tagline: service?.tagline ?? '',
      shortDescription: service?.shortDescription ?? '',
      description: service?.description ?? '',
      highlights: (service?.highlights ?? []).join('\n'),
      heroImageUrl: service?.heroImageUrl ?? null,
      icon: service?.icon ?? 'sparkles',
      status: service?.status ?? 'published',
      sortOrder: service?.sortOrder ?? this.services().length,
      isFeatured: service?.isFeatured ?? false,
      seoTitle: service?.seoTitle ?? '',
      seoDescription: service?.seoDescription ?? '',
    });
    this.serviceOpen.set(true);
  }

  protected saveService(): void {
    if (this.serviceForm.invalid) {
      this.serviceForm.markAllAsTouched();
      return;
    }
    const v = this.serviceForm.getRawValue();
    const id = this.editingService()?.id;
    this.saving.set(true);
    this.api
      .save({
        module: v.module, name: v.name.trim(), tagline: v.tagline.trim() || null, shortDescription: v.shortDescription.trim(), description: v.description.trim() || null,
        icon: v.icon || null, heroImageUrl: v.heroImageUrl, highlights: v.highlights.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 12),
        status: v.status, isFeatured: v.isFeatured, sortOrder: Number(v.sortOrder) || 0,
        seoTitle: v.seoTitle.trim() || null, seoDescription: v.seoDescription.trim() || null,
      }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id ? 'Service saved.' : 'Service created.');
          this.serviceOpen.set(false);
          this.load();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.serviceForm, error)) this.toast.error(error.message);
        },
      });
  }

  protected async removeService(service: Offering): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete service?', message: `“${service.name}” will be removed from the website. Existing enquiries are kept.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.delete(service.id).subscribe({
      next: () => {
        this.toast.success('Service deleted.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }

  // -- Inspiration photos ---------------------------------------------------------
  protected openPhoto(photo?: ShowcaseItem): void {
    this.editingPhoto.set(photo ?? null);
    const module = photo?.module ?? this.defaultModule();
    this.photoModule.set(module);
    this.photoForm.reset({
      module, offeringId: photo?.offeringId ?? null, title: photo?.title ?? '', imageUrl: photo?.imageUrl ?? '', caption: photo?.caption ?? '',
      location: photo?.location ?? '', sortOrder: photo?.sortOrder ?? this.photos().length, isActive: photo?.isActive ?? true,
    });
    this.photoOpen.set(true);
  }

  protected savePhoto(): void {
    if (this.photoForm.invalid) {
      this.photoForm.markAllAsTouched();
      return;
    }
    const v = this.photoForm.getRawValue();
    const id = this.editingPhoto()?.id;
    this.saving.set(true);
    this.api
      .saveShowcase({ module: v.module, offeringId: v.offeringId, title: v.title.trim(), caption: v.caption.trim() || null, imageUrl: v.imageUrl, location: v.location.trim() || null, sortOrder: Number(v.sortOrder) || 0, isActive: v.isActive }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id ? 'Photo saved.' : 'Photo added.');
          this.photoOpen.set(false);
          this.load();
        },
        error: (error: ApiError) => {
          if (!applyServerErrors(this.photoForm, error)) this.toast.error(error.message);
        },
      });
  }

  protected async removePhoto(photo: ShowcaseItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete photo?', message: `“${photo.title}” will be removed from the inspiration gallery.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.deleteShowcase(photo.id).subscribe({
      next: () => {
        this.toast.success('Photo deleted.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
