import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { DestinationOption } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { Collection, HomeSection, SectionConfig, SectionItem, SectionType } from '../../../core/models/cms.models';
import { AdminApiService } from '../../../core/services/admin-api.service';
import { StatusBadgeComponent } from '../../../shared/components/display.components';
import { EmptyStateComponent, ErrorStateComponent, SpinnerComponent, TableSkeletonComponent } from '../../../shared/components/feedback.components';
import { FormFieldComponent } from '../../../shared/components/form-field.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ToastService } from '../../../shared/services/toast.service';
import { SECTION_TYPE_LABELS } from '../../../shared/utils/labels';
import { ImageUploadComponent } from '../components/media-inputs.components';
import { ProductPickerComponent } from '../components/product-picker.component';

type SectionRow = Omit<HomeSection, 'data'>;

/** Which settings apply to which section type. */
const USES = {
  limit: ['featured_destinations', 'featured_products', 'events_spotlight', 'mice_spotlight', 'charters_spotlight', 'testimonials', 'gallery_preview', 'offers', 'trending_destinations', 'popular_tours', 'recommended', 'featured_itineraries', 'destination_marquee'],
  link: ['featured_destinations', 'featured_products', 'events_spotlight', 'mice_spotlight', 'charters_spotlight', 'gallery_preview', 'cta', 'custom_content'],
  image: ['cta', 'custom_content'],
  body: ['custom_content'],
  items: ['services', 'how_it_works', 'why_choose_us', 'video_moments'],
} satisfies Record<string, SectionType[]>;

/** Home page builder: add, order, enable and edit the blocks the home page is made of. */
@Component({
  selector: 'app-sections',
  imports: [
    ReactiveFormsModule, IconComponent, StatusBadgeComponent, ModalComponent, FormFieldComponent, SpinnerComponent, TableSkeletonComponent,
    EmptyStateComponent, ErrorStateComponent, ImageUploadComponent, ProductPickerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-xl text-sm text-muted">Sections appear on the home page from top to bottom. A section with nothing to show (for example reviews before any are approved) is left out automatically.</p>
      <button type="button" class="btn-primary" (click)="openForm()"><app-icon name="plus" class="size-4" /> Add section</button>
    </div>

    @if (loading()) { <app-table-skeleton [count]="5" /> }
    @else if (error(); as err) { <app-error-state [message]="err.message" (retry)="load()" /> }
    @else if (sections().length === 0) { <app-empty-state icon="grid" title="The home page has no sections" message="Add a hero banner and some content blocks."><button type="button" class="btn-primary" (click)="openForm()">Add section</button></app-empty-state> }
    @else {
      <ol class="space-y-2">
        @for (s of sections(); track s.id; let i = $index) {
          <li class="card flex items-center gap-3 p-3 sm:p-4" [class.opacity-60]="!s.isActive">
            <span class="rounded-full grid size-9 shrink-0 place-items-center bg-sand text-sm font-semibold">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ s.title || labels[s.sectionType] }}</p>
              <p class="truncate text-xs text-muted">{{ labels[s.sectionType] }}</p>
            </div>
            <app-status-badge class="hidden sm:block" [status]="s.isActive ? 'active' : 'inactive'" />
            <div class="flex shrink-0 gap-0.5">
              <button type="button" class="btn-icon" [disabled]="i === 0 || busy()" aria-label="Move up" (click)="move(i, -1)"><app-icon name="chevron-up" class="size-4" /></button>
              <button type="button" class="btn-icon" [disabled]="i === sections().length - 1 || busy()" aria-label="Move down" (click)="move(i, 1)"><app-icon name="chevron-down" class="size-4" /></button>
              <button type="button" class="btn-icon" aria-label="Edit section" (click)="openForm(s)"><app-icon name="pencil" class="size-4" /></button>
              <button type="button" class="btn-icon text-red-700" aria-label="Delete section" (click)="remove(s)"><app-icon name="trash" class="size-4" /></button>
            </div>
          </li>
        }
      </ol>
    }

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit section' : 'Add section'" size="lg" [dismissible]="!saving()" (closed)="formOpen.set(false)">
      <form id="section-form" class="space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <app-form-field label="Section type" for="type"><select id="type" class="input" formControlName="sectionType">
          @for (type of types; track type[0]) { <option [value]="type[0]">{{ type[1] }}</option> }
        </select></app-form-field>

        @if (type() === 'hero' || type() === 'promo_banner') {
          <p class="rounded-xl bg-canvas p-3 text-sm text-muted">Headlines, images and buttons for this section come from the <strong>Banners</strong> tab (placement “{{ type() === 'hero' ? 'hero' : 'promo' }}”).</p>
        } @else {
          <div class="grid gap-4 sm:grid-cols-2">
            <app-form-field label="Small label above the heading" for="eyebrow"><input id="eyebrow" class="input" formControlName="eyebrow" maxlength="80" /></app-form-field>
            <app-form-field label="Heading" for="title"><input id="title" class="input" formControlName="title" maxlength="160" /></app-form-field>
          </div>
          <app-form-field label="Introduction" for="subtitle"><input id="subtitle" class="input" formControlName="subtitle" maxlength="300" /></app-form-field>
        }

        @if (uses('body')) { <app-form-field label="Text" for="body"><textarea id="body" class="input" formControlName="body" maxlength="3000"></textarea></app-form-field> }
        @if (uses('image')) { <app-form-field label="Image"><app-image-upload formControlName="imageUrl" /></app-form-field> }
        @if (uses('link')) {
          <div class="grid gap-4 sm:grid-cols-2">
            <app-form-field label="Button or link text" for="ctaLabel"><input id="ctaLabel" class="input" formControlName="ctaLabel" maxlength="60" /></app-form-field>
            <app-form-field label="Link address" for="ctaUrl" hint="For example /holidays"><input id="ctaUrl" class="input" formControlName="ctaUrl" maxlength="500" /></app-form-field>
          </div>
        }
        @if (uses('limit')) { <app-form-field label="Items to show" for="limit" hint="Between 1 and 24."><input id="limit" class="input" type="number" min="1" max="24" formControlName="limit" /></app-form-field> }

        @if (type() === 'collection') {
          <app-form-field label="Collection" for="collection"><select id="collection" class="input" formControlName="collectionId">
            <option [ngValue]="null">Select a collection</option>
            @for (c of collections(); track c.id) { <option [ngValue]="c.id">{{ c.title }}</option> }
          </select></app-form-field>
        }
        @if (type() === 'featured_destinations') {
          <fieldset>
            <legend class="field-label">Choose destinations (leave all unticked to use the ones marked “Featured”)</legend>
            <div class="rounded-xl grid max-h-56 gap-1 overflow-y-auto border border-line bg-white p-3 sm:grid-cols-2">
              @for (d of destinations(); track d.id) {
                <label class="flex items-center gap-2 py-1 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [checked]="picked().includes(d.id)" (change)="togglePick(d.id)" /> {{ d.name }}</label>
              }
            </div>
          </fieldset>
        }
        @if (type() === 'featured_products') {
          <fieldset><legend class="field-label">Choose packages (leave empty to use the ones marked “Featured”)</legend><app-product-picker formControlName="productIds" /></fieldset>
        }

        @if (uses('items')) {
          <fieldset formArrayName="items" class="space-y-3">
            <legend class="field-label">{{ type() === 'services' ? 'Tiles' : 'Points' }}</legend>
            @for (group of items.controls; track group; let i = $index) {
              <div [formGroupName]="i" class="rounded-xl space-y-3 border border-line p-3">
                <div class="flex items-center justify-between">
                  <p class="text-sm font-semibold">{{ i + 1 }}</p>
                  <div class="flex gap-1">
                    <button type="button" class="btn-icon" aria-label="Move up" [disabled]="i === 0" (click)="moveItem(i, -1)"><app-icon name="chevron-up" class="size-4" /></button>
                    <button type="button" class="btn-icon" aria-label="Move down" [disabled]="i === items.length - 1" (click)="moveItem(i, 1)"><app-icon name="chevron-down" class="size-4" /></button>
                    <button type="button" class="btn-icon text-red-700" aria-label="Remove" (click)="items.removeAt(i)"><app-icon name="trash" class="size-4" /></button>
                  </div>
                </div>
                <input class="input" formControlName="title" placeholder="Title" aria-label="Title" maxlength="120" />
                <textarea class="input !min-h-20" formControlName="text" placeholder="Short text" aria-label="Short text" maxlength="400"></textarea>
                @if (type() === 'video_moments') {
                  <input class="input" formControlName="videoUrl" placeholder="Video address, for example /videos/island-view.mp4" aria-label="Video address" maxlength="500" />
                  <input class="input" formControlName="url" placeholder="Link, for example /events" aria-label="Link" maxlength="500" />
                }
                @if (type() === 'services') {
                  <app-image-upload formControlName="imageUrl" />
                  <input class="input" formControlName="url" placeholder="Link, for example /events" aria-label="Link" maxlength="500" />
                }
              </div>
            }
            <button type="button" class="btn-secondary btn-sm" [disabled]="items.length >= 8" (click)="addItem()"><app-icon name="plus" class="size-4" /> Add item</button>
          </fieldset>
        }

        <label class="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" /> Show on the home page</label>
        @if (formError()) { <p class="text-sm text-red-700" role="alert">{{ formError() }}</p> }
      </form>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" [disabled]="saving()" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="section-form" class="btn-primary" [disabled]="saving()">@if (saving()) { <app-spinner /> } Save</button>
      </div>
    </app-modal>
  `,
})
export class SectionsComponent {
  private readonly admin = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly labels = SECTION_TYPE_LABELS;
  protected readonly types = Object.entries(SECTION_TYPE_LABELS);
  protected readonly sections = signal<SectionRow[]>([]);
  protected readonly collections = signal<Collection[]>([]);
  protected readonly destinations = signal<DestinationOption[]>([]);
  protected readonly picked = signal<number[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly busy = signal(false);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<SectionRow | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly form = this.fb.nonNullable.group({
    sectionType: ['featured_products' as SectionType],
    title: [''],
    subtitle: [''],
    eyebrow: [''],
    body: [''],
    imageUrl: [null as string | null],
    ctaLabel: [''],
    ctaUrl: [''],
    limit: [8 as number | null],
    collectionId: [null as number | null],
    productIds: [[] as number[]],
    items: this.fb.array<ReturnType<SectionsComponent['itemGroup']>>([]),
    isActive: [true],
  });

  private readonly typeValue = toSignal(this.form.controls.sectionType.valueChanges, { initialValue: this.form.controls.sectionType.value });
  protected readonly type = computed(() => this.typeValue());

  protected get items(): FormArray {
    return this.form.controls.items;
  }

  constructor() {
    this.load();
    this.admin.collections().subscribe({ next: (list) => this.collections.set(list), error: () => undefined });
    this.admin.destinationOptions().subscribe({ next: (list) => this.destinations.set(list), error: () => undefined });
  }

  protected uses(setting: keyof typeof USES): boolean {
    return (USES[setting] as SectionType[]).includes(this.type());
  }

  private itemGroup(item?: SectionItem) {
    return this.fb.nonNullable.group({ title: [item?.title ?? ''], text: [item?.text ?? ''], imageUrl: [item?.imageUrl ?? (null as string | null)], url: [item?.url ?? ''], videoUrl: [item?.videoUrl ?? ''] });
  }

  protected addItem(): void {
    this.form.controls.items.push(this.itemGroup());
  }

  protected moveItem(index: number, step: -1 | 1): void {
    const control = this.items.at(index);
    this.items.removeAt(index, { emitEvent: false });
    this.items.insert(index + step, control);
  }

  protected togglePick(id: number): void {
    this.picked.update((list) => (list.includes(id) ? list.filter((other) => other !== id) : [...list, id]));
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.sections().subscribe({
      next: (list) => {
        this.sections.set(list);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected openForm(section?: SectionRow): void {
    const config = section?.config ?? {};
    this.editing.set(section ?? null);
    this.formError.set(null);
    this.form.controls.items.clear();
    for (const item of config.items ?? []) this.form.controls.items.push(this.itemGroup(item));
    this.picked.set(config.destinationIds ?? []);
    this.form.patchValue({
      sectionType: section?.sectionType ?? 'featured_products',
      title: section?.title ?? '',
      subtitle: section?.subtitle ?? '',
      eyebrow: config.eyebrow ?? '',
      body: config.body ?? '',
      imageUrl: config.imageUrl ?? null,
      ctaLabel: config.ctaLabel ?? '',
      ctaUrl: config.ctaUrl ?? '',
      limit: config.limit ?? 8,
      collectionId: config.collectionId ?? null,
      productIds: config.productIds ?? [],
      isActive: section?.isActive ?? true,
    });
    this.formOpen.set(true);
  }

  /** Only the settings that apply to the chosen type are stored. */
  private buildConfig(): SectionConfig {
    const v = this.form.getRawValue();
    const type = v.sectionType;
    const config: SectionConfig = {};
    if (v.eyebrow.trim()) config.eyebrow = v.eyebrow.trim();
    if (this.uses('limit') && v.limit) config.limit = Number(v.limit);
    if (this.uses('body') && v.body.trim()) config.body = v.body.trim();
    if (this.uses('image') && v.imageUrl) config.imageUrl = v.imageUrl;
    if (this.uses('link') && v.ctaLabel.trim()) config.ctaLabel = v.ctaLabel.trim();
    if (this.uses('link') && v.ctaUrl.trim()) config.ctaUrl = v.ctaUrl.trim();
    if (type === 'collection' && v.collectionId) config.collectionId = v.collectionId;
    if (type === 'featured_destinations' && this.picked().length) config.destinationIds = this.picked();
    if (type === 'featured_products' && v.productIds.length) config.productIds = v.productIds;
    if (this.uses('items')) {
      config.items = v.items
        .filter((item) => item.title.trim())
        .map((item) => ({
          title: item.title.trim(),
          ...(item.text.trim() ? { text: item.text.trim() } : {}),
          ...(type === 'services' && item.imageUrl ? { imageUrl: item.imageUrl } : {}),
          ...((type === 'services' || type === 'video_moments') && item.url.trim() ? { url: item.url.trim() } : {}),
          ...(type === 'video_moments' && item.videoUrl.trim() ? { videoUrl: item.videoUrl.trim() } : {}),
        }));
    }
    return config;
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const id = this.editing()?.id;
    this.formError.set(null);
    if (v.sectionType === 'collection' && !v.collectionId) {
      this.formError.set('Select a collection for this section.');
      return;
    }
    this.saving.set(true);
    this.admin
      .saveSection({ sectionType: v.sectionType, title: v.title.trim() || null, subtitle: v.subtitle.trim() || null, config: this.buildConfig(), isActive: v.isActive }, id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Section saved.');
          this.formOpen.set(false);
          this.load();
        },
        error: (error: ApiError) => this.formError.set(Array.isArray(error.details) ? (error.details[0]?.message ?? error.message) : error.message),
      });
  }

  protected move(index: number, direction: -1 | 1): void {
    const next = [...this.sections()];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    this.sections.set(next);
    this.busy.set(true);
    this.admin.reorderSections(next.map((section) => section.id)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (saved) => this.sections.set(saved),
      error: (error: ApiError) => {
        this.toast.error(error.message);
        this.load();
      },
    });
  }

  protected async remove(section: SectionRow): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Remove section?',
      message: `“${section.title || this.labels[section.sectionType]}” will disappear from the home page. Your packages and banners are not affected.`,
      confirmLabel: 'Remove section',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteSection(section.id).subscribe({
      next: () => {
        this.toast.success('Section removed.');
        this.load();
      },
      error: (error: ApiError) => this.toast.error(error.message),
    });
  }
}
