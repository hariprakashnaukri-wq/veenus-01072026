import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-alert-modal',
  templateUrl: './alert-modal.html',
  schemas:[CUSTOM_ELEMENTS_SCHEMA],
  imports:[CommonModule]
})
export class AlertModalComponent {
  @Input() isOpen: boolean = false;
  @Input() type: 'error' | 'warning' | 'info' = 'error';
  @Input() message: string = 'Something went wrong. Please try again.';

  @Output() close = new EventEmitter<void>();

  get title(): string {
    return { error: 'An Error Occurred', warning: 'Warning', info: 'Information' }[this.type];
  }

  get bannerText(): string {
    return {
      error:   'Please review the issue and try again.',
      warning: 'Please review before proceeding.',
      info:    'Please read the information above carefully.',
    }[this.type];
  }

  onClose() { this.close.emit(); }
}
