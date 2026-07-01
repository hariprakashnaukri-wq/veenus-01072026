import {
  Component,
  Input,
  Output,
  EventEmitter,
  SimpleChanges,
  OnDestroy,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-mail-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300"
      style="z-index: 99999;"
      (click)="handleBackdropClick()"
    >
      <div
        class="bg-white shadow-2xl w-full max-w-md overflow-hidden animate-slideUp"
        style="border-radius: 20px;"
        (click)="$event.stopPropagation()"
      >

        <!-- IDLE / CONFIRMATION STATE -->
        <div *ngIf="currentStatus === 'idle'" class="animate-fadeIn">
          <div class="px-4 pt-5 pb-4">
            <div class="flex items-start gap-3">
              <div class="shrink-0">
                <div
                  class="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-200"
                  style="border-radius: 14px;"
                >
                  <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="text-lg! font-bold text-gray-900 mb-1">{{ title }}</h3>
                <p class="text-xs! text-gray-600">{{ message }}</p>
              </div>
            </div>
          </div>

          <!-- Item Details -->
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

          <!-- Info Banner -->
          <div class="px-4 py-3">
            <div class="bg-blue-50 border-l-4 border-blue-500 p-3" style="border-radius: 8px;">
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4 text-blue-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clip-rule="evenodd" />
                </svg>
                <p class="text-xs text-blue-800 font-medium">{{ infoText }}</p>
              </div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex justify-end gap-2 px-5 py-4 bg-gray-50">
            <button
              type="button"
              (click)="onCancel()"
              class="px-5 py-2 bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium shadow-sm hover:shadow-md active:scale-95"
              style="border-radius: 25px; font-size: 14px;"
            >
              {{ cancelButtonText }}
            </button>
            <button
              type="button"
              (click)="onConfirm()"
              class="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg flex items-center gap-2 active:scale-95"
              style="border-radius: 25px; font-size: 14px;"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              {{ confirmButtonText }}
            </button>
          </div>
        </div>

<!-- SENDING STATE -->
<div *ngIf="currentStatus === 'sending'" class="py-6 px-4 animate-fadeIn">
  <div class="flex flex-col items-center justify-center" style="min-height: 220px;">
    <div class="w-20 h-20 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center shadow-xl shadow-blue-200 animate-pulse"
      style="border-radius: 50%;">
      <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    </div>
    <h2 class="text-xl font-bold text-gray-900 mt-6 mb-1 animate-fadeInUp">Sending Mail...</h2>
    <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
      Please wait while we send the mail
    </p>
    <div class="mt-4 flex gap-1.5">
      <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
      <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce animation-delay-100"></div>
      <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce animation-delay-200"></div>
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
    <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">Mail Sent Successfully!</h2>
    <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
      {{ successMessage }}
    </p>
  </div>
</div>

        <!-- ERROR STATE -->
        <div *ngIf="currentStatus === 'error'" class="py-6 px-4 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 220px;">
            <div class="relative mb-6">
              <div
                class="w-20 h-20 bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center shadow-xl shadow-red-200 animate-scaleIn"
                style="border-radius: 50%;"
              >
                <svg class="w-10 h-10 text-white animate-shake" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-3 animate-fadeInUp">Mail Failed</h2>
            <div class="w-full max-w-xs bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p class="text-red-700 text-sm leading-relaxed text-center break-words">
                {{ errorMessage }}
              </p>
            </div>
            <button
              type="button"
              (click)="onCancel()"
              class="px-8 py-2.5 bg-gray-700 hover:bg-gray-800 text-white font-medium transition-all duration-200 shadow-md hover:shadow-lg active:scale-95"
              style="border-radius: 25px;"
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
export class MailConfirmModalComponent implements OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() title: string = 'Send Mail';
  @Input() message: string = 'Are you sure you want to send this mail?';
  @Input() infoText: string = 'A mail will be sent to the supplier with the purchase order details.';
  @Input() confirmButtonText: string = 'Send Mail';
  @Input() cancelButtonText: string = 'Cancel';
  @Input() itemDetails: { label: string; value: string }[] = [];
  @Input() mailStatus: 'idle' | 'sending' | 'success' | 'error' = 'idle';
  @Input() errorMessage: string = 'Failed to send mail. Please try again.';
  @Input() successMessage: string = 'The mail has been sent to the supplier successfully.';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  currentStatus: 'idle' | 'sending' | 'success' | 'error' = 'idle';
  private statusChangeTimeout: any;

  onConfirm() { this.confirmed.emit(); }
  onCancel() { this.cancelled.emit(); }

  handleBackdropClick() {
    if (this.currentStatus === 'idle') this.onCancel();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mailStatus']) {
      const newStatus = changes['mailStatus'].currentValue;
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
