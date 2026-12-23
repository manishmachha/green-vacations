import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { DestinationIndex } from '../../core/models/catalog.models';
import { Department, EnquiryPayload, EnquiryType } from '../../core/models/engage.models';
import { Offering } from '../../core/models/offerings.models';
import { byCountry } from '../utils/destinations';
import { CatalogService } from '../../core/services/catalog.service';
import { EngagementService } from '../../core/services/engagement.service';
import { applyServerErrors } from '../utils/form-errors';
import { SpinnerComponent } from './feedback.components';
import { FormFieldComponent } from './form-field.component';

const SUBMIT_LABEL: Record<EnquiryType, string> = {
  package: 'Send enquiry', contact: 'Send message', event: 'Send event enquiry', mice: 'Request a proposal',
  charter: 'Request charter options', custom: 'Send my trip request',
};

const today = () => new Date().toISOString().slice(0, 10);
let nextId = 0;

/**
 * The one enquiry form of the site. `type` decides which questions are asked; the server
 * validates the same rules again and returns a reference number.
 */
@Component({
  selector: 'app-enquiry-form',
  imports: [ReactiveFormsModule, RouterLink, FormFieldComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-ink' },
  template: `
    @if (reference(); as ref) {
      <div #done tabindex="-1" class="rounded-card animate-pop-in border border-line border-t-4 border-t-marigold-400 bg-white p-6 sm:p-8" role="status">
        <p class="eyebrow">Enquiry received</p>
        <h3 class="title-sub mt-3">Thank you. We have your request.</h3>
        <p class="mt-3 text-muted">Your reference is <strong class="tracking-wider text-ink">{{ ref }}</strong>. Please quote it if you contact us about this request. This is an enquiry, not a confirmed booking.</p>
        <button type="button" class="btn-secondary mt-6" (click)="another()">Send another enquiry</button>
      </div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="rounded-card grid gap-4 border border-line bg-white p-5 sm:grid-cols-2 sm:p-8">
        @if (type() === 'custom') {
          <app-form-field label="Destination" [for]="id + 'dest'" [control]="form.controls.destinationId">
            <select [id]="id + 'dest'" class="input" formControlName="destinationId">
              <option [ngValue]="null">Somewhere else or not sure</option>
              @for (group of groups(); track group.country) {
                <optgroup [label]="group.country">@for (d of group.destinations; track d.id) { <option [ngValue]="d.id">{{ d.name }}</option> }</optgroup>
              }
            </select>
          </app-form-field>
          <app-form-field label="Other places in mind" [for]="id + 'where'" [control]="form.controls.destinationText">
            <input [id]="id + 'where'" class="input" formControlName="destinationText" maxlength="160" />
          </app-form-field>
        }
        @if (offerings().length) {
          <app-form-field [label]="type() === 'charter' ? 'What would you like to charter?' : 'Type'" [for]="id + 'svc'" [control]="form.controls.offeringId" class="sm:col-span-2">
            <select [id]="id + 'svc'" class="input" formControlName="offeringId">
              <option [ngValue]="null">Not sure yet</option>
              @for (o of offerings(); track o.id) { <option [ngValue]="o.id">{{ o.name }}</option> }
            </select>
          </app-form-field>
        }
        @if (type() === 'contact') {
          <app-form-field label="What is this about?" [for]="id + 'dept'" [control]="form.controls.department">
            <select [id]="id + 'dept'" class="input" formControlName="department">
              <option value="general">General enquiry</option>
              <option value="domestic">A holiday in India</option>
              <option value="europe">A holiday in Europe</option>
              <option value="international">A holiday elsewhere abroad</option>
            </select>
          </app-form-field>
          <app-form-field label="Subject" [for]="id + 'subject'" [control]="form.controls.subject">
            <input [id]="id + 'subject'" class="input" formControlName="subject" maxlength="200" />
          </app-form-field>
        }

        <app-form-field label="Full name" [for]="id + 'name'" [required]="true" [control]="form.controls.name">
          <input [id]="id + 'name'" class="input" formControlName="name" autocomplete="name" maxlength="120" />
        </app-form-field>
        @if (type() === 'mice') {
          <app-form-field label="Company" [for]="id + 'company'" [required]="true" [control]="form.controls.company">
            <input [id]="id + 'company'" class="input" formControlName="company" autocomplete="organization" maxlength="160" />
          </app-form-field>
        }
        <app-form-field label="Phone" [for]="id + 'phone'" [required]="true" [control]="form.controls.phone">
          <input [id]="id + 'phone'" class="input" type="tel" formControlName="phone" autocomplete="tel" placeholder="+91" />
        </app-form-field>
        <app-form-field label="Email" [for]="id + 'email'" [required]="true" [control]="form.controls.email" [class.sm:col-span-2]="type() !== 'mice'">
          <input [id]="id + 'email'" class="input" type="email" formControlName="email" autocomplete="email" />
        </app-form-field>

        @if (form.controls.departureLocation.enabled) {
          <app-form-field [label]="type() === 'charter' ? 'Departure point' : 'Departing from'" [for]="id + 'from'" [required]="type() === 'charter'" [control]="form.controls.departureLocation">
            <input [id]="id + 'from'" class="input" formControlName="departureLocation" maxlength="160" placeholder="City" />
          </app-form-field>
        }
        @if (type() === 'charter') {
          <app-form-field label="Destination" [for]="id + 'to'" [control]="form.controls.destinationText">
            <input [id]="id + 'to'" class="input" formControlName="destinationText" maxlength="160" />
          </app-form-field>
        }
        @if (form.controls.travelDate.enabled) {
          <app-form-field label="Travel date" [for]="id + 'go'" [control]="form.controls.travelDate">
            <input [id]="id + 'go'" class="input" type="date" formControlName="travelDate" [min]="minDate" />
          </app-form-field>
        }
        @if (form.controls.returnDate.enabled) {
          <app-form-field label="Return date" [for]="id + 'back'" [control]="form.controls.returnDate">
            <input [id]="id + 'back'" class="input" type="date" formControlName="returnDate" [min]="form.controls.travelDate.value || minDate" />
          </app-form-field>
        }
        @if (form.controls.preferredDate.enabled) {
          <app-form-field label="Preferred date" [for]="id + 'on'" [control]="form.controls.preferredDate">
            <input [id]="id + 'on'" class="input" type="date" formControlName="preferredDate" [min]="minDate" />
          </app-form-field>
        }
        @if (form.controls.adults.enabled) {
          <app-form-field label="Adults" [for]="id + 'adults'" [control]="form.controls.adults">
            <input [id]="id + 'adults'" class="input" type="number" inputmode="numeric" min="1" max="500" formControlName="adults" />
          </app-form-field>
          <app-form-field label="Children" [for]="id + 'kids'" [control]="form.controls.children">
            <input [id]="id + 'kids'" class="input" type="number" inputmode="numeric" min="0" max="500" formControlName="children" />
          </app-form-field>
        }
        @if (form.controls.guestCount.enabled) {
          <app-form-field [label]="type() === 'charter' ? 'Passengers' : 'Number of people'" [for]="id + 'guests'" [required]="true" [control]="form.controls.guestCount">
            <input [id]="id + 'guests'" class="input" type="number" inputmode="numeric" min="1" formControlName="guestCount" />
          </app-form-field>
        }
        @if (form.controls.preferredLocation.enabled) {
          <app-form-field label="Preferred location" [for]="id + 'place'" [control]="form.controls.preferredLocation">
            <input [id]="id + 'place'" class="input" formControlName="preferredLocation" maxlength="160" />
          </app-form-field>
        }
        @if (form.controls.budgetRange.enabled) {
          <app-form-field label="Approximate budget" [for]="id + 'budget'" [control]="form.controls.budgetRange">
            <input [id]="id + 'budget'" class="input" formControlName="budgetRange" maxlength="60" placeholder="Optional" />
          </app-form-field>
        }

        <app-form-field [label]="type() === 'contact' ? 'Message' : 'Tell us what you need'" [for]="id + 'msg'" [required]="true" [control]="form.controls.message" class="sm:col-span-2">
          <textarea [id]="id + 'msg'" class="input" formControlName="message" maxlength="3000"></textarea>
        </app-form-field>

        <!-- Honeypot: hidden from people and assistive technology; only bots fill it. -->
        <div class="absolute -left-[9999px]" aria-hidden="true">
          <label>Website <input formControlName="website" tabindex="-1" autocomplete="off" /></label>
        </div>

        @if (error()) { <p class="border-l-2 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900 sm:col-span-2" role="alert">{{ error() }}</p> }

        <div class="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" class="btn-primary" [disabled]="sending()">
            @if (sending()) { <app-spinner /> } {{ submitLabel() }}
          </button>
          <p class="text-xs text-muted">We use these details only to answer your request. <a routerLink="/privacy-policy" class="underline underline-offset-2">Privacy policy</a></p>
        </div>
      </form>
    }
  `,
})
export class EnquiryFormComponent implements OnInit {
  readonly type = input.required<EnquiryType>();
  readonly productId = input<number>();
  readonly offeringId = input<number | null>(null);
  readonly offerings = input<Offering[]>([]);
  readonly destinationId = input<number | null>(null);

  private readonly engagement = inject(EngagementService);
  private readonly catalog = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly done = viewChild<ElementRef<HTMLElement>>('done');

  protected readonly id = `enq${nextId++}-`;
  protected readonly minDate = today();
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly reference = signal<string | null>(null);
  protected readonly destinations = signal<DestinationIndex[]>([]);
  protected readonly groups = computed(() => byCountry(this.destinations()));
  protected readonly submitLabel = computed(() => SUBMIT_LABEL[this.type()]);

  protected readonly form = inject(FormBuilder).group({
    destinationId: [null as number | null],
    offeringId: [null as number | null],
    department: ['general' as Department],
    subject: [''],
    name: ['', [Validators.required, Validators.minLength(2)]],
    company: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,30}$/)]],
    destinationText: [''],
    departureLocation: [''],
    travelDate: [''],
    returnDate: [''],
    preferredDate: [''],
    adults: [2 as number | null, [Validators.min(1), Validators.max(500)]],
    children: [0 as number | null, [Validators.min(0), Validators.max(500)]],
    guestCount: [null as number | null, [Validators.required, Validators.min(1), Validators.max(20000)]],
    preferredLocation: [''],
    budgetRange: [''],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(3000)]],
    website: [''],
  });

  ngOnInit(): void {
    this.configure();
    if (this.type() === 'custom') {
      this.catalog.destinationIndex().subscribe({ next: (list) => this.destinations.set(list), error: () => undefined });
    }
  }

  /** Enables only the questions that belong to this kind of enquiry. */
  private configure(): void {
    const type = this.type();
    const uses: Record<string, EnquiryType[]> = {
      destinationId: ['custom'],
      offeringId: ['event', 'mice', 'charter'],
      department: ['contact'],
      subject: ['contact'],
      company: ['mice'],
      destinationText: ['custom', 'charter'],
      departureLocation: ['package', 'custom', 'charter'],
      travelDate: ['package', 'custom', 'charter'],
      returnDate: ['custom', 'charter'],
      preferredDate: ['event', 'mice'],
      adults: ['package', 'custom'],
      children: ['package', 'custom'],
      guestCount: ['event', 'mice', 'charter'],
      preferredLocation: ['event', 'mice'],
      budgetRange: ['custom', 'event', 'mice', 'charter'],
    };
    for (const [name, types] of Object.entries(uses)) {
      const control = this.form.get(name)!;
      if (types.includes(type)) control.enable();
      else control.disable();
    }
    if (type === 'charter') this.form.controls.departureLocation.addValidators(Validators.required);
    const user = this.auth.user();
    this.form.patchValue({
      offeringId: this.offeringId(),
      destinationId: this.destinationId(),
      ...(user && !this.auth.isAdmin() ? { name: `${user.firstName} ${user.lastName}`, email: user.email, phone: user.phone ?? '' } : {}),
    });
  }

  protected submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please complete the highlighted fields.');
      return;
    }
    // Blank values are left out; disabled controls are not part of `value`.
    const values = Object.fromEntries(Object.entries(this.form.value).filter(([, value]) => value !== '' && value !== null));
    const payload = { ...values, type: this.type(), productId: this.productId() } as unknown as EnquiryPayload;
    this.sending.set(true);
    this.engagement
      .sendEnquiry(payload)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: ({ reference }) => {
          this.reference.set(reference);
          setTimeout(() => this.done()?.nativeElement.focus());
        },
        error: (error: ApiError) => {
          applyServerErrors(this.form, error);
          this.error.set(error.status === 429 ? 'Too many requests from this device. Please try again in a few minutes, or call us.' : error.message);
        },
      });
  }

  protected another(): void {
    this.reference.set(null);
    this.form.reset({ department: 'general', adults: 2, children: 0 });
    this.configure();
  }
}
