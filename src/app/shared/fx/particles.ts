/** A tiny 2D particle engine for the festive canvas effects. No dependencies. */
export type EffectKind = 'petals' | 'fireworks' | 'holi';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  angle: number;
  color: string;
  life: number;
  fade: number;
  shape: 'petal' | 'spark' | 'puff';
}

const PETALS = ['#ffb02e', '#f59700', '#ff7a1a', '#e8437f', '#ffd166'];
const SPARKS = ['#ffd166', '#ff5da2', '#5eead4', '#ffb02e', '#c4b5fd', '#fff3c4'];
const POWDER = ['#ff2e88', '#ffcc00', '#19c37d', '#2e86ff', '#a855f7', '#ff7a1a'];
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (min: number, max: number) => min + Math.random() * (max - min);

export class ParticleField {
  private particles: Particle[] = [];
  private frame = 0;
  private width = 0;
  private height = 0;
  private ambient = 0;
  private last = 0;
  private pointer: { x: number; y: number } | null = null;
  private readonly context: CanvasRenderingContext2D | null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d');
    this.resize();
  }

  resize(): void {
    const box = this.canvas.getBoundingClientRect();
    const scale = Math.min(2, window.devicePixelRatio || 1);
    this.width = box.width;
    this.height = box.height;
    this.canvas.width = Math.round(box.width * scale);
    this.canvas.height = Math.round(box.height * scale);
    this.context?.setTransform(scale, 0, 0, scale, 0, 0);
  }

  /** Petals drift away from the pointer. */
  point(position: { x: number; y: number } | null): void {
    this.pointer = position;
  }

  /** Keeps a gentle fall of petals going; 0 turns it off. */
  drift(count: number): void {
    this.ambient = count;
    while (this.particles.length < count) this.particles.push(this.petal(between(0, this.height)));
    this.start();
  }

  burst(kind: EffectKind): void {
    if (kind === 'petals') {
      for (let i = 0; i < 140; i++) this.particles.push({ ...this.petal(between(-this.height * 0.8, 0)), life: 1, fade: 0.0016, vy: between(1.6, 3.4) });
    } else {
      const bursts = kind === 'fireworks' ? 7 : 9;
      for (let b = 0; b < bursts; b++) {
        const cx = between(this.width * 0.1, this.width * 0.9);
        const cy = between(this.height * 0.12, this.height * 0.65);
        const color = pick(kind === 'fireworks' ? SPARKS : POWDER);
        setTimeout(() => {
          for (let i = 0; i < (kind === 'fireworks' ? 70 : 46); i++) {
            const angle = between(0, Math.PI * 2);
            const speed = kind === 'fireworks' ? between(1.5, 6.5) : between(0.4, 4);
            this.particles.push({
              x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle: 0, spin: 0, color,
              size: kind === 'fireworks' ? between(1.5, 3) : between(8, 28), life: 1,
              fade: kind === 'fireworks' ? between(0.01, 0.018) : between(0.008, 0.012), shape: kind === 'fireworks' ? 'spark' : 'puff',
            });
          }
          this.start();
        }, b * 260);
      }
    }
    this.start();
  }

  start(): void {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.last = 0;
  }

  private petal(y: number): Particle {
    return {
      x: between(0, this.width), y, vx: between(-0.4, 0.4), vy: between(0.35, 1.1), size: between(4, 9), spin: between(-0.03, 0.03),
      angle: between(0, Math.PI * 2), color: pick(PETALS), life: 1, fade: 0, shape: 'petal',
    };
  }

  private readonly tick = (now: number) => {
    const context = this.context;
    if (!context) return;
    const step = Math.min(3, this.last ? (now - this.last) / 16.7 : 1);
    this.last = now;
    context.clearRect(0, 0, this.width, this.height);

    for (const p of this.particles) {
      if (p.shape === 'petal') {
        p.x += (p.vx + Math.sin((now / 900 + p.size) % (Math.PI * 2)) * 0.35) * step;
        if (this.pointer) {
          const dx = p.x - this.pointer.x;
          const dy = p.y - this.pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 90 && distance > 0) {
            p.x += (dx / distance) * 3 * step;
            p.y += (dy / distance) * 3 * step;
          }
        }
        if (p.fade === 0 && p.y > this.height + 12) Object.assign(p, this.petal(-12));
      } else {
        p.x += p.vx * step;
        p.vx *= 0.97;
        p.vy = p.vy * 0.97 + (p.shape === 'spark' ? 0.055 : 0.012);
      }
      p.y += p.vy * step;
      p.angle += p.spin * step;
      p.life -= p.fade * step;

      context.save();
      context.globalAlpha = Math.max(0, p.shape === 'puff' ? p.life * 0.55 : p.life);
      context.fillStyle = p.color;
      context.translate(p.x, p.y);
      context.rotate(p.angle);
      context.beginPath();
      if (p.shape === 'petal') context.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      else context.arc(0, 0, p.shape === 'puff' ? p.size * (1.6 - p.life) + 2 : p.size, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    this.particles = this.particles.filter((p) => p.life > 0 && p.y < this.height + 40);
    if (this.particles.length || this.ambient) this.frame = requestAnimationFrame(this.tick);
    else {
      context.clearRect(0, 0, this.width, this.height);
      this.frame = 0;
      this.last = 0;
    }
  };
}

export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
