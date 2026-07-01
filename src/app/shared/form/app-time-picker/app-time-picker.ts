import {
  Component,
  Input,
  Output,
  EventEmitter,
  forwardRef,
  HostListener,
  ElementRef,
  ViewChild,
  OnInit,
  inject,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

export interface TimeValue {
  hours: number;
  minutes: number;
  seconds: number;
  ampm: 'AM' | 'PM';
  formatted: string;
  value24h: string;
}

@Component({
  selector: 'app-time-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './app-time-picker.html',
})
export class TimePickerComponent implements ControlValueAccessor, OnInit {
  // Inputs
  @Input() id = `tp-${Math.random().toString(36).slice(2, 11)}`;
  @Input() label = '';
  @Input() placeholder = 'Select time';
  @Input() showSeconds = false;
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() required = false;
  @Input() error = false;
  @Input() errorMessage = '';
  @Input() helperText = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() rounded: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full' = 'md';

  @Output() timeChange = new EventEmitter<TimeValue>();

  // ViewChilds
  @ViewChild('hourScroll') hourScrollRef!: ElementRef<HTMLDivElement>;
  @ViewChild('minScroll') minScrollRef!: ElementRef<HTMLDivElement>;
  @ViewChild('secScroll') secScrollRef!: ElementRef<HTMLDivElement>;

  // State
  isOpen = false;
  selectedHour: number | null = null;
  selectedMinute: number | null = null;
  selectedSecond: number | null = null;
  selectedAmPm: 'AM' | 'PM' = 'AM';
  displayText = '';
  hasValue = false;

  hourList: number[] = [12, ...Array.from({ length: 11 }, (_, i) => i + 1)];
  minuteList: number[] = Array.from({ length: 60 }, (_, i) => i);
  secondList: number[] = Array.from({ length: 60 }, (_, i) => i);

  private onChange: (value: string) => void = () => { };
  private onTouched: () => void = () => { };

  private elementRef = inject(ElementRef);

  ngOnInit(): void {
    // Only 12h format for staff attendance
  }

  // ==================== ControlValueAccessor ====================
  writeValue(value: string | null): void {
    if (!value) {
      this.clear();
      return;
    }
    this.parse24hString(value);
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

  // ==================== Helpers ====================
  pad(n: number): string {
    return String(n).padStart(2, '0');
  }


  // ==================== CLOSE & CONFIRM LOGIC ====================

closePicker(confirmSelection: boolean = true): void {
  if (!this.isOpen) return;

  if (confirmSelection &&
    this.selectedHour !== null &&
    this.selectedMinute !== null) {
    this.confirm();
  }

  this.isOpen = false;  // ← ADD THIS LINE
  this.onTouched();
}


  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.closePicker(true);
    }
  }


  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.closePicker(false);
    }
  }

  togglePicker(): void {
    if (this.disabled || this.readonly) return;

    if (this.isOpen) {
      this.closePicker(true);
    } else {
      this.isOpen = true;
      setTimeout(() => this.scrollToSelected(), 100);
    }
  }


  selectHour(h: number): void { this.selectedHour = h; }
  selectMinute(m: number): void { this.selectedMinute = m; }
  selectSecond(s: number): void { this.selectedSecond = s; }
  selectAmPm(ap: 'AM' | 'PM'): void { this.selectedAmPm = ap; }

  setNow(): void {
    const now = new Date();
    let h = now.getHours();
    this.selectedMinute = now.getMinutes();
    this.selectedSecond = this.showSeconds ? now.getSeconds() : 0;
    this.selectedAmPm = h >= 12 ? 'PM' : 'AM';
    this.selectedHour = h % 12 || 12;

    setTimeout(() => this.scrollToSelected(), 50);
  }
  
confirm(): void {
  if (this.selectedHour === null || this.selectedMinute === null) return;

  const sec = this.showSeconds ? (this.selectedSecond ?? 0) : 0;
  const tv = this.buildTimeValue(this.selectedHour, this.selectedMinute, sec);

  this.displayText = tv.formatted;
  this.hasValue = true;
  this.onChange(tv.value24h);
  this.timeChange.emit(tv);

  this.isOpen = false;  // ← CHANGE: set directly instead of calling closePicker()
  this.onTouched();
}

  private buildTimeValue(h12: number, m: number, s: number): TimeValue {
    const h24 = this.selectedAmPm === 'AM' ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);

    const secPart = this.showSeconds ? `:${this.pad(s)}` : '';
    const formatted = `${this.pad(h12)}:${this.pad(m)}${secPart} ${this.selectedAmPm}`;
    const value24h = `${this.pad(h24)}:${this.pad(m)}:${this.pad(s)}`;

    return { hours: h24, minutes: m, seconds: s, ampm: this.selectedAmPm, formatted, value24h };
  }

  private parse24hString(str: string): void {
    const parts = str.split(':');
    if (parts.length < 2) return;

    const h24 = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const s = parts[2] ? parseInt(parts[2], 10) : 0;

    this.selectedMinute = m;
    this.selectedSecond = s;
    this.selectedAmPm = h24 >= 12 ? 'PM' : 'AM';
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    this.selectedHour = h12;

    const tv = this.buildTimeValue(h12, m, s);
    this.displayText = tv.formatted;
    this.hasValue = true;
  }

  private clear(): void {
    this.selectedHour = null;
    this.selectedMinute = null;
    this.selectedSecond = null;
    this.displayText = '';
    this.hasValue = false;
  }

  private scrollToSelected(): void {
    const scroll = (ref: ElementRef<HTMLDivElement> | undefined, val: number | null) => {
      if (!ref || val === null) return;
      const items = ref.nativeElement.querySelectorAll<HTMLDivElement>('[data-val]');
      items.forEach(item => {
        if (parseInt(item.dataset['val'] || '0') === val) {
          item.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
    };

    scroll(this.hourScrollRef, this.selectedHour);
    scroll(this.minScrollRef, this.selectedMinute);
    scroll(this.secScrollRef, this.selectedSecond);
  }

  get previewText(): string {
    const h = this.selectedHour !== null ? this.pad(this.selectedHour) : '--';
    const m = this.selectedMinute !== null ? this.pad(this.selectedMinute) : '--';
    const s = this.showSeconds ? `:${this.selectedSecond !== null ? this.pad(this.selectedSecond) : '--'}` : '';
    return `${h}:${m}${s} ${this.selectedAmPm}`;
  }

  get triggerClasses(): string {
    let base = 'w-full px-4 py-3 text-sm border rounded-lg transition-all duration-200 bg-white text-left font-medium';

    if (this.disabled || this.readonly) {
      base += ' bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed';
    } else if (this.error) {
      base += ' border-red-500 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-200';
    } else if (this.isOpen) {
      base += ' border-blue-500 ring-2 ring-blue-200';
    } else {
      base += ' border-gray-300 hover:border-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200';
    }

    return base;
  }
}
