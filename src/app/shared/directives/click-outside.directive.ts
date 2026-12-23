import { Directive, ElementRef, HostListener, inject, output } from '@angular/core';

/** Emits when the user clicks or taps anywhere outside the host element (dropdowns, popovers). */
@Directive({ selector: '[appClickOutside]' })
export class ClickOutsideDirective {
  readonly clickOutside = output<void>({ alias: 'appClickOutside' });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  @HostListener('document:pointerdown', ['$event'])
  protected onPointerDown(event: Event): void {
    if (!this.element.nativeElement.contains(event.target as Node)) {
      this.clickOutside.emit();
    }
  }
}
