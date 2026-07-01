import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface DropdownOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-searchable-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './searchable-dropdown.component.html',

})
export class SearchableDropdownComponent implements OnChanges {
  @Input() placeholder: string = '--Select--';
  @Input() options: DropdownOption[] = [];
  @Input() value: string = '';
  @Input() disabled: boolean = false;
  @Input() noDataText: string = 'No results';
  // If true, menu can open even when there are zero options (to show --Select--)
  @Input() openWhenEmpty: boolean = true;
  // When this input changes, the component will clear its search box and close the menu
  @Input() resetKey: number = 0;

  @Output() valueChange = new EventEmitter<string>();
  @Output() focused = new EventEmitter<void>();
  @Output() blurred = new EventEmitter<void>();

  searchTerm: string = '';
  showDropdown: boolean = false;
  filtered: DropdownOption[] = [];
  selectedLabel: string = '';
  private isDropdownClicked: boolean = false;
  hoveredValue: string | null = null;
  highlightedIndex: number = -1;

  constructor(private elementRef: ElementRef<HTMLElement>) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      this.applyFilter();
      // If we already have a value and options just loaded,
      // put that option's label into the readonly trigger input
      const boundValue = (this.value || '').trim();
      if (boundValue && Array.isArray(this.options) && this.options.length > 0) {
        const selected = this.options.find(o => (o.value || '').trim() === boundValue);
        if (selected) {
          const label = (selected.label || '').trim();
          this.selectedLabel = label;
          this.searchTerm = '';
        }
      } else if (!Array.isArray(this.options) || this.options.length === 0) {
        // No options: ensure trigger shows only placeholder
        this.selectedLabel = '';
        this.searchTerm = '';
      }
    }
    if (changes['resetKey'] && !changes['resetKey'].firstChange) {
      this.searchTerm = '';
      this.showDropdown = false;
      this.filtered = [...this.options];
      this.selectedLabel = '';
    }
    if (changes['value'] && !changes['value'].firstChange) {
      const selected = this.options.find(o => (o.value || '').trim() === (this.value || '').trim());
      if (selected) {
        this.selectedLabel = (selected.label || '').trim();
        this.searchTerm = '';
      } else if (!this.value) {
        this.selectedLabel = '';
        this.searchTerm = '';
      }
    }
  }

  onFocus(): void {
    if (this.disabled) {
      this.showDropdown = false;
      return;
    }
    if ((!this.options || this.options.length === 0) && !this.openWhenEmpty) {
      this.showDropdown = false;
      return;
    }
    this.showDropdown = true;
    this.searchTerm = '';
    this.filtered = [...this.options];
    this.hoveredValue = (this.value || '').trim() || null;
    this.highlightedIndex = -1;
    this.focused.emit();
    // Autofocus the search box after view updates
    setTimeout(() => {
      const el = this.elementRef.nativeElement.querySelector('input.dropdown-search') as HTMLInputElement | null;
      el?.focus();
      el?.select();
    }, 0);
  }

  onBlur(): void {
    setTimeout(() => {
      if (!this.isDropdownClicked) {
        this.showDropdown = false;
        // When closing, keep the selected label in the trigger
        const selected = this.options.find(o => (o.value || '').trim() === (this.value || '').trim());
        this.selectedLabel = selected ? (selected.label || '').trim() : '';
        this.searchTerm = '';
        this.hoveredValue = null;
        this.highlightedIndex = -1;
        this.blurred.emit();
      }
      this.isDropdownClicked = false;
    }, 200);
  }

  onClickInput(): void {
    // Open and show full list; search happens inside the menu
    if (this.disabled) {
      this.showDropdown = false;
      return;
    }
    if ((!this.options || this.options.length === 0) && !this.openWhenEmpty) {
      this.showDropdown = false;
      return;
    }
    this.showDropdown = true;
    this.searchTerm = '';
    this.filtered = [...this.options];
    this.hoveredValue = (this.value || '').trim() || null;
    this.highlightedIndex = -1;
    setTimeout(() => {
      const el = this.elementRef.nativeElement.querySelector('input.dropdown-search') as HTMLInputElement | null;
      el?.focus();
      el?.select();
    }, 0);
  }

  select(option: DropdownOption): void {
    this.value = option.value;
    this.selectedLabel = (option.label || '').trim();
    this.searchTerm = '';
    this.showDropdown = false;
    this.isDropdownClicked = false;
    this.hoveredValue = null;
    this.highlightedIndex = -1;
    this.valueChange.emit(this.value);
  }

  clear(): void {
    this.searchTerm = '';
    this.value = '';
    this.showDropdown = false;
    this.selectedLabel = '';
    this.hoveredValue = null;
    this.highlightedIndex = -1;
    this.valueChange.emit(this.value);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const isInside = this.elementRef.nativeElement.contains(target);
    if (!isInside) {
      this.showDropdown = false;
    } else {
      const isDropdownOption = target.closest('.searchable-dropdown');
      if (isDropdownOption) {
        this.isDropdownClicked = true;
      }
    }
  }

  applyFilter(): void {
    const term = (this.searchTerm || '').trim().toLowerCase();
    if (!term) {
      this.filtered = [...this.options];
      return;
    }
    this.filtered = this.options.filter(o => (o.label || '').toLowerCase().includes(term));
    // Reset highlighted index when filter changes
    this.highlightedIndex = -1;
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.showDropdown) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.navigateDown();
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.navigateUp();
        break;
      case 'Enter':
        event.preventDefault();
        this.selectHighlighted();
        break;
      case 'Tab':
        // Allow default tab behavior but close dropdown
        this.showDropdown = false;
        this.searchTerm = '';
        this.highlightedIndex = -1;
        this.hoveredValue = null;
        break;
      case 'Escape':
        event.preventDefault();
        this.showDropdown = false;
        this.searchTerm = '';
        this.highlightedIndex = -1;
        this.hoveredValue = null;
        break;
    }
  }

  navigateDown(): void {
    if (this.filtered.length === 0) return;

    this.highlightedIndex++;
    if (this.highlightedIndex >= this.filtered.length) {
      this.highlightedIndex = 0;
    }
    this.hoveredValue = this.filtered[this.highlightedIndex]?.value || null;
    this.scrollToHighlighted();
  }

  navigateUp(): void {
    if (this.filtered.length === 0) return;

    this.highlightedIndex--;
    if (this.highlightedIndex < 0) {
      this.highlightedIndex = this.filtered.length - 1;
    }
    this.hoveredValue = this.filtered[this.highlightedIndex]?.value || null;
    this.scrollToHighlighted();
  }

  selectHighlighted(): void {
    if (this.highlightedIndex >= 0 && this.highlightedIndex < this.filtered.length) {
      this.select(this.filtered[this.highlightedIndex]);
    } else if (this.filtered.length > 0) {
      // If no option is highlighted, select the first one
      this.select(this.filtered[0]);
    }
  }

  scrollToHighlighted(): void {
    setTimeout(() => {
      const dropdownMenu = this.elementRef.nativeElement.querySelector('.dropdown-menu');
      const activeItem = this.elementRef.nativeElement.querySelector('.dropdown-item.active');
      if (dropdownMenu && activeItem) {
        const menuRect = dropdownMenu.getBoundingClientRect();
        const itemRect = activeItem.getBoundingClientRect();

        if (itemRect.bottom > menuRect.bottom) {
          activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else if (itemRect.top < menuRect.top) {
          activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
    }, 0);
  }

  hasOptions(): boolean {
    return Array.isArray(this.options) && this.options.length > 0;
  }

  isOptionActive(option: DropdownOption): boolean {
    const hovered = (this.hoveredValue ?? '').toString().trim();
    const selected = (this.value ?? '').toString().trim();
    const optVal = (option.value ?? '').toString().trim();
    if (hovered) {
      return hovered === optVal;
    }
    return selected === optVal;
  }

  isDefaultActive(): boolean {
    const hasSelection = ((this.value ?? '').toString().trim().length > 0);
    const hasHover = ((this.hoveredValue ?? '').toString().trim().length > 0);
    return !hasSelection && !hasHover;
  }
}


