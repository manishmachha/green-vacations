import { Injectable, computed, signal } from '@angular/core';

/** Lets a page with a photographic hero ask the site header to sit transparently over it. */
@Injectable({ providedIn: 'root' })
export class HeaderService {
  private readonly heroes = signal(0);
  readonly overlay = computed(() => this.heroes() > 0);

  register(): () => void {
    this.heroes.update((count) => count + 1);
    return () => this.heroes.update((count) => Math.max(0, count - 1));
  }
}
