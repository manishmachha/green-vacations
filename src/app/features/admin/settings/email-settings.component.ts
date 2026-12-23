import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api.models';
import { AdminEmailSettingsService, EmailGroup, EmailSettings } from '../../../core/services/email-settings.service';
import { PageHeaderComponent } from '../../../shared/components/display.components';
import { ErrorStateComponent, SkeletonComponent, SpinnerComponent } from '../../../shared/components/feedback.components';
import { IconComponent } from '../../../shared/components/icon.component';
import { ToastService } from '../../../shared/services/toast.service';

/** On/off switches for every email the app sends. Each change is saved as soon as it is made. */
@Component({
  selector: 'app-email-settings',
  imports: [PageHeaderComponent, IconComponent, SkeletonComponent, SpinnerComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Email notifications" subtitle="Choose which emails you receive and which ones customers get. Changes save immediately.">
      <button type="button" class="btn-secondary btn-sm" [disabled]="testing() || !data()?.sendingEnabled" (click)="sendTest()">
        @if (testing()) { <app-spinner /> } @else { <app-icon name="mail" class="size-4" /> } Send test email
      </button>
    </app-page-header>

    @if (loadError(); as err) {
      <app-error-state [message]="err.message" (retry)="load()" />
    } @else if (!data()) {
      <app-skeleton class="h-96 w-full " />
    } @else if (data(); as settings) {
      @if (!settings.sendingEnabled) {
        <p class="mb-5 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">Email sending is not set up on the server, so nothing is sent yet. Your choices are still saved.</p>
      }
      <!-- Columns rather than a grid, so cards of different heights stack without gaps. -->
      <div class="gap-5 xl:columns-2">
        @for (group of settings.groups; track group.id) {
          <section class="card mb-5 break-inside-avoid p-5 sm:p-6" [attr.aria-labelledby]="'group-' + group.id">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="font-sans text-lg font-semibold" [id]="'group-' + group.id">{{ group.title }}</h2>
                <p class="mt-0.5 text-sm text-muted">{{ group.description }} @if (group.id !== 'customer') { <span class="font-medium text-slate-700">{{ settings.recipient }}</span> }</p>
              </div>
              <button type="button" class="btn-ghost btn-sm shrink-0 whitespace-nowrap" [disabled]="saving()" (click)="setGroup(group, !allOn(group))">{{ allOn(group) ? 'Turn all off' : 'Turn all on' }}</button>
            </div>
            <ul class="mt-3 divide-y divide-line">
              @for (item of group.items; track item.key) {
                <li>
                  <label class="flex cursor-pointer items-center justify-between gap-4 py-3.5" [for]="'email-' + item.key">
                    <span>
                      <span class="block font-medium">{{ item.label }}</span>
                      <span class="mt-0.5 block text-sm text-muted">{{ item.description }}</span>
                    </span>
                    <span class="relative shrink-0">
                      <input [id]="'email-' + item.key" type="checkbox" role="switch" class="peer sr-only" [checked]="item.enabled" [disabled]="saving()" (change)="toggle(item.key, $any($event.target).checked)" />
                      <span class="block h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-600/30"></span>
                      <span class="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5"></span>
                    </span>
                  </label>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    }
  `,
})
export class EmailSettingsComponent {
  private readonly api = inject(AdminEmailSettingsService);
  private readonly toast = inject(ToastService);

  protected readonly data = signal<EmailSettings | null>(null);
  protected readonly loadError = signal<ApiError | null>(null);
  protected readonly saving = signal(false);
  protected readonly testing = signal(false);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.api.get().subscribe({
      next: (settings) => this.data.set(settings),
      error: (error: ApiError) => this.loadError.set(error),
    });
  }

  protected allOn(group: EmailGroup): boolean {
    return group.items.every((item) => item.enabled);
  }

  protected toggle(key: string, enabled: boolean): void {
    this.save({ [key]: enabled });
  }

  protected setGroup(group: EmailGroup, enabled: boolean): void {
    this.save(Object.fromEntries(group.items.map((item) => [item.key, enabled])));
  }

  protected sendTest(): void {
    this.testing.set(true);
    this.api
      .sendTest()
      .pipe(finalize(() => this.testing.set(false)))
      .subscribe({
        next: (result) => (result.sent ? this.toast.success(`Test email sent to ${this.data()?.recipient}.`) : this.toast.error(result.error ?? result.reason ?? 'The test email could not be sent.')),
        error: (error: ApiError) => this.toast.error(error.message),
      });
  }

  private save(changes: Record<string, boolean>): void {
    const before = this.data();
    if (!before) return;
    // Show the new position straight away; put it back if the server rejects it.
    this.data.set({ ...before, groups: before.groups.map((g) => ({ ...g, items: g.items.map((i) => (i.key in changes ? { ...i, enabled: changes[i.key] } : i)) })) });
    this.saving.set(true);
    this.api
      .save(changes)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (settings) => {
          this.data.set(settings);
          this.toast.success('Email settings saved.');
        },
        error: (error: ApiError) => {
          this.data.set(before);
          this.toast.error(error.message);
        },
      });
  }
}
