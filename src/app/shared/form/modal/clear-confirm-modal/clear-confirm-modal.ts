import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-clear-confirm-modal',
  templateUrl: './clear-confirm-modal.html',
  standalone: true,
  imports: [CommonModule],
})
export class ClearConfirmModalComponent {
  @Input() isOpen: boolean = false;
  @Input() title: string = 'Clear Form';
  @Input() message: string = 'Are you sure you want to clear all the data? This action cannot be undone.';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  onConfirm(): void { this.confirmed.emit(); }
  onCancel(): void  { this.cancelled.emit(); }

  handleBackdropClick(): void { this.onCancel(); }
}
