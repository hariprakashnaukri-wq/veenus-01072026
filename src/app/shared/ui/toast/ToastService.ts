// toast.service.ts
import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toastSubject = new Subject<Toast>();
  public toasts$ = this.toastSubject.asObservable();

  private generateId(): string {
    return `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private showToast(type: ToastType, message: string, duration: number = 4000): void {
    const toast: Toast = {
      id: this.generateId(),
      type,
      message,
      duration
    };
    this.toastSubject.next(toast);
  }

  success(message: string, duration?: number): void {
    console.log("toast called.");
    this.showToast('success', message, duration);
  }

  error(message: string, duration?: number): void {
      console.log("toast called.");
    this.showToast('error', message, duration);
  }

  warning(message: string, duration?: number): void {
      console.log("toast called.");
    this.showToast('warning', message, duration);
  }

  info(message: string, duration?: number): void {
      console.log("toast called.");
    this.showToast('info', message, duration);
  }
}
