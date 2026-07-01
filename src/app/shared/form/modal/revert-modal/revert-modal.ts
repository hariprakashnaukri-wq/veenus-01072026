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
  selector: 'app-revert-modal',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300"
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
          <!-- Header -->
          <div class="px-5 pt-5 pb-4">
            <div class="flex items-start gap-3">
              <div class="shrink-0">
                <div
                  class="w-12 h-12 flex items-center justify-center shadow-lg"
                  [class]="type === 'cancel'
                    ? 'bg-gradient-to-br from-orange-500 to-orange-600 shadow-orange-200'
                    : 'bg-gradient-to-br from-yellow-500 to-yellow-600 shadow-yellow-200'"
                  style="border-radius: 14px;"
                >
                  <!-- Cancel icon: ban/stop circle -->
                  <svg *ngIf="type === 'cancel'" class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"
                      d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  <!-- Revert icon: undo arrow -->
                  <svg *ngIf="type === 'revert'" class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"
                      d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                  </svg>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="text-lg! font-bold text-gray-900 mb-1">
                  {{ type === 'cancel' ? 'Confirm Cancel' : 'Confirm Revert' }}
                </h3>
                <p class="text-xs! text-gray-600">
                  {{ type === 'cancel'
                    ? 'Are you sure you want to cancel this purchase order?'
                    : 'Are you sure you want to revert this verification?' }}
                </p>
              </div>
            </div>
          </div>

          <!-- Item Details -->
          <div *ngIf="itemDetails && itemDetails.length > 0" class="px-5 py-3 bg-gray-50 border-y border-gray-200">
            <div class="space-y-2">
              <div *ngFor="let detail of itemDetails" class="flex items-start justify-between gap-3 min-w-0">
                <span class="text-xs text-gray-500 whitespace-nowrap shrink-0 pt-0.5 w-28">{{ detail.label }}:</span>
                <span class="text-xs font-semibold text-gray-900 text-right truncate max-w-[200px]" [title]="detail.value">
                  {{ detail.value }}
                </span>
              </div>
            </div>
          </div>

          <!-- Warning Banner -->
          <div class="px-5 py-3">
            <div
              class="border-l-4 p-3 py-1"
              [class]="type === 'cancel' ? 'bg-orange-50 border-orange-500' : 'bg-yellow-50 border-yellow-500'"
              style="border-radius: 8px;"
            >
              <div class="flex flex-row items-center gap-2">
                <svg
                  class="w-4 h-4 shrink-0  "
                  [class]="type === 'cancel' ? 'text-orange-600' : 'text-yellow-600'"
                  fill="currentColor" viewBox="0 0 20 20"
                >
                  <path fill-rule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clip-rule="evenodd" />
                </svg>
                <p
                  class="text-xs font-medium  mt-3"
                  [class]="type === 'cancel' ? 'text-orange-800' : 'text-yellow-800'"
                >
                  {{ type === 'cancel'
                    ? 'Cancelling this PO cannot be undone.'
                    : 'Reverting this verification will require re-approval.' }}
                </p>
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
              Close
            </button>
            <button
              type="button"
              (click)="onConfirm()"
              class="px-5 py-2 text-white transition-all duration-200 font-medium shadow-md hover:shadow-lg flex items-center gap-2 active:scale-95"
              [class]="type === 'cancel'
                ? 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800'
                : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'"
              style="border-radius: 25px; font-size: 14px;"
            >
              <!-- Cancel PO icon -->
              <svg *ngIf="type === 'cancel'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              <!-- Revert icon -->
              <svg *ngIf="type === 'revert'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              {{ type === 'cancel' ? 'Cancel PO' : 'Revert' }}
            </button>
          </div>
        </div>

        <!-- PROCESSING STATE -->
        <div *ngIf="currentStatus === 'processing'" class="py-6 px-5 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 280px;">
            <lottie-player
              src="./assets/Common/processing.json"
              background="transparent"
              speed="1"
              loop
              autoplay
              class="w-[180px] h-[180px]"
            ></lottie-player>
            <h2 class="text-xl font-bold text-gray-900 mt-4 mb-1 animate-fadeInUp">Processing...</h2>
            <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
              Please wait while we process your request
            </p>
            <div class="mt-4 flex gap-1.5">
              <div
                class="w-2 h-2 rounded-full animate-bounce"
                [class]="type === 'cancel' ? 'bg-orange-500' : 'bg-yellow-500'"
              ></div>
              <div
                class="w-2 h-2 rounded-full animate-bounce animation-delay-100"
                [class]="type === 'cancel' ? 'bg-orange-500' : 'bg-yellow-500'"
              ></div>
              <div
                class="w-2 h-2 rounded-full animate-bounce animation-delay-200"
                [class]="type === 'cancel' ? 'bg-orange-500' : 'bg-yellow-500'"
              ></div>
            </div>
          </div>
        </div>

        <!-- SUCCESS STATE -->
        <div *ngIf="currentStatus === 'success'" class="py-6 px-5 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 280px;">
            <div class="relative mb-5">
              <div
                class="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-xl shadow-green-200 animate-scaleIn"
                style="border-radius: 50%;"
              >
                <svg class="w-10 h-10 text-white animate-checkmark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div class="absolute inset-0 bg-green-400 animate-ping opacity-20" style="border-radius: 50%;"></div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">
              {{ type === 'cancel' ? 'Cancelled Successfully!' : 'Reverted Successfully!' }}
            </h2>
            <p class="text-xs! text-gray-600 text-center animate-fadeInUp animation-delay-100">
              {{ responseMessage || (type === 'cancel' ? 'The purchase order has been cancelled.' : 'The verification has been reverted.') }}
            </p>
          </div>
        </div>

        <!-- ERROR STATE -->
        <div *ngIf="currentStatus === 'error'" class="py-6 px-5 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 280px;">
            <div class="relative mb-5">
              <div
                class="w-20 h-20 bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center shadow-xl shadow-red-200 animate-scaleIn"
                style="border-radius: 50%;"
              >
                <svg class="w-10 h-10 text-white animate-shake" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">
              {{ type === 'cancel' ? 'Cancel Failed' : 'Revert Failed' }}
            </h2>
            <p class="text-red-600 text-center text-xs! px-4 animate-fadeInUp animation-delay-100 w-[90%] mx-auto">
              {{ responseMessage || 'Something went wrong. Please try again.' }}
            </p>
            <button
              type="button"
              (click)="onCancel()"
              class="mt-5 px-6 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white hover:from-gray-700 hover:to-gray-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg active:scale-95"
              style="border-radius: 25px; font-size: 14px;"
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
export class RevertModalComponent implements OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() type: 'revert' | 'cancel' = 'revert';
  @Input() itemDetails: { label: string; value: string }[] = [];
  @Input() status: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  @Input() responseMessage: string = '';

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  currentStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  private timeout: any;
  private isAutoClosing: boolean = false;

  onConfirm() { this.confirm.emit(); }
  onCancel() { this.cancel.emit(); }

  handleBackdropClick() {
    if (this.currentStatus === 'idle' && !this.isAutoClosing) this.onCancel();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['status']) {
      this.currentStatus = changes['status'].currentValue;
      if (this.timeout) clearTimeout(this.timeout);
      if (this.currentStatus === 'success' || this.currentStatus === 'error') {
        this.isAutoClosing = true;
        this.timeout = setTimeout(() => {
          this.isAutoClosing = false;
          this.onCancel();
        }, 2500);
      }
    }
    if (changes['isOpen']?.currentValue === true && changes['isOpen'].previousValue === false) {
      this.currentStatus = 'idle';
      this.isAutoClosing = false;
    }
  }

  ngOnDestroy() {
    if (this.timeout) clearTimeout(this.timeout);
  }
}
