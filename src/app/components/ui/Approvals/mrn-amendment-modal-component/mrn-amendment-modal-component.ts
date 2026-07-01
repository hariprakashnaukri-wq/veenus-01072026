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
  selector: 'app-mrn-amendment-modal',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300"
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
          <div class="px-5 pt-5 pb-4">
            <div class="flex items-start gap-3">
              <div class="shrink-0">
                <div
                  class="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-200"
                  style="border-radius: 14px;"
                >
                  <svg
                    class="w-6 h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-bold text-gray-900 mb-1">{{ title }}</h3>
                <p class="text-sm text-gray-600">
                  <ng-container *ngIf="confirmBodyText; else defaultConfirmMsg">{{ confirmBodyText }}</ng-container>
                  <ng-template #defaultConfirmMsg>Update MRN Amendment for <strong>{{ selectedCount }}</strong> item(s)?</ng-template>
                </p>
              </div>
            </div>
          </div>


          <!-- Buttons -->
          <div class="flex justify-end gap-2 px-5 py-4 bg-gray-50">
            <button
              (click)="onCancel()"
              class="px-5 py-2 bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium shadow-sm hover:shadow-md active:scale-95"
              style="border-radius: 25px; font-size: 14px;"
            >
              {{ cancelButtonText }}
            </button>
            <button
              (click)="onConfirm()"
              class="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg flex items-center gap-2 active:scale-95"
              style="border-radius: 25px; font-size: 14px;"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              {{ confirmButtonText }}
            </button>
          </div>
        </div>

        <!-- PROCESSING / DELETING STATE -->
        <div *ngIf="currentStatus === 'deleting'" class="py-6 px-5 animate-fadeIn">
          <div class="flex flex-col items-center justify-center" style="min-height: 280px;">
            <!-- <div class="relative">
              <lottie-player
                src="./assets/Auth/Loading.json"
                background="transparent"
                speed="1"
                loop
                autoplay
                class="w-[180px] h-[180px]"
              ></lottie-player>
            </div> -->
            <h2 class="text-xl font-bold text-gray-900 mt-4 mb-1 animate-fadeInUp">Processing...</h2>
            <p class="text-sm text-gray-600 text-center animate-fadeInUp animation-delay-100">
              {{ processingBodyText }}
            </p>
            <div class="mt-4 flex gap-1.5">
              <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
              <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce animation-delay-100"></div>
              <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce animation-delay-200"></div>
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
                <svg
                  class="w-10 h-10 text-white animate-checkmark"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="3"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div
                class="absolute inset-0 bg-green-400 animate-ping opacity-20"
                style="border-radius: 50%;"
              ></div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">
              {{ successHeadText }}
            </h2>
            <p class="text-sm text-gray-600 text-center animate-fadeInUp animation-delay-100">
              {{ successBodyText }}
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
                <svg
                  class="w-10 h-10 text-white animate-shake"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="3"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            </div>
            <h2 class="text-xl font-bold text-gray-900 mb-1 animate-fadeInUp">Update Failed</h2>
            <p class="text-red-600 text-center text-sm px-4 animate-fadeInUp animation-delay-100 w-[90%] mx-auto">
              {{ errorMessage }}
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
  styles: [
    `
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes slideUp { from { opacity: 0; transform: translateY(30px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes scaleIn { 0% { opacity: 0; transform: scale(0.5); } 50% { transform: scale(1.1); } 100% { opacity: 1; transform: scale(1); } }
      @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes checkmark { 0% { stroke-dashoffset: 100; } 100% { stroke-dashoffset: 0; } }
      @keyframes shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }

      .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
      .animate-slideUp { animation: slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
      .animate-scaleIn { animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
      .animate-fadeInUp { animation: fadeInUp 0.5s ease-out; }
      .animate-checkmark { stroke-dasharray: 100; animation: checkmark 0.6s ease-out 0.2s forwards; }
      .animate-shake { animation: shake 0.5s ease-in-out; }
      .animation-delay-100 { animation-delay: 0.1s; animation-fill-mode: both; }

      :host { display: contents; }
    `,
  ],
})
export class MrnAmendmentModalComponent implements OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() selectedCount: number = 0;
  @Input() currentStatus: 'idle' | 'deleting' | 'success' | 'error' = 'idle';
  @Input() errorMessage: string = '';

  // Customizable text inputs (with defaults for backward compatibility)
  @Input() title: string = 'Confirm Amendment';
  @Input() confirmButtonText: string = 'Amendment';
  @Input() cancelButtonText: string = 'Cancel';
  @Input() confirmBodyText: string = '';  // if empty, shows default "Update MRN Amendment for X items?"
  @Input() processingBodyText: string = 'Updating MRN Amendment. Please wait...';
  @Input() successHeadText: string = 'Updated Successfully!';
  @Input() successBodyText: string = 'MRN Amendment has been updated.';

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  message: string = 'Update MRN Amendment for selected items?';
  warningText: string = 'This action will permanently update quantities.';

  private statusChangeTimeout: any;

  onConfirm() {
    this.confirm.emit();
  }

  onCancel() {
    this.cancel.emit();
  }

  handleBackdropClick() {
    if (this.currentStatus === 'idle') {
      this.onCancel();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['currentStatus']) {
      const newStatus = changes['currentStatus'].currentValue;

      if (this.statusChangeTimeout) {
        clearTimeout(this.statusChangeTimeout);
      }

      this.currentStatus = newStatus;

      if (newStatus === 'success' || newStatus === 'error') {
        this.statusChangeTimeout = setTimeout(() => {
          this.close.emit();
        }, 2500);
      }
    }

    if (changes['isOpen']?.currentValue === true && changes['isOpen']?.previousValue === false) {
      this.currentStatus = 'idle';
    }
  }

  ngOnDestroy() {
    if (this.statusChangeTimeout) {
      clearTimeout(this.statusChangeTimeout);
    }
  }
}
