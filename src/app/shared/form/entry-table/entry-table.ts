import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy,
  TrackByFunction,
  CUSTOM_ELEMENTS_SCHEMA,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StockModal } from '../modal/stock-modal/stock-modal';
import { ChangeMaterialModalComponent } from '../modal/change-material-modal/change-material-modal';
import { EntryPartApiServices } from '../../../services/api/common/entry-part.services';
export interface TableColumn<T> {
  header: string;
  field: string;
  width?: string;
   hidden?: boolean;
  type?: 'text' | 'number' | 'dropdown';
  editable?: boolean | ((item: T) => boolean);
  disabled?: boolean | ((item: T) => boolean);
  options?: { value: any; label: string }[] | ((item: T) => { value: any; label: string }[]);
  textAlign?: 'left' | 'center' | 'right';
  required?: boolean | ((item: T) => boolean);
  placeholder?: string;
  renderer?: (item: T, value: any) => string | number;
  cellClass?: (item: T) => string;
  onChange?: (item: T, value: any) => void;
  onFocus?: (item: T) => void;
  onBlur?: (item: T, value: any) => void;
  validator?: (item: T, value: any) => { isValid: boolean; message?: string };
}
export interface TableAction {
  action: string;
  label: string;
  color?: string;
  icon?: string;
  stockList?: boolean;
  materialIdField?: string;
  changeMaterial?: boolean;
  materialNameField?: string;
}

interface WithMobileExpanded {
  _expanded?: boolean;
}

type T = any;
export interface FieldValidationResult {
  isValid: boolean;
  error?: string;
  invalidFields?: Array<{
    item: any;
    fieldName: string;
    errorMessage?: string;
  }>;
}
export type TableSize = 'compact' | 'normal' | 'comfortable';
@Component({
  selector: 'app-entry-table',
  standalone: true,
  imports: [CommonModule, FormsModule, StockModal, ChangeMaterialModalComponent],
  templateUrl: './entry-table.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class EntryTableComponent<T extends object & WithMobileExpanded> implements OnChanges, OnDestroy {
  @Input() data: T[] = [];
  @Input() columns: TableColumn<T>[] = [];
  @Input() actions: TableAction[] = [];
  @Input() showSerialNo = true;
  @Input() serialNoHeader = 'S.NO';
  @Input() noDataMessage = 'No items found';
  @Input() trackByField?: keyof T;
  @Input() tableSize: TableSize = 'normal';
  @Input() trackValidationBy?: keyof T;
  @Input() materialRequestService: any;
  @Input() isAsset: boolean = false;
  @ViewChild('changeMaterialModalRef') changeMaterialModal?: ChangeMaterialModalComponent;
  @Output() actionClick = new EventEmitter<{ action: string; item: T }>();
  @Output() valueChange = new EventEmitter<{ item: T; field: string; value: any }>();
  @Output() materialUpdated = new EventEmitter<{
    item: T;
    oldMaterialName: string;
    newMaterialId: number;
    newMaterialName: string;
  }>();
  @Output() validationFailed = new EventEmitter<{
    invalidItems: T[];
    message: string;
  }>();
  @Input() showPagination = true; // New: Toggle pagination
  @Input() defaultEntriesPerPage = 5; // New: Default page size
  @Input() entriesOptions = [5, 10, 25, 50]; // New: Page size options
  paginatedData: T[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  // Internal Pagination State
  currentPage = 1;
  entriesPerPage = 5;
  totalPages = 1;
  // Stock modal state
  isStockModalOpen = false;
  loadingStockData = false;
  stockModalData: any[] = [];
  // Change Material modal state
  isChangeMaterialModalOpen = false;
  selectedItemForMaterialChange: T | null = null;
  currentMaterialNameForChange = '';
  private invalidFields: Map<any, Set<string>> = new Map();
  constructor(
    private cdr: ChangeDetectorRef,
    private entryPartApiService: EntryPartApiServices,
  ) { }
  private actionIconMap: Record<string, { icon: string; color: string }> = {
    delete: {
      icon: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
      color: 'text-red-600 hover:text-red-800',
    },
    edit: {
      icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
      color: 'text-blue-600 hover:text-blue-800',
    },
    view: {
      icon: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',
      color: 'text-green-600 hover:text-green-800',
    },
    print: {
      icon: 'M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2v4h10v-4z M9 5h6v4H9z',
      color: 'text-purple-600 hover:text-purple-800',
    },
    download: {
      icon: 'M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      color: 'text-indigo-600 hover:text-indigo-800',
    },
    stock: {
      icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
      color: 'text-teal-600 hover:text-teal-800',
    },
    openChangeMaterialModel: {
      icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
      color: 'text-amber-600 hover:text-amber-800',
    },
  };
  ngOnInit(): void {
    // console.log('🚀 EntryTable initializing');
    this.entriesPerPage = this.defaultEntriesPerPage;
    this.calculatePagination();
    this.cdr.detectChanges();
  }
  getActionStyle(action: string): { icon: string; color: string } | null {
    return this.actionIconMap[action] || null;
  }
  markFieldAsInvalid(item: T, fieldName: string): void {
    if (!this.trackValidationBy) return;
    const id = (item as any)[this.trackValidationBy];
    if (!this.invalidFields.has(id)) {
      this.invalidFields.set(id, new Set());
    }
    this.invalidFields.get(id)!.add(fieldName);
    this.cdr.detectChanges();
  }
  clearFieldError(item: T, fieldName: string): void {
    if (!this.trackValidationBy) return;
    const id = (item as any)[this.trackValidationBy];
    const fields = this.invalidFields.get(id);
    if (fields) {
      fields.delete(fieldName);
      if (fields.size === 0) {
        this.invalidFields.delete(id);
      }
    }
    this.cdr.detectChanges();
  }

  toggleMobileExpand(item: T): void {
  (item as any)['_expanded'] = !(item as any)['_expanded'];
  this.cdr.markForCheck();
}

isMobileExpanded(item: T): boolean {
  return !!(item as any)['_expanded'];
}

  // Clear all validation errors
  clearAllInvalid(): void {
    this.invalidFields.clear();
    this.cdr.detectChanges();
  }
  isFieldInvalid(item: T, fieldName: string): boolean {
    if (!this.trackValidationBy) return false;
    const id = (item as any)[this.trackValidationBy];
    const fields = this.invalidFields.get(id);
    return fields ? fields.has(fieldName) : false;
  }
  // Check if row has ANY invalid fields
  isRowInvalid(item: T): boolean {
    if (!this.trackValidationBy) return false;
    const id = (item as any)[this.trackValidationBy];
    return this.invalidFields.has(id);
  }

  public navigateToFirstInvalidPublic(): void {
  this.navigateToFirstInvalid();
}

  navigateToFirstInvalid(): void {
    if (this.invalidFields.size === 0) return;
    const firstInvalidIndex = this.data.findIndex((item) => this.isRowInvalid(item));
    if (firstInvalidIndex === -1) return;
    const pageNumber = Math.floor(firstInvalidIndex / this.entriesPerPage) + 1;
    // console.log('Navigating to page with error:', pageNumber);
    this.currentPage = pageNumber;
    // Wait for pagination to update
    setTimeout(() => {
      this.calculatePagination();
      this.cdr.detectChanges();
      this.scrollToTable();
    }, 100);
  }
  private scrollToTable(): void {
    const table = document.querySelector('table');
    table?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data']) {
      // console.log('📊 Data changed:', this.data?.length, 'items');
      // Reset to page 1 when data changes
      this.currentPage = 1;
      // Recalculate pagination
      this.calculatePagination();
    }
    if (changes['defaultEntriesPerPage'] && !changes['defaultEntriesPerPage'].firstChange) {
      this.entriesPerPage = this.defaultEntriesPerPage;
      this.currentPage = 1;
      this.calculatePagination();
    }
  }

  ngOnDestroy(): void { }
  /**
   * Calculate pagination and update paginated data
   */
  private calculatePagination(): void {
    if (!this.data || this.data.length === 0) {
      this.totalPages = 1;
      this.paginatedData = [];
      return;
    }
    // Calculate total pages
    this.totalPages = Math.ceil(this.data.length / this.entriesPerPage);
    // Ensure current page is valid
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }
    if (this.currentPage < 1) {
      this.currentPage = 1;
    }
    // Calculate slice indices
    const startIndex = (this.currentPage - 1) * this.entriesPerPage;
    const endIndex = startIndex + this.entriesPerPage;
    // Slice data
    this.paginatedData = this.data.slice(startIndex, endIndex);
    // console.log('✂️ Pagination calculated:', {
    //   totalItems: this.data.length,
    //   currentPage: this.currentPage,
    //   totalPages: this.totalPages,
    //   entriesPerPage: this.entriesPerPage,
    //   startIndex,
    //   endIndex,
    //   paginatedCount: this.paginatedData.length
    // });
    // Force change detection
    this.cdr.markForCheck();
  }
  /**
   * Get start index for "Showing X to Y"
   */
  getStartIndex(): number {
    if (this.data.length === 0) return 0;
    return (this.currentPage - 1) * this.entriesPerPage + 1;
  }
  /**
   * Get end index for "Showing X to Y"
   */
  getEndIndex(): number {
    const end = this.currentPage * this.entriesPerPage;
    return Math.min(end, this.data.length);
  }
  /**
   * Handle entries per page change
   */
  onEntriesPerPageChange(): void {
    // console.log('📏 Entries per page changed to:', this.entriesPerPage);
    this.currentPage = 1; // Reset to first page
    this.calculatePagination();
  }
  /**
   * Go to specific page
   */
  goToPage(page: number | string): void {
    if (typeof page === 'string') return; // Skip ellipsis
    if (page < 1 || page > this.totalPages) return;
    if (page === this.currentPage) return;
    // console.log('📄 Going to page:', page);
    this.currentPage = page;
    this.calculatePagination();
  }
  /**
   * Go to previous page
   */
  previousPage(): void {
    if (this.currentPage > 1) {
      this.goToPage(this.currentPage - 1);
    }
  }
  /**
   * Go to next page
   */
  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.goToPage(this.currentPage + 1);
    }
  }
  /**
   * Get page numbers for pagination display
   */
  getPageNumbers(): (number | string)[] {
    const pages: (number | string)[] = [];
    if (this.totalPages <= 3) {
      // Show all pages if 3 or fewer
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show ellipsis for more than 3 pages
      if (this.currentPage === 1) {
        pages.push(1, 2, '...', this.totalPages);
      } else if (this.currentPage === this.totalPages) {
        pages.push(1, '...', this.totalPages - 1, this.totalPages);
      } else {
        pages.push(1, '...', this.currentPage, '...', this.totalPages);
      }
    }
    return pages;
  }

  isCurrentPage(page: number | string): boolean {
    return typeof page === 'number' && page === this.currentPage;
  }

  isEllipsis(page: number | string): boolean {
    return page === '...';
  }

  public refreshTable(): void {
    this.calculatePagination();
    this.cdr.detectChanges();
  }

  validateAllFields(): FieldValidationResult {
    const invalidFields: Array<{
      item: T;
      fieldName: string;
      errorMessage?: string;
    }> = [];
    this.data.forEach((item) => {
      this.columns.forEach((col) => {
        // Check if this column is required
        const isRequired = typeof col.required === 'function' ? col.required(item) : col.required;
        if (!isRequired) return; // Skip non-required fields
        const value = this.getValue(item, col.field);
        // Check if value is empty/invalid
        const isEmpty = this.isValueEmpty(value, col.type);
        if (isEmpty) {
          invalidFields.push({
            item: item,
            fieldName: col.field,
            errorMessage: `${col.header} is required`,
          });
        }
        // If column has custom validator, run it
        if (col.validator) {
          const validationResult = col.validator(item, value);
          if (!validationResult.isValid) {
            invalidFields.push({
              item: item,
              fieldName: col.field,
              errorMessage: validationResult.message || `${col.header} is invalid`,
            });
          }
        }
      });
    });
    if (invalidFields.length > 0) {
      return {
        isValid: false,
        error: `Please fix ${invalidFields.length} validation error(s)`,
        invalidFields: invalidFields,
      };
    }
    return { isValid: true };
  }

  getInputClass(col: TableColumn<T>, item: T): string {
    const sizeClasses = this.getSizeClasses();
    const isFieldError = this.isFieldInvalid(item, col.field);
    const customValidationClass = col.cellClass ? col.cellClass(item) : '';
    const hasCustomError = customValidationClass.includes('border-red');
    const hasError = isFieldError || hasCustomError;
    const baseClass = `w-full rounded focus:outline-none ${sizeClasses.inputPadding} ${sizeClasses.fontSize}`;

    const borderAndRing = hasError
      ? 'border! border-red-500! ring-1! ring-red-500! focus:ring-red-500! focus:border-red-500'
      : 'border border-gray-300 focus:ring-1 focus:ring-blue-500 focus:border-blue-500';

    const alignClass = col.textAlign === 'right' ? 'text-right' : '';
    const disabledClass = this.isDisabled(item, col) ? 'bg-gray-100 cursor-not-allowed' : '';
    const placeholderClass = 'placeholder-gray-400';
    //  console.log(`${baseClass} ${borderAndRing} ${alignClass} ${disabledClass} ${placeholderClass}`)
    return `${baseClass} ${borderAndRing} ${alignClass} ${disabledClass} ${placeholderClass}`.trim();
  }

  private isValueEmpty(value: any, type?: string): boolean {
    if (value === null || value === undefined) return true;
    if (type === 'number') {
      const num = typeof value === 'string' ? parseFloat(value) : value;
      return isNaN(num) || num <= 0;
    }
    if (type === 'text' || type === 'dropdown') {
      return String(value).trim() === '';
    }
    return !value;
  }


  validateAndNavigate(customValidatorFn?: () => FieldValidationResult): boolean {
    let result: FieldValidationResult;
    if (customValidatorFn) {
      // Use custom validator from parent
      result = customValidatorFn();
    } else {
      // Use built-in validation based on column configuration
      result = this.validateAllFields();
    }
    if (!result.isValid) {
      // Clear previous errors
      this.invalidFields.clear();
      // Mark specific fields as invalid
      result.invalidFields?.forEach((error) => {
        this.markFieldAsInvalid(error.item, error.fieldName);
      });
      // Navigate to first error
      this.navigateToFirstInvalid();
      // Extract unique invalid items
      const invalidItems = Array.from(
        new Set(result.invalidFields?.map((error) => error.item) || []),
      );
      // Emit event
      this.validationFailed.emit({
        invalidItems: invalidItems,
        message: result.error || 'Validation failed',
      });
      this.cdr.detectChanges();
      return false;
    }
    this.clearAllInvalid();
    return true;
  }
  // Handle input focus
  onInputFocus(col: TableColumn<T>, item: T, event: FocusEvent): void {
    if (col.onFocus) {
      col.onFocus(item);
    }
    // Clear zero values on focus (like opening stock)
    if (col.type === 'number' || col.type === 'text') {  // ← add col.type === 'text'
      const input = event.target as HTMLInputElement;
      const currentValue = input.value;
      if (
        currentValue === '0' ||
        currentValue === '0.0' ||
        currentValue === '0.00' ||
        parseFloat(currentValue) === 0
      ) {
        input.value = '';
      }
    }
  }
  isColumnRequired(col: TableColumn<T>): boolean {
    if (typeof col.required === 'function') {
      // For dynamic required, check first item (or return true to always show *)
      return this.data.length > 0 ? col.required(this.data[0]) : !!col.required;
    }
    return !!col.required;
  }
  // Handle input blur
  onInputBlur(col: TableColumn<T>, item: T, event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.trim();
    // Format number fields on blur
    if (col.type === 'number') {
      if (!value || value === '' || value === '0') {
        value = '0.00';
        input.value = value;
        this.setValue(item, col.field, 0);
      } else {
        const num = parseFloat(value.replace(/[^0-9.]/g, ''));
        if (!isNaN(num)) {
          value = num.toFixed(2);
          input.value = value;
          this.setValue(item, col.field, parseFloat(value));
        } else {
          value = '0.00';
          input.value = value;
          this.setValue(item, col.field, 0);
        }
      }
    }
    if (col.onBlur) {
      col.onBlur(item, this.getValue(item, col.field));
    }
  }

  // Handle input change (for validation clearing)
  onInputChange(col: TableColumn<T>, item: T, event: Event): void {
    const input = event.target as HTMLInputElement;
    let value: any = input.value;

    if (col.type === 'number') {
      input.value = this.sanitizeNumberInput(value);
      this.clearFieldError(item, col.field);
      return;
    }

    if (col.onChange) {
      const correctedValue = col.onChange(item, value);

      if (correctedValue !== undefined && correctedValue !== value) {
        input.value = String(correctedValue);
        this.setValue(item, col.field, correctedValue);
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('change'));
        this.cdr.detectChanges();
      }
    } else {
      this.setValue(item, col.field, value);
    }

    this.clearFieldError(item, col.field);
  }


  private sanitizeNumberInput(value: string): string {
    value = value.replace(/[^\d.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    return value;
  }

  // Block non-numeric keys for number inputs
  onKeyDown(col: TableColumn<T>, event: KeyboardEvent): void {
    if (col.type === 'number' || col.field === 'qty') {
      const allowedKeys = [
        'Backspace',
        'Delete',
        'Tab',
        'Escape',
        'Enter',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
      ];
      const key = event.key;
      if ((event.ctrlKey || event.metaKey) && ['a', 'c', 'v', 'x'].includes(key.toLowerCase())) {
        return;
      }
      if (allowedKeys.includes(key) || key === '.') {
        return;
      }
      if (key >= '0' && key <= '9') {
        return;
      }
      event.preventDefault();
    }
  }

  /**
   * Public method to manually refresh pagination
   */
  public refreshPagination(): void {
    // console.log('🔄 Manual refresh triggered');
    this.calculatePagination();
  }
  getValue(item: T, field: string): any {
    return (item as any)[field];
  }
  getEditableValue(item: T, col: TableColumn<T>): any {
    const value = this.getValue(item, col.field);
    if (col.type === 'number') {
      const num = typeof value === 'string' ? parseFloat(value) : Number(value);
      return isNaN(num) ? '0.00' : num.toFixed(2);
    }
    return value;
  }
  setValue(item: T, field: string, value: any): void {
    (item as any)[field] = value;
    this.valueChange.emit({ item, field, value });
    this.cdr.markForCheck();
  }

  getDisplayValue(item: T, col: TableColumn<T>): string {
    const value = this.getValue(item, col.field);
    if (col.renderer) {
      return String(col.renderer(item, value));
    }
    if (col.type === 'dropdown' && col.options) {
      const resolvedOptions = typeof col.options === 'function'
        ? col.options(item)
        : col.options;
      const option = resolvedOptions.find((opt) => opt.value === value);
      return option ? option.label : value || '-';
    }
    if (value == null || value === '') return '-';
    if (col.type === 'number') {
      const numValue = Number(value);
      return isNaN(numValue) ? '-' : numValue.toFixed(2);
    }
    return String(value);
  }


  getResolvedOptions(col: TableColumn<T>, item: T): { value: any; label: string }[] {
    if (typeof col.options === 'function') {
      return col.options(item);
    }
    return col.options || [];
  }

  isEditable(item: T, col: TableColumn<T>): boolean {
    return typeof col.editable === 'function' ? col.editable(item) : !!col.editable;
  }
  isDisabled(item: T, col: TableColumn<T>): boolean {
    return typeof col.disabled === 'function' ? col.disabled(item) : !!col.disabled;
  }
  /**
   * Get display serial number for current page
   */
  getDisplaySerialNumber(pageIndex: number): number {
    const globalIndex = (this.currentPage - 1) * this.entriesPerPage + pageIndex + 1;
    return globalIndex;
  }
  onAction(action: string, item: T, actionConfig: TableAction): void {
    if (actionConfig.stockList) {
      this.openStockModal(item, actionConfig);
    } else if (actionConfig.changeMaterial) {
      this.openChangeMaterialModal(item, actionConfig);
    } else {
      this.actionClick.emit({ action, item });
    }
  }
  // Stock modal methods
  openStockModal(item: T, actionConfig: TableAction): void {
    this.isStockModalOpen = true;
    this.loadingStockData = true;
    this.stockModalData = [];
    this.cdr.markForCheck();
    const materialIdField = actionConfig.materialIdField || 'Material_ID';
    const materialId = this.getValue(item, materialIdField);
    if (!materialId) {
      // console.error(`Material ID not found in field: ${materialIdField}`);
      this.loadingStockData = false;
      this.stockModalData = [];
      this.cdr.markForCheck();
      return;
    }
    this.fetchStockData(materialId);
  }
  fetchStockData(materialId: number): void {
    this.entryPartApiService.getApproveStockList(materialId).subscribe({
      next: (response: any) => {
        if (response.success && Array.isArray(response.result)) {
          this.stockModalData = response.result;
        } else {
          this.stockModalData = [];
          // console.warn('Invalid response format or no results found');
        }
        this.loadingStockData = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        // console.error('Error fetching stock data:', error);
        this.stockModalData = [];
        this.loadingStockData = false;
        this.cdr.markForCheck();
      },
    });
  }
  closeStockModal(): void {
    this.isStockModalOpen = false;
    this.loadingStockData = false;
    this.stockModalData = [];
    this.cdr.markForCheck();
  }
  // Change Material modal methods
  openChangeMaterialModal(item: T, actionConfig: TableAction): void {
    this.selectedItemForMaterialChange = item;
    // Extract material name from item
    const materialNameField = actionConfig.materialNameField || 'materialName';
    this.currentMaterialNameForChange = this.getValue(item, materialNameField) || '';
    this.isChangeMaterialModalOpen = true;
    this.cdr.markForCheck();
  }
  closeChangeMaterialModal(): void {
    this.isChangeMaterialModalOpen = false;
    this.selectedItemForMaterialChange = null;
    this.currentMaterialNameForChange = '';
    this.cdr.markForCheck();
  }

  handleMaterialUpdate(event: {
    oldMaterialName: string;
    newMaterialId: number;
    newMaterialName: string;
  }): void {
    if (!this.selectedItemForMaterialChange) return;

    // ✅ Check by ID (not name), excludes self
    const isDuplicate = this.checkMaterialNameExists(
      event.newMaterialId,
      this.selectedItemForMaterialChange,
    );

    if (isDuplicate) {
      this.showAlert(
        `Material "${event.newMaterialName}" already exists in the table. Please select a different material.`,
        'error',
      );
      // ✅ Modal stays open - user must pick different material
      return;
    }

    // Emit the material update event to parent component
    this.materialUpdated.emit({
      item: this.selectedItemForMaterialChange,
      oldMaterialName: event.oldMaterialName,
      newMaterialId: event.newMaterialId,
      newMaterialName: event.newMaterialName,
    });
    // Only close modal on successful update
    this.closeChangeMaterialModal();
  }

  private showAlert(message: string, type: 'success' | 'error' | 'warning' | 'info'): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }
  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    if (this.isChangeMaterialModalOpen && this.changeMaterialModal) {
      this.changeMaterialModal.selectedNewMaterial = null;
      this.changeMaterialModal.fieldValidationErrors = {};
      this.changeMaterialModal.validationErrors = {};
      this.changeMaterialModal.cdr.detectChanges();
    }
    this.cdr.detectChanges();
  }

  private checkMaterialNameExists(newMaterialId: number, excludeItem?: T): boolean {
    return this.data.some((item) => {
      if (excludeItem && item === excludeItem) return false;

      // Check both casing variants used in different item types
      const itemMaterialId =
        this.getValue(item, 'Materialid') ??   // ExistingMaterialItem
        this.getValue(item, 'materialId');      // MaterialItem

      console.log("newMaterialId :", newMaterialId)
      console.log("excludeItem :", excludeItem)

      return Number(itemMaterialId) === Number(newMaterialId);
    });
  }

  trackByFn: TrackByFunction<T> = (index: number, item: T) => {
    // CRITICAL: Must return unique value per item
    if (this.trackByField) {
      const id = (item as any)[this.trackByField];
      // console.log('TrackBy ID:', id);
      return id;
    }
    // Fallback: use index (less efficient but works)
    return index;
  };
  getSizeClasses(): {
    headerPadding: string;
    cellPadding: string;
    fontSize: string;
    inputPadding: string;
    iconSize: string;
  } {
    switch (this.tableSize) {
      case 'compact':
        return {
          headerPadding: 'px-4 py-2',
          cellPadding: 'px-2 py-1.5',
          fontSize: 'text-xs!',
          inputPadding: 'px-2 py-1',
          iconSize: 'w-4 h-4',
        };
      case 'comfortable':
        return {
          headerPadding: 'px-6 py-3',
          cellPadding: 'px-6 py-3',
          fontSize: 'text-base!',
          inputPadding: 'px-3 py-2',
          iconSize: 'w-6 h-6',
        };
      default:
        return {
          headerPadding: 'px-4 py-2',
          cellPadding: 'px-3 py-2',
          fontSize: 'text-sm!',
          inputPadding: 'px-2 py-1',
          iconSize: 'w-7 h-7',
        };
    }
  }
}
