import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { ToastService } from '../../../services/ui/toast/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('toastAnim', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(110%) scale(0.92)' }),
        animate('380ms cubic-bezier(0.34,1.56,0.64,1)',
          style({ opacity: 1, transform: 'translateX(0) scale(1)' }))
      ]),
      transition(':leave', [
        animate('260ms cubic-bezier(0.4,0,1,1)',
          style({ opacity: 0, transform: 'translateX(110%) scale(0.92)' }))
      ])
    ])
  ],
  template: `
    <div class="toast-host" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [@toastAnim]
          class="toast-card"
          [class]="'toast-' + toast.type"
          (click)="toastService.dismiss(toast.id)"
        >
          <!-- Icon -->
          <div class="toast-icon">
            @switch (toast.type) {
              @case ('success') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
              }
              @case ('error') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              }
              @case ('warning') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                </svg>
              }
              @case ('info') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z"/>
                </svg>
              }
            }
          </div>

          <!-- Text -->
          <div class="toast-body">
            <p class="toast-title">{{ toast.title }}</p>
            <p class="toast-message">{{ toast.message }}</p>
          </div>

          <!-- Close -->
          <button class="toast-close" (click)="toastService.dismiss(toast.id)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>

          <!-- Progress bar -->
          <div class="toast-progress" [style.animation-duration]="(toast.duration || 4000) + 'ms'"></div>
        </div>
      }
    </div>

    <style>
      .toast-host {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 12px;
        pointer-events: none;
        width: 360px;
      }

      .toast-card {
        pointer-events: all;
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 16px 18px;
        border-radius: 14px;
        cursor: pointer;
        overflow: hidden;
        box-shadow:
          0 4px 6px -1px rgba(0,0,0,0.1),
          0 20px 40px -8px rgba(0,0,0,0.15);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(255,255,255,0.2);
      }

      /* Type themes */
      .toast-success {
        background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
        border-color: #86efac;
        color: #166534;
      }
      .toast-error {
        background: linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%);
        border-color: #fca5a5;
        color: #991b1b;
      }
      .toast-warning {
        background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
        border-color: #fcd34d;
        color: #92400e;
      }
      .toast-info {
        background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        border-color: #93c5fd;
        color: #1e40af;
      }

      .toast-icon {
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .toast-success .toast-icon { background: #bbf7d0; }
      .toast-error   .toast-icon { background: #fecaca; }
      .toast-warning .toast-icon { background: #fde68a; }
      .toast-info    .toast-icon { background: #bfdbfe; }

      .toast-icon svg { width: 18px; height: 18px; }

      .toast-body { flex: 1; min-width: 0; }

      .toast-title {
        font-weight: 700;
        font-size: 14px;
        line-height: 1.3;
        margin: 0 0 2px;
        letter-spacing: -0.01em;
      }

      .toast-message {
        font-size: 13px;
        line-height: 1.5;
        margin: 0;
        opacity: 0.85;
      }

      .toast-close {
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        border: none;
        background: rgba(0,0,0,0.06);
        border-radius: 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;
        padding: 0;
        margin-top: 1px;
      }
      .toast-close:hover { background: rgba(0,0,0,0.12); }
      .toast-close svg { width: 13px; height: 13px; }

      /* Animated progress bar */
      .toast-progress {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        border-radius: 0 0 14px 14px;
        animation: shrink linear forwards;
        transform-origin: left;
      }
      .toast-success .toast-progress { background: #22c55e; }
      .toast-error   .toast-progress { background: #ef4444; }
      .toast-warning .toast-progress { background: #f59e0b; }
      .toast-info    .toast-progress { background: #3b82f6; }

      @keyframes shrink {
        from { width: 100%; }
        to   { width: 0%; }
      }

      @media (max-width: 480px) {
        .toast-host {
          left: 16px;
          right: 16px;
          width: auto;
          bottom: 16px;
        }
      }
    </style>
  `
})
export class ToastComponent {
  toastService = inject(ToastService);
}
