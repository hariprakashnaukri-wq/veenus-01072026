import {
  ChangeDetectorRef,
  Component,
  Input,
  Output,
  EventEmitter,
  forwardRef,
  HostListener,
  ElementRef,
  ViewChild,
  inject,
  OnInit,
  OnDestroy,
  Injectable,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, Subscription } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DatePickerRegistryService {
  readonly closeAll$ = new Subject<string>();
}

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './app-date-picker.html',
  styles: [
    `
      :host {
        display: block;
        position: relative;
      }

      @keyframes dp-fadein {
        from {
          opacity: 0;
          transform: translateY(-6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .dp-popup {
        animation: dp-fadein 0.14s ease-out;
        min-width: 240px;
      }

      .day-btn {
        border-radius: 9999px !important;
        outline: none;
      }

      .no-scrollbar::-webkit-scrollbar {
        display: none;
      }
      .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
    `,
  ],
})
export class DatePickerComponent implements ControlValueAccessor, OnInit, OnDestroy {
  @Input() id = `dp-${Math.random().toString(36).slice(2, 11)}`;
  @Input() label = '';
  @Input() placeholder = 'Select date';
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() required = false;
  @Input() error = false;
  @Input() errorMessage = '';
  @Input() helperText = '';
  @Input() showRequired = false;
  @Input() validationError = '';
  @Input() validation = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() rounded: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full' = 'none';
  @Input() min?: string;
  @Input() max?: string;

  @Output() valueChange = new EventEmitter<string>();

  @ViewChild('editInput') editInputRef!: ElementRef<HTMLInputElement>;

  // Popup position (fixed)
  popupTop = 0;
  popupLeft = 0;
  popupWidth = 280;

  isOpen = false;
  isEditMode = false;
  editText = '';
  displayText = '';
  hasValue = false;
  editInvalid = false;

  viewDate: Date = new Date();
  selectedDate: Date | null = null;
  viewMode: 'days' | 'months' | 'years' = 'days';
  yearRangeStart = 0;

  private prevDigitLen = 0;
  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  private el = inject(ElementRef);
  private cdr = inject(ChangeDetectorRef);
  private registry = inject(DatePickerRegistryService);
  private closeSub!: Subscription;

  readonly WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  readonly MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  readonly MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  ngOnInit(): void {
    const today = new Date();
    this.viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
    this.yearRangeStart = today.getFullYear() - 5;

    // Close this picker when any other picker opens
    this.closeSub = this.registry.closeAll$.subscribe((exceptId) => {
      if (exceptId !== this.id && this.isOpen) {
        this.isOpen = false;
        this.cdr.markForCheck();
      }
    });
  }

  ngOnDestroy(): void {
    this.closeSub?.unsubscribe();
  }

  // ControlValueAccessor
  writeValue(value: string | null): void {
    if (!value) {
      this.selectedDate = null;
      this.displayText = '';
      this.hasValue = false;
      this.cdr.markForCheck();
      return;
    }
    const d = this.parseISO(value);
    if (d) {
      this.selectedDate = d;
      this.displayText = this.formatDisplay(d);
      this.hasValue = true;
      this.viewDate = new Date(d.getFullYear(), d.getMonth(), 1);
    }
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  // Single click → open calendar | Double click → edit mode
  onTriggerClick(): void {
    if (this.disabled || this.readonly || this.isEditMode) return;
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.viewMode = 'days';

      // Notify all other pickers to close
      this.registry.closeAll$.next(this.id);

      // Calculate fixed popup position from trigger button
      const trigger = this.el.nativeElement.querySelector('button[id]') as HTMLElement;
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const popupHeight = 320;
        this.popupWidth = Math.max(rect.width, 280);
        this.popupLeft = rect.left;
        // Open upward if not enough space below
        if (spaceBelow < popupHeight && rect.top > popupHeight) {
          this.popupTop = rect.top - popupHeight;
        } else {
          this.popupTop = rect.bottom + 4;
        }
      }
    }
  }

  onTriggerDblClick(): void {
    if (this.disabled || this.readonly) return;
    this.isOpen = false;
    this.isEditMode = true;
    this.editInvalid = false;
    this.editText = this.hasValue ? this.displayText : '';
    this.prevDigitLen = this.editText.replace(/\D/g, '').length;
    setTimeout(() => this.editInputRef?.nativeElement.focus(), 30);
  }

  // Edit mode — auto-insert hyphens: DD-MM-YYYY
  onEditInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let rawDigits = input.value.replace(/\D/g, '').slice(0, 8);
    const isAdding = rawDigits.length > this.prevDigitLen;

    if (isAdding) {
      const validated = this.validateAndFilterDigits(rawDigits);
      this.editInvalid = validated !== rawDigits;
      rawDigits = validated;
    } else {
      this.editInvalid = false;
    }

    this.prevDigitLen = rawDigits.length;
    const fmt = this.buildFormattedDate(rawDigits, isAdding);
    this.editText = fmt;
    input.value = fmt;
    input.setSelectionRange(fmt.length, fmt.length);

    if (rawDigits.length === 8) {
      const d = parseInt(rawDigits.slice(0, 2), 10);
      const m = parseInt(rawDigits.slice(2, 4), 10);
      const y = parseInt(rawDigits.slice(4, 8), 10);
      const date = new Date(y, m - 1, d);
      if (date.getDate() === d && date.getMonth() === m - 1 && date.getFullYear() === y) {
        this.applyDate(date);
        this.editInvalid = false;
        this.isEditMode = false;
      }
    }
  }

  private validateAndFilterDigits(digits: string): string {
    if (digits.length === 0) return '';
    const pos = digits.length - 1;
    const newDigitNum = parseInt(digits[pos], 10);

    if (pos === 0) {
      if (newDigitNum > 3) return '';
    } else if (pos === 1) {
      const day = parseInt(digits.slice(0, 2), 10);
      if (day < 1 || day > 31) return digits.slice(0, 1);
    } else if (pos === 2) {
      if (newDigitNum > 1) return digits.slice(0, 2);
    } else if (pos === 3) {
      const month = parseInt(digits.slice(2, 4), 10);
      if (month < 1 || month > 12) return digits.slice(0, 3);
    } else if (pos === 7) {
      const year = parseInt(digits.slice(4, 8), 10);
      if (year > new Date().getFullYear() + 200) return digits.slice(0, 4);
    }

    return digits;
  }

  private buildFormattedDate(digits: string, isAdding: boolean): string {
    if (digits.length < 2) return digits;
    if (digits.length === 2) return isAdding ? `${digits}-` : digits;
    if (digits.length < 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    if (digits.length === 4) {
      return isAdding
        ? `${digits.slice(0, 2)}-${digits.slice(2, 4)}-`
        : `${digits.slice(0, 2)}-${digits.slice(2, 4)}`;
    }
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
  }

  onEditKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.commitEditText();
    } else if (event.key === 'Escape') {
      this.isEditMode = false;
      this.editInvalid = false;
      this.editText = '';
    }
  }

  onEditBlur(): void {
    setTimeout(() => {
      if (this.isEditMode) this.commitEditText();
    }, 150);
  }

  private commitEditText(): void {
    const digits = (this.editText || '').replace(/\D/g, '');
    if (digits.length === 8) {
      const d = parseInt(digits.slice(0, 2), 10);
      const m = parseInt(digits.slice(2, 4), 10);
      const y = parseInt(digits.slice(4, 8), 10);
      const date = new Date(y, m - 1, d);
      if (date.getDate() === d && date.getMonth() === m - 1 && date.getFullYear() === y) {
        this.applyDate(date);
      }
    }
    this.isEditMode = false;
    this.editInvalid = false;
  }

  // Calendar navigation
  prevMonth(): void {
    if (this.viewMode === 'days') {
      const d = new Date(this.viewDate);
      d.setMonth(d.getMonth() - 1);
      this.viewDate = d;
    } else if (this.viewMode === 'years') {
      this.yearRangeStart -= 12;
    }
  }

  nextMonth(): void {
    if (this.viewMode === 'days') {
      const d = new Date(this.viewDate);
      d.setMonth(d.getMonth() + 1);
      this.viewDate = d;
    } else if (this.viewMode === 'years') {
      this.yearRangeStart += 12;
    }
  }

  toggleViewMode(): void {
    if (this.viewMode === 'days') {
      this.viewMode = 'months';
    } else if (this.viewMode === 'months') {
      this.yearRangeStart = this.viewDate.getFullYear() - 5;
      this.viewMode = 'years';
    } else {
      this.viewMode = 'days';
    }
  }

  selectMonth(month: number): void {
    this.viewDate = new Date(this.viewDate.getFullYear(), month, 1);
    this.viewMode = 'days';
  }

  selectYear(year: number): void {
    this.viewDate = new Date(year, this.viewDate.getMonth(), 1);
    this.viewMode = 'months';
  }

  get yearRange(): number[] {
    return Array.from({ length: 12 }, (_, i) => this.yearRangeStart + i);
  }

  get calendarDays(): Date[] {
    const year = this.viewDate.getFullYear();
    const month = this.viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const cells: Date[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push(new Date(year, month - 1, daysInPrevMonth - i));
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      cells.push(new Date(year, month + 1, d));
    }
    return cells;
  }

  isCurrentMonth(date: Date): boolean {
    return date.getMonth() === this.viewDate.getMonth() &&
      date.getFullYear() === this.viewDate.getFullYear();
  }

  isSelected(date: Date): boolean {
    return !!this.selectedDate && this.isSameDay(date, this.selectedDate);
  }

  isToday(date: Date): boolean {
    return this.isSameDay(date, new Date());
  }

  isDisabledDate(date: Date): boolean {
    const norm = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const t = norm(date);
    if (this.min) {
      const minD = this.parseISO(this.min);
      if (minD && t < norm(minD)) return true;
    }
    if (this.max) {
      const maxD = this.parseISO(this.max);
      if (maxD && t > norm(maxD)) return true;
    }
    return false;
  }

  selectDay(date: Date): void {
    if (this.isDisabledDate(date)) return;
    if (!this.isCurrentMonth(date)) {
      this.viewDate = new Date(date.getFullYear(), date.getMonth(), 1);
    }
    this.applyDate(date);
    this.isOpen = false;
    this.onTouched();
  }

  goToToday(): void {
    const today = new Date();
    if (!this.isDisabledDate(today)) {
      this.applyDate(today);
      this.isOpen = false;
    } else {
      this.viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
      this.viewMode = 'days';
    }
    this.onTouched();
  }

  cancelPicker(): void {
    this.isOpen = false;
    this.onTouched();
  }

  clearDate(): void {
    this.selectedDate = null;
    this.displayText = '';
    this.hasValue = false;
    this.onChange('');
    this.valueChange.emit('');
    this.isOpen = false;
  }

  private applyDate(date: Date): void {
    this.selectedDate = date;
    this.displayText = this.formatDisplay(date);
    this.hasValue = true;
    const iso = this.formatISO(date);
    this.onChange(iso);
    this.valueChange.emit(iso);
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  formatDisplay(date: Date): string {
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${d}-${m}-${date.getFullYear()}`;
  }

  private formatISO(date: Date): string {
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${date.getFullYear()}-${m}-${d}`;
  }

  private parseISO(str: string): Date | null {
    if (!str) return null;
    const parts = str.split('-');
    if (parts.length !== 3) return null;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const date = new Date(y, m, d);
    return (date.getFullYear() === y && date.getMonth() === m && date.getDate() === d)
      ? date : null;
  }

  get triggerClasses(): string {
    const sizes: Record<string, string> = {
      sm: 'px-2 py-1.5 text-xs',
      md: 'px-3 py-1 text-sm',
      lg: 'px-3 py-1.5 text-sm',
    };
    const rounds: Record<string, string> = {
      none: 'border-five',
      sm: 'rounded-md',
      md: 'rounded-lg',
      lg: 'rounded-xl',
      xl: 'rounded-2xl',
      full: 'rounded-full',
    };

    let cls = `w-full flex items-center justify-between border transition-all duration-200 focus:outline-none ${sizes[this.size]} ${rounds[this.rounded]}`;

    if (this.disabled) {
      cls += ' bg-gray-50 text-black cursor-not-allowed border-gray-200 opacity-100';
    } else if (this.readonly) {
      cls += ' bg-gray-50 text-black border-gray-200 cursor-not-allowed';
    } else if (this.showRequired || this.error) {
      cls += ' bg-white !border-red-500 ring-1 ring-red-500 shadow-md';
    } else if (this.isOpen) {
      cls += ' bg-white border-blue-500 ring-2 ring-blue-100';
    } else {
      cls += ' bg-white border-gray-200 hover:border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 cursor-pointer';
    }

    return cls;
  }

  get editInputClasses(): string {
    const sizes: Record<string, string> = {
      sm: 'px-2 py-1.5 text-xs',
      md: 'px-3 py-2 text-sm',
      lg: 'px-3 py-1.5 text-sm',
    };
    const rounds: Record<string, string> = {
      none: 'border-five',
      sm: 'rounded-md',
      md: 'rounded-lg',
      lg: 'rounded-xl',
      xl: 'rounded-2xl',
      full: 'rounded-full',
    };
    const borderCls = (this.editInvalid || this.showRequired)
      ? 'border-red-500 ring-1 ring-red-500 shadow-md'
      : 'border-blue-500 ring-2 ring-blue-100';
    return `w-full border ${borderCls} bg-white focus:outline-none transition-all duration-200 text-gray-800 ${sizes[this.size]} ${rounds[this.rounded]}`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const hostContains = this.el.nativeElement.contains(target);
    // Also check if click is inside the fixed popup (which is outside :host)
    const clickedInsidePopup = !!(target as HTMLElement).closest?.('.dp-popup');

    if (!hostContains && !clickedInsidePopup) {
      if (this.isOpen) {
        this.isOpen = false;
        this.onTouched();
        this.cdr.markForCheck();
      }
      if (this.isEditMode) {
        this.commitEditText();
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.onTouched();
    }
    if (this.isEditMode) {
      this.isEditMode = false;
    }
  }
}