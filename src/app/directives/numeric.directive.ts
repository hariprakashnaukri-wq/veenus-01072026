import { Directive, ElementRef, HostListener, Input, OnInit } from '@angular/core';

@Directive({
  selector: '[appNumeric]',
  standalone: true
})
export class NumericDirective implements OnInit {

  @Input() allowNegative: boolean = false;
  @Input() skipBlurFormat: boolean = false; // ← ADD THIS

  constructor(private el: ElementRef<HTMLInputElement>) { }

  ngOnInit(): void {
    if (this.skipBlurFormat) return; // ← ADD THIS

    setTimeout(() => {
      const input = this.el.nativeElement;
      const raw = input.value.trim();
      const num = parseFloat(raw);
      input.value = (raw === '' || isNaN(num)) ? '0.00' : num.toFixed(2);
    }, 0);
  }

  private formatValue(): void {
    const input = this.el.nativeElement;
    const raw = input.value.trim();
    const num = parseFloat(raw);
    input.value = (raw === '' || isNaN(num)) ? '0.00' : num.toFixed(2);
  }

  @HostListener('focus')
  onFocus(): void {
    const input = this.el.nativeElement;
    const current = parseFloat(input.value.replace(/,/g, '')) || 0; // ← REMOVE COMMAS
    if (current === 0) {
      input.value = '';
    } else {
      setTimeout(() => input.select(), 0);
    }
  }

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    const input = this.el.nativeElement;
    const cursorPos = input.selectionStart ?? 0;
    let value = input.value;

    if (this.allowNegative) {
      value = value.replace(/[^0-9.\-]/g, '');
      const minusIndex = value.indexOf('-');
      if (minusIndex > 0) {
        value = value.replace(/-/g, '');
      } else if (minusIndex === 0) {
        value = '-' + value.slice(1).replace(/-/g, '');
      }
    } else {
      value = value.replace(/[^0-9.]/g, '');
    }

    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    if (parts[1] !== undefined && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    if (input.value !== value) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.setSelectionRange(cursorPos, cursorPos);
    }
  }

  @HostListener('blur')
  onBlur(): void {
    if (this.skipBlurFormat) return; // ← ADD THIS - Skip formatting if parent handles it
    this.formatValue();
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    let sanitized = pasted.replace(/[^0-9.\-]/g, '');

    if (!this.allowNegative) {
      sanitized = sanitized.replace(/[-]/g, '');
    } else {
      const hasLeadingMinus = sanitized.startsWith('-');
      sanitized = sanitized.replace(/-/g, '');
      if (hasLeadingMinus) sanitized = '-' + sanitized;
    }

    const parts = sanitized.split('.');
    if (parts.length > 2) sanitized = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) sanitized = parts[0] + '.' + parts[1].substring(0, 2);

    this.el.nativeElement.value = sanitized;
    this.el.nativeElement.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
