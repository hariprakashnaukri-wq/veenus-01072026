/**
 * Vanilla JavaScript version for smart dropdown positioning
 * Works with any HTML/CSS/JS project (no framework required)
 */

class SmartDropdownPositioning {
  constructor() {
    this.init();
  }

  /**
   * Initialize dropdown positioning on all nav items
   */
  init() {
    // Find all dropdown triggers
    const dropdownTriggers = document?.querySelectorAll('.nav-item.dropdown > .nav-link');

    dropdownTriggers.forEach(trigger => {
      trigger.addEventListener('mouseenter', (event) => {
        this.handleDropdownHover(event);
      });
    });

    // Add resize listener with debounce
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        this.repositionVisibleDropdowns();
      }, 150);
    });
  }

  /**
   * Handle dropdown hover event
   * @param {MouseEvent} event - The mouseenter event
   */
  handleDropdownHover(event) {
    const navItem = event.currentTarget.closest('.nav-item.dropdown');
    if (!navItem) return;

    const dropdownMenu = navItem.querySelector('.dropdown-menu');
    if (!dropdownMenu) return;

    // Small delay to ensure dropdown is rendered with display:flex
    setTimeout(() => {
      this.adjustDropdownPosition(dropdownMenu, navItem);
    }, 10);
  }

  /**
   * Adjust dropdown position based on viewport space
   * @param {HTMLElement} dropdownElement - The dropdown menu element
   * @param {HTMLElement} triggerElement - The nav-item element
   */
  adjustDropdownPosition(dropdownElement, triggerElement) {
    if (!dropdownElement || !triggerElement) return;

    // Reset previous positioning classes
    dropdownElement.classList.remove('align-left', 'align-right', 'align-center', 'align-top', 'full-width');

    // Get viewport dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Get dropdown and trigger dimensions
    const dropdownRect = dropdownElement.getBoundingClientRect();
    const triggerRect = triggerElement.getBoundingClientRect();

    // Calculate available space
    const spaceLeft = triggerRect.left;
    const spaceRight = viewportWidth - triggerRect.right;

    // Calculate if dropdown fits centered
    const dropdownHalfWidth = dropdownRect.width / 2;
    const fitsCenter =
      (triggerRect.left + triggerRect.width / 2 - dropdownHalfWidth >= 0) &&
      (triggerRect.left + triggerRect.width / 2 + dropdownHalfWidth <= viewportWidth);

    // Decision logic
    if (fitsCenter) {
      // Default: center aligned
      dropdownElement.classList.add('align-center');
    } else if (spaceRight >= dropdownRect.width) {
      // Align to left edge of trigger
      dropdownElement.classList.add('align-left');
    } else if (spaceLeft >= dropdownRect.width) {
      // Align to right edge of trigger
      dropdownElement.classList.add('align-right');
    } else {
      // Use side with more space
      if (spaceRight > spaceLeft) {
        dropdownElement.classList.add('align-left');
      } else {
        dropdownElement.classList.add('align-right');
      }
    }

    // Vertical positioning: Check if dropdown goes below viewport
    const spaceBelow = viewportHeight - triggerRect.bottom;
    if (dropdownRect.height > spaceBelow && triggerRect.top > dropdownRect.height) {
      dropdownElement.classList.add('align-top');
    }

    // Handle mega-menu wider than viewport
    if (dropdownRect.width > viewportWidth * 0.95) {
      dropdownElement.classList.remove('align-left', 'align-right', 'align-center');
      dropdownElement.classList.add('full-width');
    }
  }

  /**
   * Reposition all currently visible dropdowns
   * Useful for window resize events
   */
  repositionVisibleDropdowns() {
    // Find all visible dropdowns (being hovered)
    const visibleDropdowns = document?.querySelectorAll('.nav-item.dropdown:hover .dropdown-menu');

    visibleDropdowns.forEach(dropdown => {
      const trigger = dropdown.closest('.nav-item.dropdown');
      if (trigger && dropdown) {
        this.adjustDropdownPosition(dropdown, trigger);
      }
    });
  }

  /**
   * Adjust nested dropdown position (for submenus)
   * @param {HTMLElement} submenuElement - The submenu dropdown
   * @param {HTMLElement} parentElement - The parent menu item
   */
  adjustNestedDropdown(submenuElement, parentElement) {
    if (!submenuElement || !parentElement) return;

    submenuElement.classList.remove('open-left', 'open-right');

    const viewportWidth = window.innerWidth;
    const submenuRect = submenuElement.getBoundingClientRect();
    const parentRect = parentElement.getBoundingClientRect();

    // Check if submenu fits on the right (default)
    const fitsRight = parentRect.right + submenuRect.width <= viewportWidth;

    if (fitsRight) {
      submenuElement.classList.add('open-right');
    } else {
      submenuElement.classList.add('open-left');
    }
  }
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.smartDropdown = new SmartDropdownPositioning();
  });
} else {
  window.smartDropdown = new SmartDropdownPositioning();
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SmartDropdownPositioning;
}
