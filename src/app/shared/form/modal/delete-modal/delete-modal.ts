import {
  Component,
  Input,
  Output,
  EventEmitter,
  CUSTOM_ELEMENTS_SCHEMA,
  SimpleChanges,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-delete-modal',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 z-99999 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300"
      (click)="handleBackdropClick()"
      style="z-index: 99999;"
    >
      <div
        class="bg-white shadow-2xl w-full max-w-md overflow-hidden animate-slideUp"
        style="border-radius: 20px;"
        (click)="$event.stopPropagation()"
      >
        <!-- CONFIRMATION STATE -->
        <div *ngIf="currentStatus === 'idle'" class="animate-fadeIn">
          <div class="px-4 pt-5 pb-4">
            <div class="flex items-start gap-3">
              <div class="shrink-0">
                <div
                  class="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-200"
                  style="border-radius: 14px;"
                >
                  <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="text-lg! font-bold text-gray-900 mb-1">{{ title }}</h3>
                <p class="text-xs! text-gray-600">{{ message }}</p>
              </div>
            </div>
          </div>

          <div *ngIf="itemDetails && itemDetails.length > 0" class="px-4 py-3 bg-gray-50 border-y border-gray-200">
            <div class="space-y-2">
              <div *ngFor="let detail of itemDetails" class="flex items-start justify-between gap-3 min-w-0">
                <span class="text-xs text-gray-500 whitespace-nowrap shrink-0 pt-0.5 w-28">{{ detail.label }}:</span>
                <span class="text-xs font-semibold text-gray-900 text-right truncate max-w-[200px]" [title]="detail.value">
                  {{ detail.value }}
                </span>
              </div>
            </div>
          </div>

          <div class="px-4 py-3">
            <div class="bg-red-50 border-l-4 border-red-500 p-3" style="border-radius: 8px;">
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4 text-red-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clip-rule="evenodd" />
                </svg>
                <p class="text-xs text-red-800 font-medium">{{ warningText }}</p>
              </div>
            </div>
          </div>
          
          <div class="flex justify-end gap-2 px-5 py-4 bg-gray-50">
            <button type="button" (click)="onCancel()"
              class="px-5 py-2 bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium shadow-sm hover:shadow-md active:scale-95"
              style="border-radius: 25px; font-size: 14px;">
              {{ cancelButtonText }}
            </button>
            <button type="button" (click)="onConfirm()"
              class="px-5 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white hover:from-red-700 hover:to-red-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg flex items-center gap-2 active:scale-95"
              style="border-radius: 25px; font-size: 14px;">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {{ confirmButtonText }}
            </button>
          </div>
        </div>

        <!-- DELETING STATE -->
        <div *ngIf="currentStatus === 'deleting'" class="py-6 px-4 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 220px;">
            <lottie-player src="./assets/Auth/DeleteBin.json" background="transparent" speed="1" loop autoplay
              class="w-[180px] h-[180px]"></lottie-player>
            <h2 class="text-xl font-bold text-gray-900 mt-4 mb-1 animate-fadeInUp">Deleting...</h2>
            <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
              Please wait while we process your request
            </p>
            <div class="mt-4 flex gap-1.5">
              <div class="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
              <div class="w-2 h-2 bg-red-500 rounded-full animate-bounce animation-delay-100"></div>
              <div class="w-2 h-2 bg-red-500 rounded-full animate-bounce animation-delay-200"></div>
            </div>
          </div>
        </div>

        <!-- SUCCESS STATE -->
        <div *ngIf="currentStatus === 'success'" class="py-6 px-4 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 220px;">
            <div class="relative mb-5">
              <div class="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-xl shadow-green-200 animate-scaleIn"
                style="border-radius: 50%;">
                <svg class="w-10 h-10 text-white animate-checkmark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div class="absolute inset-0 bg-green-400 animate-ping opacity-20" style="border-radius: 50%;"></div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">Deleted Successfully!</h2>
            <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
              <!-- The item has been permanently removed -->
               {{successMessage}}
            </p>
          </div>
        </div>

        <!-- ERROR STATE -->
        <div *ngIf="currentStatus === 'error'" class="py-6 px-4 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 220px;">

            <!-- Error Icon -->
            <div class="relative mb-6">
              <div class="w-20 h-20 bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center shadow-xl shadow-red-200 animate-scaleIn"
                style="border-radius: 50%;">
                <svg class="w-10 h-10 text-white animate-shake" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>

            <!-- Title -->
            <h2 class="text-xl font-bold text-gray-900 mb-3 animate-fadeInUp">Delete Failed</h2>

            <!-- Improved Error Message Box -->
            <div class="w-full max-w-xs bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p class="text-red-700 text-sm leading-relaxed text-center break-words">
                {{ errorMessage }}
              </p>
            </div>

            <!-- Close Button -->
            <button
              type="button"
              (click)="onCancel()"
              class="px-8 py-2.5 bg-gray-700 hover:bg-gray-800 text-white font-medium border-full transition-all duration-200 shadow-md hover:shadow-lg active:scale-95"
            >
              Close
            </button>

          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(30px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes scaleIn { 0% { opacity: 0; transform: scale(0.5); } 50% { transform: scale(1.1); } 100% { opacity: 1; transform: scale(1); } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes checkmark { 0% { stroke-dashoffset: 100; } 100% { stroke-dashoffset: 0; } }
    @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
    .animate-slideUp { animation: slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
    .animate-scaleIn { animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
    .animate-fadeInUp { animation: fadeInUp 0.5s ease-out; }
    .animate-checkmark { stroke-dasharray: 100; animation: checkmark 0.6s ease-out 0.2s forwards; }
    .animate-shake { animation: shake 0.5s ease-in-out; }
    .animation-delay-100 { animation-delay: 0.1s; animation-fill-mode: both; }
    .animation-delay-200 { animation-delay: 0.2s; animation-fill-mode: both; }
    :host { display: contents; }
  `],
})
export class DeleteModalComponent implements OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() title: string = 'Confirm Delete';
  @Input() message: string = 'Are you sure you want to delete this item?';
  @Input() warningText: string = 'This action cannot be undone.';
  @Input() confirmButtonText: string = 'Delete';
  @Input() cancelButtonText: string = 'Cancel';
  @Input() itemDetails: { label: string; value: string }[] = [];
  @Input() deleteStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  @Input() errorMessage: string = 'Failed to delete. Please try again.';
  @Input() successMessage: string = 'The item has been permanently removed.';

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  currentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  private statusChangeTimeout: any;

  onConfirm() { this.confirm.emit(); }
  onCancel() { this.cancel.emit(); }

  handleBackdropClick() {
    if (this.currentStatus === 'idle') this.onCancel();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['deleteStatus']) {
      const newStatus = changes['deleteStatus'].currentValue;
      if (this.statusChangeTimeout) clearTimeout(this.statusChangeTimeout);
      this.currentStatus = newStatus;
      if (newStatus === 'success' || newStatus === 'error') {
        this.statusChangeTimeout = setTimeout(() => this.onCancel(), 2500);
      }
    }
    if (changes['isOpen']?.currentValue === true && changes['isOpen'].previousValue === false) {
      this.currentStatus = 'idle';
    }
  }

  ngOnDestroy() {
    if (this.statusChangeTimeout) clearTimeout(this.statusChangeTimeout);
  }
}
