import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';
export interface Toast { id: number; type: ToastType; title: string; message?: string; }
export interface ConfirmState { title: string; message: string; confirmText?: string; cancelText?: string; tone?: 'danger' | 'primary'; resolve?: (v: boolean) => void; }

/** Lightweight UI service for toasts and confirmation dialogs. */
@Injectable({ providedIn: 'root' })
export class UiService {
  toasts = signal<Toast[]>([]);
  confirmState = signal<ConfirmState | null>(null);
  private seq = 1;

  /** Shows a toast notification. */
  show(type: ToastType, title: string, message?: string, ms = 3500) {
    const id = this.seq++;
    this.toasts.update((t) => [...t, { id, type, title, message }]);
    setTimeout(() => this.dismiss(id), ms);
  }
  success(title: string, message?: string) { this.show('success', title, message); }
  error(title: string, message?: string) { this.show('error', title, message, 4500); }
  warn(title: string, message?: string) { this.show('warning', title, message); }
  info(title: string, message?: string) { this.show('info', title, message); }
  dismiss(id: number) { this.toasts.update((t) => t.filter((x) => x.id !== id)); }

  /** Opens a confirmation modal and resolves with the user's choice. */
  confirm(title: string, message: string, confirmText = 'Confirm', cancelText = 'Cancel', tone: 'danger' | 'primary' = 'primary') {
    return new Promise<boolean>((resolve) => this.confirmState.set({ title, message, confirmText, cancelText, tone, resolve }));
  }
  /** Resolves and closes the confirmation modal. */
  closeConfirm(result: boolean) {
    const s = this.confirmState();
    if (s?.resolve) s.resolve(result);
    this.confirmState.set(null);
  }
}
