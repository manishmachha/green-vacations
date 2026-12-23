import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, inject, input, viewChild } from '@angular/core';
import { ParticleField, reducedMotion } from './particles';

/** Decorative fall of marigold petals behind content. Pauses off screen and respects reduced motion. */
@Component({
  selector: 'app-petals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none absolute inset-0 block', 'aria-hidden': 'true' },
  template: `<canvas #canvas class="size-full"></canvas>`,
})
export class PetalsComponent implements AfterViewInit, OnDestroy {
  readonly density = input(26);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private field?: ParticleField;
  private observer?: IntersectionObserver;
  private cleanup: (() => void)[] = [];

  ngAfterViewInit(): void {
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') return;
    this.zone.runOutsideAngular(() => {
      const field = (this.field = new ParticleField(this.canvas().nativeElement));
      const parent = this.host.nativeElement.parentElement!;
      const move = (event: PointerEvent) => {
        const box = this.host.nativeElement.getBoundingClientRect();
        field.point({ x: event.clientX - box.left, y: event.clientY - box.top });
      };
      const leave = () => field.point(null);
      const resize = () => field.resize();
      parent.addEventListener('pointermove', move, { passive: true });
      parent.addEventListener('pointerleave', leave);
      window.addEventListener('resize', resize, { passive: true });
      this.cleanup = [
        () => parent.removeEventListener('pointermove', move),
        () => parent.removeEventListener('pointerleave', leave),
        () => window.removeEventListener('resize', resize),
      ];
      this.observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          field.resize();
          field.drift(window.innerWidth < 640 ? Math.round(this.density() / 2) : this.density());
        } else field.stop();
      });
      this.observer.observe(this.host.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.field?.stop();
    this.cleanup.forEach((undo) => undo());
  }
}
