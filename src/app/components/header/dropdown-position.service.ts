import { Injectable } from '@angular/core';

/**
 * Service for smart dropdown positioning
 * Automatically adjusts dropdown alignment based on viewport space
 */
@Injectable({
  providedIn: 'root'
})
export class DropdownPositionService {

  /**
   * Adjusts dropdown position to prevent overflow
   * @param dropdownElement - The dropdown menu element
   * @param triggerElement - The element that triggers the dropdown (nav-item)
   */
  adjustDropdownPosition(dropdownElement: HTMLElement, triggerElement: HTMLElement): void {
    if (!dropdownElement || !triggerElement) return;

    // Reset previous positioning classes
    dropdownElement.classList.remove('align-left', 'align-right', 'align-center');

    // Get viewport dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Get dropdown dimensions
    const dropdownRect = dropdownElement.getBoundingClientRect();
    const triggerRect = triggerElement.getBoundingClientRect();

    // Calculate available space on each side
    const spaceLeft = triggerRect.left;
    const spaceRight = viewportWidth - triggerRect.right;
    const spaceCenter = (viewportWidth - dropdownRect.width) / 2;

    // Calculate if dropdown fits in different positions
    const fitsCenter = triggerRect.left + (dropdownRect.width / 2) <= viewportWidth &&
                       triggerRect.right - (dropdownRect.width / 2) >= 0;
    const fitsLeft = triggerRect.left + dropdownRect.width <= viewportWidth;
    const fitsRight = triggerRect.right - dropdownRect.width >= 0;

    // Decision logic: Center > Left > Right
    if (fitsCenter) {
      // Default: center aligned (current behavior)
      dropdownElement.classList.add('align-center');
    } else if (spaceRight >= dropdownRect.width) {
      // Enough space on right, align to left edge of trigger
      dropdownElement.classList.add('align-left');
    } else if (spaceLeft >= dropdownRect.width) {
      // Enough space on left, align to right edge of trigger
      dropdownElement.classList.add('align-right');
    } else {
      // Not enough space on either side, use the side with more space
      if (spaceRight > spaceLeft) {
        dropdownElement.classList.add('align-left');
      } else {
        dropdownElement.classList.add('align-right');
      }
    }

    // Vertical positioning: Check if dropdown goes below viewport
    const spaceBelow = viewportHeight - triggerRect.bottom;
    if (dropdownRect.height > spaceBelow) {
      dropdownElement.classList.add('align-top');
    } else {
      dropdownElement.classList.remove('align-top');
    }

    // Handle mega-menu wider than viewport (force full width with scroll)
    if (dropdownRect.width > viewportWidth * 0.95) {
      dropdownElement.classList.add('full-width');
    } else {
      dropdownElement.classList.remove('full-width');
    }
  }

  /**
   * Calculate optimal position for nested dropdowns (submenus)
   * @param submenuElement - The submenu dropdown element
   * @param parentElement - The parent menu item element
   */
  adjustNestedDropdownPosition(submenuElement: HTMLElement, parentElement: HTMLElement): void {
    if (!submenuElement || !parentElement) return;

    submenuElement.classList.remove('open-left', 'open-right');

    const viewportWidth = window.innerWidth;
    const submenuRect = submenuElement.getBoundingClientRect();
    const parentRect = parentElement.getBoundingClientRect();

    // Check if submenu fits on the right side (default)
    const fitsRight = parentRect.right + submenuRect.width <= viewportWidth;

    if (fitsRight) {
      submenuElement.classList.add('open-right');
    } else {
      submenuElement.classList.add('open-left');
    }
  }

  /**
   * Debounced window resize handler
   * Call this on window resize to reposition visible dropdowns
   */
  repositionVisibleDropdowns(): void {
    const visibleDropdowns = document?.querySelectorAll('.dropdown-menu:hover, .dropdown:hover .dropdown-menu');

    visibleDropdowns.forEach((dropdown) => {
      const dropdownEl = dropdown as HTMLElement;
      const trigger = dropdown.parentElement as HTMLElement;

      if (trigger && dropdownEl) {
        this.adjustDropdownPosition(dropdownEl, trigger);
      }
    });
  }
}
