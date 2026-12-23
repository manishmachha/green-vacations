import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const TOAST_DURATION_MS = 4500;

/** App-wide toast notifications; rendered by `ToastContainerComponent`. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }

  private show(kind: ToastKind, message: string): void {
    // Identical messages replace each other instead of piling up (e.g. repeated network errors).
    const id = this.nextId++;
    this.toasts.update((list) => [...list.filter((toast) => toast.message !== message), { id, kind, message }].slice(-4));
    setTimeout(() => this.dismiss(id), TOAST_DURATION_MS);
  }
}
