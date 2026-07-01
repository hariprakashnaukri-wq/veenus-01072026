import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-toggle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-toggle.html',
})
export class StatusToggleComponent {
  @Input() value: boolean | string | undefined = false;
  @Input() label: string | null = null;
  @Output() valueChange = new EventEmitter<void>();

  get isActive(): boolean {
    if (typeof this.value === 'string') {
      return this.value === 'Y' || this.value === '';
    }
    return !!this.value;
  }

  toggle(): void {
    this.valueChange.emit();
  }
}
