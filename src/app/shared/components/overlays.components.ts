import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmService } from '../services/confirm.service';
import { ToastService } from '../services/toast.service';
import { IconComponent } from './icon.component';
import { ModalComponent } from './modal.component';

/** Renders the dialog requested through `ConfirmService.confirm()`. Mounted once in the app shell. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let request = confirm.pending();
    <app-modal [open]="request !== null" [title]="request?.title ?? ''" size="sm" (closed)="confirm.answer(false)">
      <p class="text-sm leading-relaxed text-slate-600">{{ request?.message }}</p>
      <div modal-footer class="contents">
        <button type="button" class="btn-secondary" (click)="confirm.answer(false)">Cancel</button>
        <button type="button" [class]="request?.danger ? 'btn-danger' : 'btn-primary'" (click)="confirm.answer(true)">
          {{ request?.confirmLabel ?? 'Confirm' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}

/** Stack of transient notifications in the bottom-right corner. */
@Component({
  selector: 'app-toast-container',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="pointer-events-auto flex w-full max-w-sm animate-slide-up items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lift"
             [class.border-brand-200]="toast.kind === 'success'" [class.border-red-200]="toast.kind === 'error'" [class.border-line]="toast.kind === 'info'"
             role="status">
          <app-icon class="mt-0.5 size-5"
                    [name]="toast.kind === 'success' ? 'check-circle' : toast.kind === 'error' ? 'x-circle' : 'sparkles'"
                    [class.text-brand-600]="toast.kind === 'success'" [class.text-red-600]="toast.kind === 'error'" [class.text-slate-500]="toast.kind === 'info'" />
          <p class="flex-1 text-sm text-slate-800">{{ toast.message }}</p>
          <button type="button" class="-m-1 rounded p-1 text-slate-400 hover:text-slate-700" aria-label="Dismiss" (click)="toasts.dismiss(toast.id)">
            <app-icon name="close" class="size-4" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
