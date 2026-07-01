import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl:"./button.html",
})
export class ButtonComponent {
  @Input() label: string = 'Button';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() variant: ButtonVariant = 'primary';
  @Input() size: ButtonSize = 'md';
  @Input() disabled: boolean = false;
  @Input() loading: boolean = false;
  @Input() fullWidth: boolean = false;
  @Input() rounded: boolean = true;
  @Input() iconLeft?: string; // Font Awesome class: 'fa-solid fa-save'
  @Input() iconRight?: string; // Font Awesome class: 'fa-solid fa-arrow-right'
  @Input() customClass: string = '';

  @Output() btnClick = new EventEmitter<Event>();

  handleClick(event: Event): void {
    if (!this.disabled && !this.loading) {
      this.btnClick.emit(event);
    }
  }

  getButtonClasses(): string {
    const classes: string[] = [];

    // Size Classes
    const sizeClasses = {
      sm: 'px-4 py-1.5 text-sm',
      md: 'px-8 py-2.5 text-base',
      lg: 'px-10 py-3 text-lg',
    };
    classes.push(sizeClasses[this.size]);

    // Rounded
    if (this.rounded) {
      classes.push('rounded-md');
    }

    // Full Width
    if (this.fullWidth) {
      classes.push('w-full');
    }

    // Variant Classes
    if (this.disabled || this.loading) {
      classes.push('opacity-50 cursor-not-allowed');
    } else {
      switch (this.variant) {
        case 'primary':
          classes.push(
            'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 border border-transparent'
          );
          break;
        case 'secondary':
          classes.push(
            'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-500 border border-gray-300'
          );
          break;
        case 'success':
          classes.push(
            'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500 border border-transparent'
          );
          break;
        case 'danger':
          classes.push(
            'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 border border-transparent'
          );
          break;
        case 'warning':
          classes.push(
            'bg-yellow-500 text-white hover:bg-yellow-600 focus:ring-yellow-500 border border-transparent'
          );
          break;
        case 'outline':
          classes.push(
            'bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-500 border border-gray-300'
          );
          break;
      }
    }

    // Custom Classes
    if (this.customClass) {
      classes.push(this.customClass);
    }

    return classes.join(' ');
  }
}
