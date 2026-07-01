import { Directive, HostListener, ElementRef } from '@angular/core';

@Directive({
  selector: '[appTitleCase]',
  standalone: true
})
export class TitleCaseDirective {

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    const input = this.el.nativeElement as HTMLInputElement;
    const currentValue = input.value;

    if (!currentValue) return;

    // Convert to Title Case
    const titleCased = currentValue
      .toLowerCase()
      .replace(/(^\w|[\s._-]+\w)/g, letter => letter.toUpperCase());

    // Only update if changed (prevents cursor jumping)
    if (titleCased !== currentValue) {
      const start = input.selectionStart || 0;
      const end = input.selectionEnd || 0;

      input.value = titleCased;

      // Restore cursor position
      input.setSelectionRange(start, end);
    }
  }

  // Also apply on blur (in case of paste or initial value)
  @HostListener('blur')
  onBlur(): void {
    const input = this.el.nativeElement as HTMLInputElement;
    if (input.value) {
      input.value = input.value
        .toLowerCase()
        .replace(/(^\w|[\s._-]+\w)/g, letter => letter.toUpperCase());
    }
  }
}
