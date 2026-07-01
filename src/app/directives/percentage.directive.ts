import { Directive, ElementRef, HostListener, OnInit } from '@angular/core';

@Directive({
  selector: '[appPercentage]',
  standalone: true
})
export class PercentageDirective implements OnInit {

  constructor(private el: ElementRef<HTMLInputElement>) { }

  ngOnInit(): void {
    setTimeout(() => {
      const input = this.el.nativeElement;
      const num = parseFloat(input.value) || 0;
      const clamped = Math.min(Math.max(num, 0), 100);
      input.value = clamped.toFixed(2);
    }, 0);
  }

  private formatValue(): void {
    const input = this.el.nativeElement;
    let num = parseFloat(input.value) || 0;
    if (num > 100) num = 100;
    if (num < 0) num = 0;
    input.value = num.toFixed(2);
  }

  @HostListener('focus')
  onFocus(): void {
    const input = this.el.nativeElement;
    const val = parseFloat(input.value) || 0;
    if (val === 0) {
      input.value = '';
    } else {
      setTimeout(() => input.select(), 0);
    }
  }

  @HostListener('input')
  onInput(): void {
    const input = this.el.nativeElement;
    const cursorPos = input.selectionStart ?? 0;
    let val = input.value.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');

    if (parts[1] !== undefined && parts[1].length > 2) {
      val = parts[0] + '.' + parts[1].substring(0, 2);
    }

    if (val !== '' && val !== '.') {
      const num = parseFloat(val);
      if (!isNaN(num) && num > 100) val = '100';
    }

    if (input.value !== val) {
      input.value = val;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.setSelectionRange(cursorPos, cursorPos);
    }
  }

  @HostListener('blur')
  onBlur(): void {
    this.formatValue();
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    let sanitized = pasted.replace(/[^0-9.]/g, '');

    const parts = sanitized.split('.');
    if (parts.length > 2) sanitized = parts[0] + '.' + parts.slice(1).join('');
    if (parts[1] && parts[1].length > 2) sanitized = parts[0] + '.' + parts[1].substring(0, 2);

    let num = parseFloat(sanitized) || 0;
    if (num > 100) num = 100;
    if (num < 0) num = 0;

    this.el.nativeElement.value = num.toFixed(2);
    this.el.nativeElement.dispatchEvent(new Event('input', { bubbles: true }));
  }
}


/**
 * USAGE INSTRUCTIONS
 * <input type="text" appPercentage [value]="item.displayValue" ... />
 */
