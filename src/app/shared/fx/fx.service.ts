import { Injectable, signal } from '@angular/core';
import { EffectKind } from './particles';

/** Lets any part of the site set off a celebration; the overlay in the public layout draws it. */
@Injectable({ providedIn: 'root' })
export class FxService {
  readonly burst = signal<{ kind: EffectKind; id: number } | null>(null);
  /** Changes each time the auto-rickshaw should drive across the screen. */
  readonly rickshaw = signal(0);

  celebrate(kind: EffectKind): void {
    this.burst.update((last) => ({ kind, id: (last?.id ?? 0) + 1 }));
  }

  drive(): void {
    this.rickshaw.update((n) => n + 1);
  }
}
