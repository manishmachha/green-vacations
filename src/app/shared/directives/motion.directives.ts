import { AfterViewInit, Directive, ElementRef, NgZone, OnDestroy, OnInit, effect, inject, input, untracked } from '@angular/core';

/**
 * Fades and lifts an element into place the first time it scrolls into view.
 * Use as a host directive on cards and section headers; staggering is handled in CSS.
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class RevealDirective implements OnInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node = this.element.nativeElement;
    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-visible');
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.classList.add('is-visible');
          this.observer?.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    this.observer.observe(node);
    // Safety net: anything already on screen after a moment is shown even if the observer was throttled.
    this.fallback = setTimeout(() => {
      const box = node.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) node.classList.add('is-visible');
    }, 1600);
  }

  private fallback?: ReturnType<typeof setTimeout>;

  ngOnDestroy(): void {
    this.observer?.disconnect();
    clearTimeout(this.fallback);
  }
}

/** Subtle 3D tilt that follows the pointer. Disabled on touch screens and for reduced motion. */
@Directive({
  selector: '[appTilt]',
  host: { class: 'tilt', '(pointermove)': 'onMove($event)', '(pointerleave)': 'reset()' },
})
export class TiltDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly maxTilt = input(5);
  private readonly enabled =
    typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;

  protected onMove(event: PointerEvent): void {
    if (!this.enabled) return;
    const node = this.element.nativeElement;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    node.style.setProperty('--tilt-x', `${(-y * this.maxTilt()).toFixed(2)}deg`);
    node.style.setProperty('--tilt-y', `${(x * this.maxTilt()).toFixed(2)}deg`);
  }

  protected reset(): void {
    const node = this.element.nativeElement;
    node.style.setProperty('--tilt-x', '0deg');
    node.style.setProperty('--tilt-y', '0deg');
  }
}

/**
 * Counts a number up from zero once it becomes visible. If the value changes later (for example when data
 * arrives after the first render) it counts on from where it is, so the figure never stays stuck at zero.
 */
@Directive({ selector: '[appCountUp]' })
export class CountUpDirective implements OnInit, OnDestroy {
  readonly appCountUp = input.required<number>();
  readonly countDecimals = input(0);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;
  private visible = false;
  private instant = false;
  private shown = 0;
  private frame = 0;

  constructor() {
    effect(() => {
      const target = this.appCountUp();
      untracked(() => {
        if (this.visible) this.run(target);
        else if (this.instant) this.render(target);
      });
    });
  }

  ngOnInit(): void {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof IntersectionObserver === 'undefined' || reduce) {
      this.instant = true;
      this.render(this.appCountUp());
      return;
    }
    this.render(0);
    this.observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.visible = true;
        this.run(this.appCountUp());
        this.observer?.disconnect();
      }
    });
    this.observer.observe(this.element.nativeElement);
  }

  private render(value: number): void {
    this.shown = value;
    this.element.nativeElement.textContent = value.toFixed(this.countDecimals());
  }

  private run(target: number): void {
    cancelAnimationFrame(this.frame);
    const from = this.shown;
    const start = performance.now();
    const duration = 1400;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      this.render(from + (target - from) * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
  }
}

/** Soft light that follows the pointer over a card. Pair with the `spotlight` class from styles.css. */
@Directive({ selector: '[appSpotlight]', host: { class: 'spotlight', '(pointermove)': 'onMove($event)' } })
export class SpotlightDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  protected onMove(event: PointerEvent): void {
    const node = this.element.nativeElement;
    const box = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${event.clientX - box.left}px`);
    node.style.setProperty('--my', `${event.clientY - box.top}px`);
  }
}

/** Moves an element slower or faster than the page scroll for a sense of depth. Skipped for reduced motion. */
@Directive({ selector: '[appParallax]' })
export class ParallaxDirective implements AfterViewInit, OnDestroy {
  /** Fraction of the scroll distance to offset by; negative values move against the scroll. */
  readonly appParallax = input(0.15);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private frame = 0;
  private readonly onScroll = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const node = this.element.nativeElement;
      const box = node.parentElement?.getBoundingClientRect() ?? node.getBoundingClientRect();
      if (box.bottom < -200 || box.top > window.innerHeight + 200) return;
      const centre = box.top + box.height / 2 - window.innerHeight / 2;
      node.style.transform = `translate3d(0, ${(centre * this.appParallax()).toFixed(1)}px, 0)`;
    });
  };

  ngAfterViewInit(): void {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', this.onScroll, { passive: true }));
    this.onScroll();
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    cancelAnimationFrame(this.frame);
  }
}

/**
 * Keeps a card grid free of holes: when the last row is only partly filled, the final card stretches
 * across the empty cells. Works for any column count because it reads the grid's real track count.
 * Cards that adapt to their width (see ProductCardComponent) switch to a wide layout when stretched.
 */
@Directive({ selector: '[appFillGrid]' })
export class FillGridDirective implements AfterViewInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private stretched?: HTMLElement;

  ngAfterViewInit(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const host = this.element.nativeElement;
    this.resizeObserver = new ResizeObserver(() => this.fill());
    this.resizeObserver.observe(host);
    this.mutationObserver = new MutationObserver(() => this.fill());
    this.mutationObserver.observe(host, { childList: true });
    this.fill();
  }

  private fill(): void {
    const host = this.element.nativeElement;
    const children = Array.from(host.children) as HTMLElement[];
    const columns = getComputedStyle(host).gridTemplateColumns.split(' ').filter(Boolean).length;
    const last = children[children.length - 1];
    if (this.stretched && this.stretched !== last) {
      this.stretched.style.gridColumn = '';
      this.stretched = undefined;
    }
    if (!last) return;
    const remainder = columns > 1 ? children.length % columns : 0;
    const wanted = remainder === 0 ? '' : `span ${columns - remainder + 1}`;
    if (last.style.gridColumn !== wanted) last.style.gridColumn = wanted;
    this.stretched = remainder === 0 ? undefined : last;
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
  }
}
