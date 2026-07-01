import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  standalone: true,
  imports: [CommonModule],
})
export class ConfirmModalComponent implements OnChanges, OnDestroy {
  @Input() isOpen: boolean = false;
  @Input() type: 'confirm' | 'delete' | 'info' = 'confirm';
  @Input() title: string = 'Are you sure?';
  @Input() message: string = 'Please confirm you want to proceed with this action.';
  @Input() confirmLabel: string = 'Confirm';
  @Input() cancelLabel: string = 'Cancel';

  // ← NEW: status inputs (same pattern as DeleteModalComponent)
  @Input() actionStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  @Input() errorMessage: string = 'Something went wrong. Please try again.';
  @Input() successMessage: string = 'Action completed successfully.';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  currentStatus: 'idle' | 'processing' | 'success' | 'error' = 'idle';
  private autoCloseTimeout: any;

  get iconConfig(): { bgClass: string; svgPath: string } {
    return {
      confirm: {
        bgClass: 'from-blue-500 to-blue-600',
        svgPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
      },
      delete: {
        bgClass: 'from-red-500 to-red-600',
        svgPath:
          'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
      },
      info: {
        bgClass: 'from-cyan-500 to-cyan-600',
        svgPath: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      },
    }[this.type];
  }

  get bannerConfig(): { bg: string; border: string; text: string; label: string } {
    return {
      confirm: {
        bg: 'bg-blue-50',
        border: 'border-blue-500',
        text: 'text-blue-800',
        label: 'Please review before confirming.',
      },
      delete: {
        bg: 'bg-red-50',
        border: 'border-red-500',
        text: 'text-red-800',
        label: 'This action cannot be undone.',
      },
      info: {
        bg: 'bg-cyan-50',
        border: 'border-cyan-500',
        text: 'text-cyan-800',
        label: 'Please read the information above carefully.',
      },
    }[this.type];
  }

  get confirmBtnClass(): string {
    return {
      confirm: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800',
      delete: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800',
      info: 'bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-700 hover:to-cyan-800',
    }[this.type];
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Reset to idle when modal opens
    if (changes['isOpen']?.currentValue === true && changes['isOpen'].previousValue === false) {
      this.currentStatus = 'idle';
    }

    // Mirror actionStatus → currentStatus with auto-close
    if (changes['actionStatus']) {
      const newStatus = changes['actionStatus'].currentValue;
      if (this.autoCloseTimeout) clearTimeout(this.autoCloseTimeout);
      this.currentStatus = newStatus;
      if (newStatus === 'success' || newStatus === 'error') {
        this.autoCloseTimeout = setTimeout(() => this.onCancel(), 2500);
      }
    }
  }

  ngOnDestroy(): void {
    if (this.autoCloseTimeout) clearTimeout(this.autoCloseTimeout);
  }

  onConfirm(): void { this.confirmed.emit(); }
  onCancel(): void  { this.cancelled.emit(); }

  handleBackdropClick(): void {
    if (this.currentStatus === 'idle') this.onCancel();
  }
}
