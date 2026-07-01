import {
  Component,
  Input,
  Output,
  EventEmitter,
  forwardRef,
  ViewChild,
  ElementRef,
  HostListener,
  HostBinding,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { DatePickerComponent } from '../app-date-picker/app-date-picker';
export type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'tel'
  | 'url'
  | 'search'
  | 'date'
  | 'time'
  | 'datetime-local'
  | 'textarea'
  | 'select'
  | 'dropdown';
export type InputSize = 'sm' | 'md' | 'lg';
export type InputVariant = 'default' | 'outlined' | 'filled' | 'flushed';

export interface SelectOption {
  value: any;
  label: string;
  disabled?: boolean;
  data?: any;
}

@Component({
  selector: 'app-form-input',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePickerComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormInputComponent),
      multi: true,
    },
  ],
  templateUrl: './form-input.html',
  styles: [
    `
    :host {
      position: relative;
      display: block;
      z-index: auto;
    }

    :host(.dropdown-open) {
      z-index: 9999 !important;
    }

    .force-top {
      z-index: 2147483647 !important;
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-4px); }
      75% { transform: translateX(4px); }
    }
    .animate-shake {
      animation: shake 0.3s ease-in-out;
    }

    /* Hide default date picker icon */
    input[type='date'].date-input-custom::-webkit-calendar-picker-indicator {
      opacity: 0;
      position: absolute;
      right: 0;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }

    input[type='date'].date-input-custom::-webkit-inner-spin-button,
    input[type='date'].date-input-custom::-webkit-clear-button {
      display: none;
    }

    /* ====================== PLACEHOLDER FIX ====================== */
    /* Force gray placeholder everywhere */
    input::placeholder,
    textarea::placeholder {
      color: #9ca3af !important;   /* gray-400 */
      opacity: 1 !important;
    }

    input::-webkit-input-placeholder { color: #9ca3af !important; }
    input::-moz-placeholder          { color: #9ca3af !important; opacity: 1; }
    input:-ms-input-placeholder      { color: #9ca3af !important; }

    /* Value text should always be dark */
    input, textarea {
      color: #111827 !important;
      -webkit-text-fill-color: #111827 !important;
    }

    /* Red border support */
    .border-red-500 {
      border-color: #ef4444 !important;
    }
  `,
  ],
})
export class FormInputComponent implements ControlValueAccessor {
  @Output() blurEvent = new EventEmitter<FocusEvent>();
  public focusedOptionIndex: number = -1;
  @ViewChild('searchInput') searchInput!: ElementRef;
  @Input() camelcase: boolean = false;

  @Input() phoneOnly: boolean = false; // Allow only numbers, +, -, (, ), and spaces
  @Input() textAlign: 'left' | 'right' | 'center' = 'left';

  // Basic Properties
  @Input() id: string = `input-${Math.random().toString(36).substr(2, 9)}`;
  @Input() name: string = '';
  @Input() label: string = '';
  @Input() placeholder: string = '';
  @Input() type: InputType = 'text';
  @Input() size: InputSize = 'md';
  @Input() variant: InputVariant = 'default';

  // Validation & State
  @Input() required: boolean = false;
  @Input() optional: boolean = false;
  @Input() disabled: boolean = false;
  @Input() readonly: boolean = false;
  @Input() error: boolean = false;
  @Input() errorMessage: string = '';
  @Input() helperText: string = '';
  @Input() loading: boolean = false;
  @Input() showRequired: boolean = false;
  @Input() validationError?: string = '';
  @Input() validation?: boolean = false;

  // Input Constraints
  @Input() min?: number | string;
  @Input() max?: number | string;
  @Input() step?: number | string;
  @Input() maxlength?: number | null;
  @Input() rows: number = 3;
  @Input() autocomplete: string = 'off';

  // Icons & Features
  @Input() prefixIcon?: IconDefinition;
  @Input() suffixIcon?: IconDefinition;
  @Input() clearable: boolean = false;
  @Input() showCharCount: boolean = false;

  // Select/Dropdown Options
  @Input() options: SelectOption[] = [];
  @Input() searchable: boolean = true;
  @Input() hideSelectOption: boolean = false;
  @Input() lettersOnly: boolean = false;

  @Input() numericOnly: boolean = false;
  @Input() alphaOnly: boolean = false;
  @Input() alphaNumeric: boolean = false;
  @Input() noSpecialChars: boolean = false;
  @Input() allowSpaces: boolean = true;
  @Input() customPattern?: string;
  @Input() uppercase: boolean = false;
  @Input() titleCase: boolean = false;
  @Input() lowercase: boolean = false;
  @Input() preserveCase: boolean = false;
  @Input() selectedLabelClass: string = '';
  @Input() labelRightIcom?: string;
  @Input() allowHyphens: boolean = false;

  // Styling
  @Input() containerClass: string = '';
  @Input() labelAlign: 'horizontal' | 'vertical' = 'vertical';
  @Input() rounded: 'sm' | 'md' | 'lg' | 'xl' | 'full' | 'none' = 'none';

  @Input() decimalFormat: boolean = false;
  @Input() clearZeroOnFocus: boolean = false;
  @Input() formatOnBlur: boolean = false;
  @Input() decimalPlaces: number = 2;
  @Input() indiaCurrencyFormat: boolean = false;

  // Add internal state for decimal formatting
  private displayValue: string = '';
  private isDecimalField: boolean = false;

  // Events
  @Output() valueChange = new EventEmitter<any>();
  @Output() focusEvent = new EventEmitter<FocusEvent>();
  @Output() keydownEvent = new EventEmitter<KeyboardEvent>();
  @Output() labelRightIconClick = new EventEmitter<void>();
  @ViewChild('dropdownContainer') dropdownContainer!: ElementRef;
  @Input() labelHelper: string = ''; //

  // Internal State
  value: any = '';
  searchText: string = '';
  dropdownOpen: boolean = false;
  dropdownWidth: number = 0;
  dropdownTop: number = 0;
  dropdownLeft: number = 0;
  shouldOpenUpwards = false;
  showPassword: boolean = false; // Password visibility toggle

  private onChange: (value: any) => void = () => { };
  private static currentlyOpenDropdown: FormInputComponent | null = null;
  onTouched: () => void = () => { };

  get iconSize(): 'xs' | 'sm' | 'lg' {
    return 'xs';
  }

  // Get the actual input type (for password visibility toggle)
  get inputType(): string {
    if (this.type === 'password' && this.showPassword) {
      return 'text';
    }
    return this.type;
  }

  // Toggle password visibility
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  ngAfterViewInit() {
    window.addEventListener('resize', () => {
      if (this.dropdownOpen) {
        this.calculateDropdownPosition();
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    if (this.dropdownContainer && this.dropdownContainer.nativeElement.contains(target)) {
      return;
    }

    // Check if click is on the trigger button
    const triggerButton = document.getElementById(this.id);
    if (triggerButton && triggerButton.contains(target)) {
      return;
    }

    this.closeDropdown();
    if (FormInputComponent.currentlyOpenDropdown === this) {
      FormInputComponent.currentlyOpenDropdown = null;
    }
  }

  private closeDropdown(): void {
    this.dropdownOpen = false;
    this.searchText = '';
    this.focusedOptionIndex = -1;
  }

  @HostBinding('class.dropdown-open') get openClass() {
    return this.dropdownOpen;
  }

  private scrollToOption(index: number): void {
    setTimeout(() => {
      const dropdown = this.dropdownContainer?.nativeElement.querySelector('.max-h-60');
      if (!dropdown) return;

      const container = dropdown as HTMLElement;
      const allButtons = Array.from(dropdown.querySelectorAll('button')) as HTMLButtonElement[];

      if (!allButtons || allButtons.length === 0 || index < 0 || index >= allButtons.length) {
        return;
      }

      const targetButton = allButtons[index];

      // Get positions
      const containerRect = container.getBoundingClientRect();
      const buttonRect = targetButton.getBoundingClientRect();

      // Calculate if button is outside visible area
      const isAboveView = buttonRect.top < containerRect.top;
      const isBelowView = buttonRect.bottom > containerRect.bottom;

      const padding = 8;

      if (isAboveView) {
        // Button is above visible area - scroll up
        const scrollNeeded = buttonRect.top - containerRect.top - padding;
        container.scrollTop += scrollNeeded;
      } else if (isBelowView) {
        // Button is below visible area - scroll down
        const scrollNeeded = buttonRect.bottom - containerRect.bottom + padding;
        container.scrollTop += scrollNeeded;
      }
    }, 0);
  }

  public handleDropdownKeydown(event: KeyboardEvent): void {
    if (!this.dropdownOpen) return;

    const options = this.getFilteredOptionsWithSelect();
    if (!options || options.length === 0) return;

    const maxIndex = options.length - 1;

    const moveNext = () => {
      let next = this.focusedOptionIndex + 1;
      while (next <= maxIndex && options[next]?.disabled) next++;
      if (next <= maxIndex) this.focusedOptionIndex = next;
    };

    const movePrev = () => {
      let prev = this.focusedOptionIndex - 1;
      while (prev >= 0 && options[prev]?.disabled) prev--;
      if (prev >= 0) this.focusedOptionIndex = prev;
    };

    // ⚠️ CRITICAL: Prevent ALL default arrow key behavior
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Enter' ||
      event.key === 'Escape' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation(); // ⚠️ ADD THIS
    }

    switch (event.key) {
      case 'ArrowDown':
        if (this.focusedOptionIndex === -1) {
          this.focusedOptionIndex = options.findIndex((o) => !o.disabled);
        } else {
          moveNext();
        }
        this.scrollToOption(this.focusedOptionIndex);
        break;

      case 'ArrowUp':
        if (this.focusedOptionIndex === -1) {
          this.focusedOptionIndex = [...options].reverse().findIndex((o) => !o.disabled);
          this.focusedOptionIndex = maxIndex - this.focusedOptionIndex;
        } else {
          movePrev();
        }
        this.scrollToOption(this.focusedOptionIndex);
        break;

      case 'Enter':
        if (this.focusedOptionIndex >= 0 && !options[this.focusedOptionIndex]?.disabled) {
          this.selectOption(options[this.focusedOptionIndex]);
        }
        break;

      case 'Escape':
        this.closeDropdown();
        document.getElementById(this.id)?.focus();
        break;

      case 'Home':
        this.focusedOptionIndex = options.findIndex((o) => !o.disabled);
        this.scrollToOption(this.focusedOptionIndex);
        break;

      case 'End':
        for (let i = maxIndex; i >= 0; i--) {
          if (!options[i].disabled) {
            this.focusedOptionIndex = i;
            break;
          }
        }
        this.scrollToOption(this.focusedOptionIndex);
        break;

      case 'Tab':
        this.closeDropdown();
        break;
    }
  }

  allowOnlyLetters(event: KeyboardEvent) {
    const key = event.key;

    // Allow letters, Backspace, Delete, Tab, Arrow keys
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
    ];

    if (!/^[a-zA-Z]$/.test(key) && !allowedKeys.includes(key)) {
      event.preventDefault();
    }
  }

  handleLabelRightIcon() {
    this.labelRightIconClick.emit();
  }

  // ControlValueAccessor Implementation
  writeValue(value: any): void {
    if (this.uppercase && typeof value === 'string') {
      value = value.toUpperCase();
    } else if (this.titleCase && typeof value === 'string') {
      value = this.applyTitleCase(value);
    } else if (this.lowercase && typeof value === 'string') {
      value = value.toLowerCase();
    }

    // Handle Indian Currency Formatting for initial value
    if (this.indiaCurrencyFormat && value !== null && value !== undefined && value !== '') {
      const num = parseFloat(value);
      if (!isNaN(num)) {

        const formatted = new Intl.NumberFormat('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(num);
        this.value = formatted;

        return;
      }
    }

    this.value = value;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onValueChange(newValue: any): void {
    // Auto-convert to uppercase if enabled
    if (this.uppercase && typeof newValue === 'string') {
      newValue = newValue.toUpperCase();
    } else if (this.titleCase && typeof newValue === 'string') {
      newValue = this.applyTitleCase(newValue);
    } else if (this.lowercase && typeof newValue === 'string') {
      newValue = newValue.toLowerCase();
    }

    this.value = newValue;
    this.onChange(newValue);
    this.valueChange.emit(newValue);
  }

  onInputEvent(event: Event): void {
    const input = event.target as HTMLInputElement | HTMLTextAreaElement;
    let newValue = input.value;

    if (this.uppercase && typeof newValue === 'string') {
      const upperValue = newValue.toUpperCase();
      if (upperValue !== newValue) {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = upperValue;

        if (start !== null && end !== null) {
          input.setSelectionRange(start, end);
        }
        newValue = upperValue;
      }
    } else if (this.titleCase && typeof newValue === 'string') {
      const titleValue = this.applyTitleCase(newValue);
      if (titleValue !== newValue) {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = titleValue;
        if (start !== null && end !== null) {
          input.setSelectionRange(start, end);
        }
        newValue = titleValue;
      }
    } else if (this.lowercase && typeof newValue === 'string') {
      const lowerValue = newValue.toLowerCase();
      if (lowerValue !== newValue) {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = lowerValue;
        if (start !== null && end !== null) {
          input.setSelectionRange(start, end);
        }
        newValue = lowerValue;
      }
    }

    this.value = newValue;
    this.onChange(newValue);
    this.valueChange.emit(newValue);
  }

  clearValue(): void {
    this.onValueChange('');
  }

  toggleDropdown(event: Event): void {
    event.stopPropagation();

    if (!this.disabled) {
      if (
        FormInputComponent.currentlyOpenDropdown &&
        FormInputComponent.currentlyOpenDropdown !== this
      ) {
        FormInputComponent.currentlyOpenDropdown.closeDropdown();
      }

      this.dropdownOpen = !this.dropdownOpen;

      if (this.dropdownOpen) {
        FormInputComponent.currentlyOpenDropdown = this;
        this.focusedOptionIndex = -1;

        const filteredOptions = this.getFilteredOptionsWithSelect();
        const selectedIndex = filteredOptions.findIndex((opt) => opt.value === this.value);
        if (selectedIndex >= 0) {
          this.focusedOptionIndex = selectedIndex;
        }

        this.calculateDropdownPosition();

        // Auto-focus search input when dropdown opens
        if (this.searchable) {
          setTimeout(() => {
            this.searchInput?.nativeElement?.focus();
          }, 50);
        }

      } else {
        FormInputComponent.currentlyOpenDropdown = null;
        this.searchText = '';
        this.focusedOptionIndex = -1;
      }
    }
  }


  calculateDropdownPosition(): void {
    const button = document.getElementById(this.id);
    const dropdown = this.dropdownContainer.nativeElement.querySelector('.absolute') as HTMLElement;

    if (!button || !dropdown) return;

    const rect = button.getBoundingClientRect();
    const dropdownHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    this.shouldOpenUpwards = spaceBelow < dropdownHeight && spaceAbove > dropdownHeight;
    // Removed the old setTimeout focus from here
  }

  selectOption(option: SelectOption): void {
    if (!option.disabled) {
      this.onValueChange(option.value);
      this.dropdownOpen = false;
      this.searchText = '';
      this.focusedOptionIndex = -1;

      const button = document.getElementById(this.id);
      if (button) {
        button.focus();
      }
    }
  }

  getFilteredOptions(): SelectOption[] {
    if (!this.searchText.trim()) {
      return this.options;
    }
    const search = this.searchText.toLowerCase();
    return this.options.filter((opt) => opt.label.toLowerCase().includes(search));
  }

  onSelectKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      const select = event.target as HTMLSelectElement;
      select.blur();
    }
  }

  // Event Handlers
  onFocusEvent(event: FocusEvent): void {
    if (this.readonly) return;  // ← ADD THIS LINE

    const input = event.target as HTMLInputElement;
    let currentValue = (input.value || '').trim();

    if (this.indiaCurrencyFormat) {
      currentValue = currentValue.replace(/,/g, '');
    }

    // Clear 0.00 when user clicks/focuses
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
      this.value = '';
    }

    this.focusEvent.emit(event);
  }

  // In form-input.component.ts
  onBlurEvent(event: FocusEvent): void {
    if (this.formatOnBlur || this.decimalFormat || this.clearZeroOnFocus || this.indiaCurrencyFormat) {
      const input = event.target as HTMLInputElement;
      // If handling currency, cleaning includes removing commas first
      let val = input.value.toString().trim();
      if (this.indiaCurrencyFormat) {
        val = val.replace(/,/g, '');
      }

      if (!val || val === '' || val === '.' || parseFloat(val) === 0) {
        // Set to "0" for decimal fields
        const zeroVal = '0.00'; // Default to 0.00 for consistency
        this.value = zeroVal;
        input.value = zeroVal;

        // Pass numeric 0 to the control
        this.onChange(0);
        this.valueChange.emit(0);
      } else {
        // Remove any non-numeric characters except dot (already handled comma above)
        const num = parseFloat(val.replace(/[^0-9.]/g, ''));
        if (!isNaN(num)) {
          // Format for display
          let formattedView = '';
          if (this.indiaCurrencyFormat) {
            formattedView = new Intl.NumberFormat('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            }).format(num);
          } else {
            formattedView = num.toFixed(this.decimalPlaces);
          }

          this.value = formattedView;
          input.value = formattedView;

          // Pass RAW NUMBER to the model/control
          this.onChange(num);
          this.valueChange.emit(num);
        } else {
          const zeroVal = '0.00';
          this.value = zeroVal;
          input.value = zeroVal;
          this.onChange(0);
          this.valueChange.emit(0);
        }
      }
    }
    this.blurEvent.emit(event);
    this.onTouched();
  }

  onKeydownEvent(event: KeyboardEvent) {
    this.keydownEvent.emit(event);

    const key = event.key;
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'Enter',
      'Escape',
    ];

    // Skip validation for control keys
    if (allowedKeys.includes(key) || event.ctrlKey || event.metaKey) {
      return;
    }

    // Decimal field handling (numericOnly with decimal support)
    if (this.decimalFormat || this.formatOnBlur || this.clearZeroOnFocus) {
      const isDigit = /^[0-9]$/.test(key);
      if (isDigit) return;

      const isDot = key === '.';
      if (isDot) {
        const input = event.target as HTMLInputElement;
        // Allow dot only if there isn't one already
        if (input && input.value.indexOf('.') === -1) return;
      }

      event.preventDefault();
      return;
    }

    // Letters only (existing)
    if (this.lettersOnly && !/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      return;
    }

    // Numeric only
    if (this.numericOnly && !/^\d$/.test(key) && key !== '.' && !(this.allowHyphens && key === '-')) {
      event.preventDefault();
      return;
    }

    // Phone only - allow digits, +, -, (, ), spaces, and commas
    if (this.phoneOnly && !/^[\d\+\-\(\)\s,]$/.test(key)) {
      event.preventDefault();
      return;
    }

    // Alpha only (letters)
    if (this.alphaOnly && !/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      return;
    }

    // AlphaNumeric (letters + numbers)
    if (this.alphaNumeric && !/^[a-zA-Z0-9]$/.test(key)) {
      event.preventDefault();
      return;
    }

    // No special characters
    if (this.noSpecialChars && !/^[a-zA-Z0-9\s]$/.test(key)) {
      event.preventDefault();
      return;
    }

    // Block spaces if not allowed
    if (!this.allowSpaces && key === ' ') {
      event.preventDefault();
      return;
    }

    // Custom pattern
    if (this.customPattern) {
      const regex = new RegExp(this.customPattern);
      if (!regex.test(key)) {
        event.preventDefault();
        return;
      }
    }
  }

  onPaste(event: ClipboardEvent) {
    if (
      !this.numericOnly &&
      !this.alphaOnly &&
      !this.alphaNumeric &&
      !this.noSpecialChars &&
      !this.phoneOnly
    ) {
      return;
    }

    event.preventDefault();
    const pastedText = event.clipboardData?.getData('text') || '';
    let sanitized = pastedText;

    if (this.phoneOnly) {
      sanitized = pastedText.replace(/[^\d\+\-\(\)\s,]/g, '');
    } else if (this.numericOnly) {
      sanitized = this.allowHyphens
        ? pastedText.replace(/[^\d.\-]/g, '')
        : pastedText.replace(/[^\d.]/g, '');
    } else if (this.alphaOnly) {
      sanitized = pastedText.replace(/[^a-zA-Z]/g, '');
    } else if (this.alphaNumeric) {
      sanitized = pastedText.replace(/[^a-zA-Z0-9]/g, '');
    } else if (this.noSpecialChars) {
      sanitized = pastedText.replace(/[^a-zA-Z0-9\s]/g, '');
    }

    if (!this.allowSpaces) {
      sanitized = sanitized.replace(/\s/g, '');
    }

    // Auto-convert to uppercase if enabled
    if (this.uppercase) {
      sanitized = sanitized.toUpperCase();
    }

    if (sanitized) {
      // Get the input element
      const input = event.target as HTMLInputElement | HTMLTextAreaElement;
      const currentValue = this.value || '';
      const start = input.selectionStart || 0;
      const end = input.selectionEnd || 0;

      // Replace selected text with sanitized paste
      const newValue = currentValue.substring(0, start) + sanitized + currentValue.substring(end);

      this.onValueChange(newValue);

      // Restore cursor position after paste
      setTimeout(() => {
        const newCursorPos = start + sanitized.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    }
  }

  // Styling Methods
  getInputClasses(): string {
    const baseClasses = ['border', 'transition-all', 'duration-200', 'focus:outline-none'];

    // Handle showRequired state
    if (this.showRequired) {
      baseClasses.push('!border-red-500 ring-red-500');
    }

    // Text Alignment
    if (this.textAlign === 'right') {
      baseClasses.push('text-right');
    } else if (this.textAlign === 'center') {
      baseClasses.push('text-center');
    } else {
      baseClasses.push('text-left');
    }

    if (this.decimalFormat || this.formatOnBlur || this.clearZeroOnFocus) {
      baseClasses.push('placeholder-gray-400');
    } else {
      baseClasses.push('placeholder-gray-400');
    }

    // Size Classes
    const sizeClasses = {
      sm: 'px-2 py-2 text-xs',
      md: 'px-3 py-2 text-xs',
      lg: 'px-4 py-2 text-sm',
    };
    baseClasses.push(sizeClasses[this.size]);

    // Rounded Classes
    const roundedClasses = {
      none: 'rounded-none',
      sm: 'rounded-md',
      md: 'rounded-lg',
      lg: 'rounded-xl',
      xl: 'rounded-2xl',
      full: 'rounded-full',
    };
    baseClasses.push(roundedClasses[this.rounded]);

    // Icon Padding
    if (this.prefixIcon) {
      baseClasses.push('pl-10');
    }
    if (
      this.suffixIcon ||
      this.clearable ||
      this.loading ||
      this.type === 'select' ||
      this.type === 'dropdown'
    ) {
      baseClasses.push('pr-10');
    }

    // Variant & State Classes
    if (this.disabled) {
      baseClasses.push('bg-gray-50 text-black cursor-not-allowed border-gray-200 opacity-100');
    } else if (this.readonly) {
      baseClasses.push('bg-gray-50 text-black border-gray-200 cursor-not-allowed');
    } else if (this.error) {
      baseClasses.push(
        'border-red-300 bg-red-50 text-red-900 placeholder-red-300 focus:ring-2 focus:ring-red-500 focus:border-transparent',
      );
    } else {
      switch (this.variant) {
        case 'outlined':
          baseClasses.push(
            'bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500',
          );
          break;
        case 'filled':
          baseClasses.push(
            'bg-gray-100 border-transparent hover:bg-gray-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500',
          );
          break;
        case 'flushed':
          baseClasses.push(
            'bg-transparent border-0 border-b-2 border-gray-300 rounded-none hover:border-gray-400 focus:border-blue-500 px-0',
          );
          break;
        default:
          baseClasses.push(
            'bg-white border-gray-200 hover:border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
          );
      }
    }

    return baseClasses.join(' ');
  }

  ngOnDestroy() {
    if (FormInputComponent.currentlyOpenDropdown === this) {
      FormInputComponent.currentlyOpenDropdown = null;
    }
  }

  // Update ngOnInit to handle decimal setup
  ngOnInit() {
    this.isDecimalField = this.decimalFormat || this.clearZeroOnFocus || this.formatOnBlur || this.indiaCurrencyFormat;

    if (typeof document !== 'undefined') {
      window.addEventListener(
        'scroll',
        (event) => {
          const target = event.target as HTMLElement;

          if (this.dropdownContainer && this.dropdownContainer.nativeElement.contains(target)) {
            return;
          }

          if (this.dropdownOpen) {
            this.closeDropdown();
            if (FormInputComponent.currentlyOpenDropdown === this) {
              FormInputComponent.currentlyOpenDropdown = null;
            }
          }
        },
        true,
      );
    }
  }

  hasValue(): boolean {
    return this.value !== null && this.value !== undefined && this.value !== '';
  }

  getOptionsWithSelect(): SelectOption[] {
    if (this.options.length > 0 && this.options[0].value === '') {
      return this.options;
    }

    if (this.hideSelectOption) {
      return this.options;
    }

    const selectOption: SelectOption = {
      value: '',
      label: this.placeholder || '--Select--',
    };

    return [selectOption, ...this.options];
  }

  // method for filtered options with select
  getFilteredOptionsWithSelect(): SelectOption[] {
    let allOptions = this.getOptionsWithSelect();

    if (!this.searchText.trim()) {
      return allOptions;
    }

    const search = this.searchText.toLowerCase();
    const filtered = allOptions.filter((opt) => {
      if (opt.value === '') {
        return true;
      }
      return opt.label.toLowerCase().includes(search);
    });

    return filtered;
  }

  // Update getSelectedLabel() method:
  getSelectedLabel(): string {
    if (!this.hasValue()) {
      return this.placeholder || '--Select--';
    }

    const allOptions = this.getOptionsWithSelect();
    const selected = allOptions.find((opt) => opt.value === this.value);

    if (selected) {
      if (selected.value === '') {
        return selected.label;
      }

      if (this.uppercase) {
        return selected.label.toUpperCase();
      }

      return this.getDisplayLabel(selected.label);
    }

    return this.placeholder || '--Select--';
  }

  private applyTitleCase(value: string): string {
    if (!value) return value;
    return value
      .toLowerCase()
      .replace(/(^\w|[\s.]+\w)/g, c => c.toUpperCase());
  }

  private toTitleCase(str: string): string {
    if (!str) return '';
    return str
      .toLowerCase()
      .replace(/(^\w|[\s._]+\w)/g, c => c.toUpperCase());
  }

  public getDisplayLabel(label: string): string {
    if (!label) return '';
    if (label.startsWith('--') && label.endsWith('--')) {
      return label;
    }

    if (this.uppercase) {
      return label.toUpperCase();
    }

    if ((this.type === 'dropdown' || this.type === 'select') && !this.preserveCase) {
      return this.toTitleCase(label);
    }

    return label;
  }
}
