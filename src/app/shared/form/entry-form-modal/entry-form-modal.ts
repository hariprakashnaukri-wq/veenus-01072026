import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormInputComponent } from '../form-input/form-input';

export interface EntryFormField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'dropdown' | 'readonly';
  placeholder?: string;
  required?: boolean;
  options?: { value: any; label: string }[];
  width?: 'full' | 'half' | 'third' | 'quarter';
  readonly?: boolean;
  suffix?: string;
  searchable?: boolean;
}

export interface EntryFormConfig {
  title: string;
  submitLabel?: string;
  fields: EntryFormField[];
}

@Component({
  selector: 'app-entry-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, FormInputComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 z-[9998] flex items-center justify-center p-4"
      style="background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px);"
      (click)="onBackdropClick($event)"
    >
      <!-- Modal Panel -->
      <div
        class="bg-white w-full max-w-4xl max-h-[90vh] flex flex-col"
        style="border-radius: 12px; box-shadow: 0 25px 60px rgba(0,0,0,0.25); animation: modalSlideIn 0.22s cubic-bezier(.16,1,.3,1); overflow: visible;"
        (click)="$event.stopPropagation()"
      >
        <!-- Header -->
        <div
          class="px-6 py-3 flex items-center justify-between shrink-0"
          style="background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 60%, #3b82f6 100%); border-radius: 12px 12px 0 0;"
        >
          <div class="flex items-center gap-3">
            <!-- Icon bubble -->
            <div
              class="flex items-center justify-center"
              style="width:32px; height:32px; background:rgba(255,255,255,0.15); border-radius:8px; border:1px solid rgba(255,255,255,0.25);"
            >
              <i class="fa-solid fa-plus text-white" style="font-size:12px!important;"></i>
            </div>
            <div class="flex flex-col items-start">
              <span class="text-white font-semibold" style="font-size:13px; letter-spacing:0.02em;">{{ config.title }}</span>
              <span class="text-blue-200" style="font-size:11px;">Fill in the details below and click Add to List</span>
            </div>
          </div>

          <button
            type="button"
            (click)="onClose()"
            class="flex items-center justify-center text-white transition-all focus:outline-none"
            style="width:28px; height:28px; background:rgba(255,255,255,0.12); border-radius:6px; border:1px solid rgba(255,255,255,0.2);"
            title="Close"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Subtle divider line -->
        <div style="height:3px; background: linear-gradient(90deg, #2563eb, #60a5fa, #e0f2fe);"></div>

        <!-- Body -->
        <div class="flex-1" style="padding: 20px 24px 8px 24px; background:#f8fafc; overflow: visible; position: relative;">
          <div class="grid grid-cols-12 gap-x-4 gap-y-4">
            <ng-container *ngFor="let field of config?.fields">
              <div [ngClass]="getColClass(field.width)">

              <div class="flex flex-row items-center justify-between">
                <!-- Label -->
                <label
                  class="block font-semibold mb-1"
                  style="font-size:11px; color:#475569; letter-spacing:0.04em; text-transform:uppercase;"
                >
                  {{ field.label }}
                  <span *ngIf="field.required" style="color:#ef4444; margin-left:2px;">*</span>
                </label>

                                <!-- Validation message -->
                <span *ngIf="validationErrors[field.key]" style="color:#ef4444; font-size:10px;">
                  {{ validationErrors[field.key] }}
                </span>
              </div>

                <!-- Searchable Dropdown -->
                <ng-container *ngIf="field.type === 'dropdown' && field.searchable">
                  <app-form-input
                    type="dropdown"
                    [options]="field.options || []"
                    [searchable]="true"
                    [required]="!!field.required"
                    [(ngModel)]="formData[field.key]"
                    [name]="field.key + '_search'"
                    (valueChange)="formData[field.key] = $event; onFieldChange(field.key, $event)"
                  ></app-form-input>
                </ng-container>

                <!-- Plain Dropdown -->
                <ng-container *ngIf="field.type === 'dropdown' && !field.searchable">
                  <select
                    [(ngModel)]="formData[field.key]"
                    (ngModelChange)="onFieldChange(field.key, $event)"
                    [name]="field.key"
                    class="w-full transition-all focus:outline-none outline-0!"
                    style="height:34px; padding:0 10px; border-radius:7px; font-size:12px!important; color:#0f172a; background:#fff;
                      border: 1.5px solid; border-color: {{ validationErrors[field.key] ? '#ef4444' : '#cbd5e1' }};
                      box-shadow: 0 1px 3px rgba(0,0,0,0.06);"
                    [ngClass]="{'border-red-400': validationErrors[field.key]}"
                  >
                    <option value="">-- Select --</option>
                    <option *ngFor="let opt of field.options" [value]="opt.value">{{ opt.label }}</option>
                  </select>
                </ng-container>

                <!-- Readonly -->
                <ng-container *ngIf="field.type === 'readonly'">
                  <input
                    type="text"
                    [value]="getDisplayValue(field)"
                    readonly
                    class="w-full text-right outline-0!"
                    style="height:34px; padding:0 10px; border-radius:7px; font-size:12px!important; font-weight:600;
                      color:#334155; background:#f1f5f9; border:1.5px solid #e2e8f0;
                      box-shadow:inset 0 1px 2px rgba(0,0,0,0.04); cursor:not-allowed;"
                  />
                </ng-container>

                <!-- Number -->
                <ng-container *ngIf="field.type === 'number'">
                  <input
                    type="text"
                    [(ngModel)]="formData[field.key]"
                    [name]="field.key"
                    [placeholder]="field.placeholder || '0.00'"
                    (focus)="onNumericFocus($event)"
                    (input)="onNumericInput($event, field.key)"
                    (blur)="onNumericBlur($event, field.key)"
                    (keydown)="blockNonNumeric($event)"
                    [disabled]="isFieldDisabled(field.key)"
                    class="w-full text-right transition-all focus:outline-none outline-0!"
                    style="height:34px; padding:0 10px; border-radius:7px; font-size:12px!important; color:#0f172a; background:#fff;
                      border:1.5px solid #cbd5e1; box-shadow:0 1px 3px rgba(0,0,0,0.06);"
                    [ngClass]="{
                      '!border-red-400 !ring-1 !ring-red-300': validationErrors[field.key],
                      '!bg-gray-100 !cursor-not-allowed !opacity-60': isFieldDisabled(field.key)
                    }"
                  />
                </ng-container>

                <!-- Text -->
                <ng-container *ngIf="field.type === 'text'">
                  <input
                    type="text"
                    [(ngModel)]="formData[field.key]"
                    [name]="field.key"
                    [placeholder]="field.placeholder || '-'"
                    class="w-full transition-all focus:outline-none"
                    style="height:34px; padding:0 10px; border-radius:7px; font-size:12px!important; color:#0f172a; background:#fff;
                      border:1.5px solid #cbd5e1; box-shadow:0 1px 3px rgba(0,0,0,0.06);"
                    [ngClass]="{'!border-red-400 !ring-1 !ring-red-300': validationErrors[field.key]}"
                  />
                </ng-container>


              </div>
            </ng-container>
          </div>
        </div>

        <!-- Footer -->
        <div
          class="flex items-center justify-end shrink-0"
          style="padding:14px 24px; background:#fff; border-top:1px solid #e2e8f0; border-radius: 0 0 12px 12px;"
        >
          <!-- Buttons -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="onClose()"
              class="flex items-center gap-1.5 font-medium transition-all focus:outline-none"
              style="height:34px; padding:0 16px; border-radius:7px; font-size:12px!important; color:#475569;
                background:#fff; border:1.5px solid #cbd5e1; box-shadow:0 1px 2px rgba(0,0,0,0.05);"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
              Cancel
            </button>
            <button
              type="button"
              (click)="onSubmit()"
              class="flex items-center gap-2 font-semibold text-white transition-all focus:outline-none"
              style="height:34px; padding:0 20px; border-radius:7px; font-size:12px!important;
                background: linear-gradient(135deg, #1d4ed8, #2563eb);
                border:1.5px solid #1d4ed8;
                box-shadow: 0 2px 8px rgba(37,99,235,0.35);"
            >
              <i class="fa-solid fa-plus" style="font-size:10px;"></i>
              {{ config.submitLabel || 'Add to List' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <style>
      @keyframes modalSlideIn {
        from { opacity: 0; transform: translateY(-16px) scale(0.97); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }
      app-entry-form-modal select:focus,
      app-entry-form-modal input:not([readonly]):focus {
        border-color: #3b82f6 !important;
        box-shadow: 0 0 0 3px rgba(59,130,246,0.15) !important;
      }
      app-entry-form-modal select option {
        font-size: 12px;
      }
      app-entry-form-modal button:hover {
        filter: brightness(0.96);
      }
    </style>
  `,
})
export class EntryFormModal implements OnChanges {
  @Input() isOpen: boolean = false;
  @Input() config!: EntryFormConfig;
  @Input() initialData: Record<string, any> = {};

  @Output() submitted = new EventEmitter<Record<string, any>>();
  @Output() closed = new EventEmitter<void>();
  @Output() fieldChanged = new EventEmitter<{ key: string; value: any; formData: Record<string, any> }>();

  formData: Record<string, any> = {};
  validationErrors: Record<string, string> = {};

  constructor(private cdr: ChangeDetectorRef) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.resetForm();
    }
    if (changes['initialData']) {
      Object.assign(this.formData, this.initialData);
    }
  }

  resetForm(): void {
    this.formData = {};
    this.validationErrors = {};
    this.config?.fields.forEach(f => {
      this.formData[f.key] = this.initialData[f.key] ?? (f.type === 'number' ? null : '');
    });
    this.cdr.detectChanges();
  }

  patchField(key: string, value: any): void {
    this.formData[key] = value;
    this.cdr.detectChanges();
  }

  patchFields(data: Record<string, any>): void {
    Object.assign(this.formData, data);
    this.cdr.detectChanges();
  }

  isSGstField(key: string): boolean {
    return key === 'sGstPercent';
  }

  isIGstField(key: string): boolean {
    return key === 'iGstPercent';
  }

  isFieldDisabled(key: string): boolean {
    if (key === 'sGstPercent') {
      return (parseFloat(this.formData['iGstPercent']) || 0) > 0;
    }
    if (key === 'iGstPercent') {
      return (parseFloat(this.formData['sGstPercent']) || 0) > 0;
    }
    return false;
  }

  getDisplayValue(field: EntryFormField): string {
    const val = this.formData[field.key];
    if (val === null || val === undefined || val === '') return '0.00';
    const num = parseFloat(String(val));
    return isNaN(num) ? String(val) : num.toFixed(2);
  }

  getColClass(width?: string): string {
    switch (width) {
      case 'full': return 'col-span-12';
      case 'half': return 'col-span-6';
      case 'third': return 'col-span-4';
      case 'quarter': return 'col-span-3';
      case 'second': return 'col-span-2';
      case 'one': return 'col-span-1';
      default: return 'col-span-3';
    }
  }

  onFieldChange(key: string, value: any): void {
    this.validationErrors[key] = '';
    this.fieldChanged.emit({ key, value, formData: { ...this.formData } });
  }

  onNumericFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    const v = input.value;
    if (v === '0' || v === '0.0' || v === '0.00' || parseFloat(v) === 0) {
      input.value = '';
    }
  }

  onNumericInput(event: Event, key: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/[^0-9.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) val = parts[0] + '.' + parts[1].substring(0, 2);
    if (input.value !== val) input.value = val;

    this.formData[key] = val === '' ? null : parseFloat(val) || 0;
    this.validationErrors[key] = '';

    // GST mutual exclusion + CGST mirrors SGST
    if (key === 'sGstPercent') {
      const sVal = parseFloat(val) || 0;
      if (sVal > 0) {
        this.formData['iGstPercent'] = 0;   // clear IGST
        this.formData['iGstAmount'] = 0;
      }
      this.formData['cGstPercent'] = sVal;  // mirror to CGST always
    }

    if (key === 'iGstPercent') {
      const iVal = parseFloat(val) || 0;
      if (iVal > 0) {
        this.formData['sGstPercent'] = 0;   // clear SGST
        this.formData['sGstAmount'] = 0;
        this.formData['cGstPercent'] = 0;   // clear CGST
        this.formData['cGstAmount'] = 0;
      }
    }

    this.fieldChanged.emit({ key, value: this.formData[key], formData: { ...this.formData } });
    this.cdr.detectChanges();
  }

  onNumericBlur(event: FocusEvent, key: string): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.trim();
    const num = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
    input.value = num.toFixed(2);
    this.formData[key] = num;
  }

  blockNonNumeric(event: KeyboardEvent): void {
    const controlKeys = new Set(['Backspace', 'Tab', 'Enter', 'Escape', 'End', 'Home', 'ArrowLeft', 'ArrowRight', 'Delete']);
    if (controlKeys.has(event.key) || event.ctrlKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) return;
    if (event.key === '.') {
      const input = event.target as HTMLInputElement;
      if (input.value.indexOf('.') === -1) return;
    }
    event.preventDefault();
  }

  onBackdropClick(event: MouseEvent): void {
    this.onClose();
  }

  onClose(): void {
    this.validationErrors = {};
    this.closed.emit();
  }

  onSubmit(): void {
    if (!this.validate()) return;
    this.submitted.emit({ ...this.formData });
  }

  private validate(): boolean {
    this.validationErrors = {};
    let valid = true;
    this.config?.fields.forEach(f => {
      if (!f.required) return;
      const val = this.formData[f.key];
      const isEmpty = val === null || val === undefined || String(val).trim() === '' ||
        (f.type === 'number' && (parseFloat(val) <= 0 || isNaN(parseFloat(val))));
      if (isEmpty) {
        this.validationErrors[f.key] = `${f.label} is required`;
        valid = false;
      }
    });
    this.cdr.detectChanges();
    return valid;
  }
}
