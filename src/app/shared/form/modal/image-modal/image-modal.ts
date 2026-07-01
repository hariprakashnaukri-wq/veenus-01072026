import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SafeUrlPipe } from '../../../../pipes/safe-url.pipe';

@Component({
  selector: 'app-image-modal',
  standalone: true,
  imports: [CommonModule, SafeUrlPipe],
  templateUrl: './image-modal.html',
})
export class ImageModalComponent {
  @Input() isOpen: boolean = false;
  @Input() imageUrl: string = '';
  @Input() heading: string = '';
  @Input() fileName: string = '';
  @Input() headingIcon: string = 'fa-solid fa-image';

  @Output() close = new EventEmitter<void>();

  closeModal(): void {
    this.close.emit();
  }
}
