import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { FxService } from './fx.service';
import { ParticleField, reducedMotion } from './particles';

const KONAMI = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a';

/**
 * Full-screen effects and the site's hidden surprises: type "holi", "diwali" or "namaste", enter the
 * Konami code, or tap the logo five times quickly.
 */
@Component({
  selector: 'app-celebration-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas #canvas class="pointer-events-none fixed inset-0 z-[70] size-full" aria-hidden="true"></canvas>
    @if (driving(); as run) {
      @for (id of [run]; track id) {
        <div class="pointer-events-none fixed bottom-2 left-0 z-[70] animate-[drive_6s_linear_forwards]" aria-hidden="true" (animationend)="driving.set(0)">
          <svg width="150" height="112" viewBox="0 0 150 112">
            <path d="M18 74V46c0-20 14-34 40-34h24c22 0 34 14 40 34l14 8c6 3 8 8 8 14v10H18Z" fill="#ffb02e" />
            <path d="M28 12h58c6 0 6-8 0-8H34c-6 0-12 8-6 8Z" fill="#15211e" />
            <path d="M34 44c2-13 10-21 24-21h6v26H34Zm38-21h10c14 0 22 8 27 26H72Z" fill="#e6f4f1" />
            <path d="M18 60h124v8H18Z" fill="#17493f" />
            <circle cx="42" cy="86" r="17" fill="#15211e" /><circle cx="42" cy="86" r="7" fill="#d4b479" />
            <circle cx="120" cy="86" r="17" fill="#15211e" /><circle cx="120" cy="86" r="7" fill="#d4b479" />
            <circle cx="143" cy="64" r="4" fill="#fff3c4" />
          </svg>
        </div>
      }
    }
  `,
})
export class CelebrationOverlayComponent {
  private readonly fx = inject(FxService);
  private readonly toast = inject(ToastService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private field?: ParticleField;
  protected readonly driving = signal(0);

  constructor() {
    effect(() => {
      const burst = this.fx.burst();
      if (!burst || reducedMotion()) return;
      untracked(() => {
        this.field ??= new ParticleField(this.canvas().nativeElement);
        this.field.resize();
        this.field.burst(burst.kind);
      });
    });
    effect(() => {
      const run = this.fx.rickshaw();
      if (run && !reducedMotion()) untracked(() => this.driving.set(run));
    });

    const keys: string[] = [];
    let typed = '';
    let taps: number[] = [];
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      keys.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
      if (keys.length > 10) keys.shift();
      if (keys.join(',') === KONAMI) this.secret('fireworks', 'You found the secret code. Happy travels!');
      if (event.key.length !== 1) return;
      typed = (typed + event.key.toLowerCase()).slice(-8);
      if (typed.endsWith('holi')) this.secret('holi', 'Holi hai! Where shall we splash off to?');
      else if (typed.endsWith('diwali')) this.secret('fireworks', 'Shubh Deepavali! A festive getaway, perhaps?');
      else if (typed.endsWith('namaste')) this.secret('petals', 'Namaste! Welcome, with flowers.');
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('app-brand')) return;
      const now = Date.now();
      taps = [...taps.filter((at) => now - at < 2500), now];
      if (taps.length === 5) {
        taps = [];
        this.fx.drive();
        this.toast.success('Auto! Where to, saab?');
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      this.field?.stop();
    });
  }

  private secret(kind: 'petals' | 'fireworks' | 'holi', message: string): void {
    this.fx.celebrate(kind);
    this.toast.success(message);
  }
}
