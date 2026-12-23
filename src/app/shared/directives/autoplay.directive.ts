import { AfterViewInit, Directive, ElementRef, OnDestroy, inject, input } from '@angular/core';

/**
 * Plays a muted, looping video only while it is visible. Stays still for reduced-motion and
 * data-saver visitors, who see the first frame.
 */
@Directive({ selector: 'video[appAutoplay]', host: { muted: '', loop: '', playsinline: '', preload: 'metadata' } })
export class AutoplayDirective implements AfterViewInit, OnDestroy {
  /** Set to false to hold the video, for example on an inactive slide. */
  readonly appAutoplay = input<boolean | ''>(true);
  private readonly video = inject<ElementRef<HTMLVideoElement>>(ElementRef).nativeElement;
  private observer?: IntersectionObserver;
  private visible = false;

  ngAfterViewInit(): void {
    this.video.muted = true;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.sync();
    });
    this.observer.observe(this.video);
  }

  ngOnChanges(): void {
    this.sync();
  }

  private sync(): void {
    if (!this.observer) return;
    if (this.visible && this.appAutoplay() !== false) void this.video.play().catch(() => undefined);
    else this.video.pause();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
