import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, model, viewChild } from '@angular/core';
import { IconComponent } from './icon.component';

export interface LightboxItem {
  url: string;
  alt: string;
  caption?: string | null;
  /** Photographer and licence, for pictures that require naming them. */
  credit?: string | null;
  creditUrl?: string | null;
}

/**
 * Full-screen photo viewer. Built on <dialog>, so focus is trapped and Escape closes it.
 * Set `index` to open at a photo and null to close.
 */
@Component({
  selector: 'app-lightbox',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="m-0 h-dvh max-h-none w-screen max-w-none bg-brand-900/97 p-0 text-white backdrop:bg-black/70"
            aria-label="Photo viewer" (close)="index.set(null)" (keydown)="onKey($event)">
      @if (current(); as item) {
        <div class="flex h-full flex-col" (pointerdown)="start = $event.clientX" (pointerup)="swipe($event)">
          <div class="flex items-center justify-between px-4 py-3">
            <p class="text-sm text-white/80" aria-live="polite">{{ (index() ?? 0) + 1 }} of {{ items().length }}</p>
            <button type="button" class="btn-icon !text-white hover:bg-white/10" aria-label="Close" (click)="index.set(null)"><app-icon name="close" class="size-6" /></button>
          </div>
          <div class="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
            <img [src]="item.url" [alt]="item.alt" class="max-h-full max-w-full animate-fade-in bg-transparent object-contain select-none" draggable="false" />
            @if (items().length > 1) {
              <button type="button" class="btn-icon absolute left-1 bg-brand-900/60 !text-white sm:left-3" aria-label="Previous photo" (click)="move(-1)"><app-icon name="chevron-left" class="size-6" /></button>
              <button type="button" class="btn-icon absolute right-1 bg-brand-900/60 !text-white sm:right-3" aria-label="Next photo" (click)="move(1)"><app-icon name="chevron-right" class="size-6" /></button>
            }
          </div>
          <div class="min-h-14 px-4 py-4 text-center">
            <p class="text-sm text-white/85">{{ item.caption }}</p>
            @if (item.credit) {
              <p class="mt-1 text-xs text-white/55">
                Photo:
                @if (item.creditUrl) { <a [href]="item.creditUrl" target="_blank" rel="noopener" class="underline">{{ item.credit }}</a> } @else { {{ item.credit }} }
              </p>
            }
          </div>
        </div>
      }
    </dialog>
  `,
})
export class LightboxComponent {
  readonly items = input.required<LightboxItem[]>();
  readonly index = model<number | null>(null);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly current = computed(() => (this.index() === null ? null : (this.items()[this.index()!] ?? null)));
  protected start = 0;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      const open = this.current() !== null;
      if (open && !dialog.open) dialog.showModal();
      if (!open && dialog.open) dialog.close();
      document.documentElement.style.overflow = open ? 'hidden' : '';
    });
  }

  protected move(step: number): void {
    const count = this.items().length;
    this.index.update((i) => (i === null ? null : (i + step + count) % count));
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') this.move(1);
    if (event.key === 'ArrowLeft') this.move(-1);
  }

  protected swipe(event: PointerEvent): void {
    const distance = event.clientX - this.start;
    if (event.pointerType !== 'mouse' && Math.abs(distance) > 50) this.move(distance < 0 ? 1 : -1);
  }
}
