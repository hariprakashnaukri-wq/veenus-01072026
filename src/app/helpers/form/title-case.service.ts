// 1. Create a TitleCase directive / pipe hybrid (standalone)
import { Directive, HostListener, ElementRef } from '@angular/core';

@Directive({
  selector: '[titlecase]',
  standalone: true
})
export class TitleCaseDirective {

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event'])
  onInput(event: Event) {
    const input = event.target as HTMLTextAreaElement;
    const value = input.value;

    // Convert to title case
    const titleCase = value
      .toLowerCase()
      .replace(/(^|\s)\w/g, letter => letter.toUpperCase());

    // Only update if different (prevents cursor jumping)
    if (titleCase !== value) {
      input.value = titleCase;

      // Update ngModel
      const ngModel = input.getAttribute('ng-reflect-model');
      if (ngModel) {
        // Trigger change so ngModel updates
        input.dispatchEvent(new Event('input'));
      }
    }
  }
}
