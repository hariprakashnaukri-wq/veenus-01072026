// toast.component.ts
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Toast } from '../ToastService';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('slideIn', [
      transition(':enter', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('300ms ease-out', style({ transform: 'translateX(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ transform: 'translateX(100%)', opacity: 0 }))
      ])
    ])
  ],
  template: `
    <div
      *ngIf="isVisible"
      [@slideIn]
      [class]="getToastClasses()"
      class="relative flex items-center gap-3 px-4 py-2 mb-3 rounded-xl max-w-md w-full transform transition-all duration-300 ease-out hover:scale-105 hover:shadow-xl"
      [style.animation]="isVisible ? 'slideIn 0.3s ease-out' : 'slideOut 0.3s ease-in'">

      <!-- Progress bar -->
      <div
        *ngIf="toast.duration && toast.duration > 0"
        class="absolute bottom-0 left-0 right-0 h-1 bg-black/10 rounded-b-xl overflow-hidden">
        <div
          [class]="getProgressColor()"
          class="h-full"
          [style.width.%]="progress"
          [style.transition]="transitionDuration">
        </div>
      </div>

      <!-- Icon -->
      <div class="shrink-0">
        <!-- Success Icon -->
        <svg *ngIf="toast.type === 'success'"
             class="h-5 w-5 text-green-400"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor"
             stroke-width="2">
          <path stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>

        <!-- Error Icon -->
        <svg *ngIf="toast.type === 'error'"
             class="h-5 w-5 text-red-400"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor"
             stroke-width="2">
          <path stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>

        <!-- Warning Icon -->
        <svg *ngIf="toast.type === 'warning'"
             class="h-5 w-5 text-yellow-400"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor"
             stroke-width="2">
          <path stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>

        <!-- Info Icon -->
        <svg *ngIf="toast.type === 'info'"
             class="h-5 w-5 text-blue-400"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor"
             stroke-width="2">
          <path stroke-linecap="round"
                stroke-linejoin="round"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>

      <!-- Message -->
      <div class="flex-1 min-w-0 ">
        <p class="text-sm font-medium leading-relaxed pr-2">{{ toast.message }}</p>
      </div>

      <!-- Close button -->
      <button
        (click)="handleClose()"
        class="shrink-0 p-1 text-current opacity-60 hover:opacity-100 transition-all duration-200 rounded-lg hover:bg-black/10">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  `,
  styles: [`
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }

    :host {
      display: block;
    }

    /* Exact replica of React version backdrop blur and colors */
    .toast-success {
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      background: rgba(240, 253, 244, 0.9);
      border: 1px solid rgba(187, 247, 208, 0.5);
      color: rgb(22, 101, 52);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }

    .toast-error {
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      background: rgba(254, 242, 242, 0.9);
      border: 1px solid rgba(254, 202, 202, 0.5);
      color: rgb(153, 27, 27);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }

    .toast-warning {
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      background: rgba(255, 251, 235, 0.9);
      border: 1px solid rgba(254, 240, 138, 0.5);
      color: rgb(146, 64, 14);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }

    .toast-info {
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      background: rgba(239, 246, 255, 0.9);
      border: 1px solid rgba(191, 219, 254, 0.5);
      color: rgb(30, 64, 175);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }
  `]
})
export class ToastComponent implements OnInit, OnDestroy {
  @Input() toast!: Toast;
  @Output() close = new EventEmitter<string>();

  isVisible = true;
  progress = 100;
  transitionDuration: string = 'none';
  private timeoutId?: any;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    if (this.toast.duration && this.toast.duration > 0) {
      this.startProgressTimer();
    }
  }

  ngOnDestroy() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
  }

  private startProgressTimer() {
    if (!this.toast.duration) return;

    // Enable transition and start animation after current change detection cycle
    setTimeout(() => {
      this.transitionDuration = `width ${this.toast.duration}ms linear`;
      this.cdr.detectChanges();

      setTimeout(() => {
        this.progress = 0;
        this.cdr.detectChanges();
      }, 10);
    }, 0);

    this.timeoutId = setTimeout(() => {
      this.isVisible = false;
      setTimeout(() => this.close.emit(this.toast.id), 300);
    }, this.toast.duration);
  }

  getToastClasses(): string {
    const baseStyles = 'backdrop-blur-lg border shadow-2xl';
    switch (this.toast.type) {
      case 'success':
        return `${baseStyles} toast-success`;
      case 'error':
        return `${baseStyles} toast-error`;
      case 'warning':
        return `${baseStyles} toast-warning`;
      case 'info':
        return `${baseStyles} toast-info`;
      default:
        return `${baseStyles} bg-gray-50/90 border-gray-200/50 text-gray-800`;
    }
  }

  getProgressColor(): string {
    switch (this.toast.type) {
      case 'success':
        return 'bg-green-400';
      case 'error':
        return 'bg-red-400';
      case 'warning':
        return 'bg-yellow-400';
      case 'info':
        return 'bg-blue-400';
      default:
        return 'bg-gray-400';
    }
  }

  handleClose() {
    this.isVisible = false;
    setTimeout(() => {
      this.close.emit(this.toast.id);
    }, 300);
  }
}
