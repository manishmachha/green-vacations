import { ChangeDetectionStrategy, Component, ElementRef, HostListener, effect, inject, input, output, viewChild } from '@angular/core';
import { IconComponent } from './icon.component';

/**
 * Accessible modal dialog. The parent owns the `open` flag and listens to `closed`.
 * Content goes in the default slot; buttons go in `<div modal-footer>`.
 */
@Component({
  selector: 'app-modal',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="presentation">
        <div class="absolute inset-0 animate-fade-in bg-slate-900/50 backdrop-blur-[2px]" (click)="requestClose()"></div>
        <div #panel tabindex="-1" role="dialog" aria-modal="true" [attr.aria-label]="title()"
             class="relative flex max-h-[92dvh] w-full animate-slide-up flex-col bg-white shadow-lift focus:outline-none sm:animate-pop-in "
             [class]="widthClass()">
          <header class="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 class="font-sans text-lg font-semibold">{{ title() }}</h2>
              @if (subtitle()) { <p class="mt-0.5 text-sm text-muted">{{ subtitle() }}</p> }
            </div>
            <button type="button" class="btn-icon -mr-2 -mt-1" aria-label="Close dialog" (click)="requestClose()">
              <app-icon name="close" />
            </button>
          </header>
          <div class="overflow-y-auto px-5 py-5 sm:px-6"><ng-content /></div>
          <footer class="flex flex-col-reverse gap-2 border-t border-line bg-slate-50/70 px-5 py-4 empty:hidden sm:flex-row sm:justify-end sm:rounded-b-2xl sm:px-6">
            <ng-content select="[modal-footer]" />
          </footer>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  /** Set false while a save is running so the dialog cannot be dismissed. */
  readonly dismissible = input(true);
  readonly closed = output<void>();

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly host = inject(ElementRef);

  protected widthClass(): string {
    return { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' }[this.size()];
  }

  constructor() {
    effect(() => {
      // Lock page scroll while open and move focus into the dialog.
      const isOpen = this.open();
      document.body.style.overflow = isOpen ? 'hidden' : '';
      if (isOpen) queueMicrotask(() => this.panel()?.nativeElement.focus());
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.requestClose();
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }
}
