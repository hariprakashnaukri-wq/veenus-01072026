import { Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';


@Injectable({
  providedIn: 'root'
})
export class FormHelperService {

  // ==================== DATE UTILITIES ====================

  /**
   * Get current date in YYYY-MM-DD format
   */
  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Format date for input fields (YYYY-MM-DD)
   */
  formatDateForInput(dateValue: string | null | undefined): string {
    if (!dateValue) return '';

    // If already in correct format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // Remove timezone if present
    const cleanDate = dateValue.includes('T') ? dateValue.split('T')[0] : dateValue;
    return cleanDate;
  }

  /**
   * Safely format date with timezone handling
   */
  formatDateSafe(date: any): string {
    if (!date) return '';

    if (typeof date === 'string' && !date.endsWith('Z')) {
      date = date + 'Z';
    }

    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    return d.toISOString().split('T')[0];
  }

  /**
   * Format date for API payload
   */
  formatDateForPayload(dateValue: string | null | undefined): string | null {
    if (!dateValue) return null;

    // Already yyyy-mm-dd ? → good
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // Try to parse other formats
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return null;

    return d.toISOString().split('T')[0];
  }

  /**
   * Safe date format for input fields with fallback
   */
  safeFormatDateForInput(date: any): string {
    if (!date) return '';

    // Already good format
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }

    try {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch { }

    console.warn('Invalid date format received:', date);
    return '';
  }

  // ==================== NUMERIC INPUT UTILITIES ====================

  /**
   * Block non-numeric keyboard input
   * Allows: numbers, single decimal point, control keys, and copy/paste
   */
  blockNonNumeric(event: KeyboardEvent): void {
    const controlKeys = new Set([
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'End',
      'Home',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
    ]);

    if (controlKeys.has(event.key)) return;
    if (event.ctrlKey || event.metaKey) return; // allow copy/paste/select all

    const isDigit = /^[0-9]$/.test(event.key);
    if (isDigit) return;

    const isDot = event.key === '.';
    if (isDot) {
      const input = event.target as HTMLInputElement;
      if (input && input.value.indexOf('.') === -1) return; // allow single dot
    }

    event.preventDefault();
  }

  /**
   * Sanitize decimal input to ensure valid format
   * Limits to 2 decimal places
   */
  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove all non-numeric characters except decimal point
    value = value.replace(/[^\d.]/g, '');

    // Ensure only one decimal point
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    input.value = value;
  }

  // ==================== QUANTITY FIELD HANDLERS ====================

  /**
   * Handle focus on quantity input - clear if zero
   */
  onQtyFocus(displayQty: string, inputElement?: HTMLInputElement): string {
    if (displayQty === '0.00' || displayQty === '0') {
      if (inputElement) {
        inputElement.value = '';
      }
      return '';
    }
    return displayQty;
  }

  /**
   * Handle blur on quantity input - format to 2 decimals
   * Returns object with formatted displayQty and materialQty
   */
  onQtyBlur(displayQty: string): { displayQty: string; materialQty: string } {
    let val = displayQty.trim();

    if (!val || val === '' || val === '0') {
      return { displayQty: '', materialQty: '' };
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        const formatted = num.toFixed(2);
        return { displayQty: formatted, materialQty: formatted };
      } else {
        return { displayQty: '', materialQty: '' };
      }
    }
  }

  /**
   * Handle table rate/quantity focus - clear if zero
   */
  onTableRateQtyFocus(event: any): void {
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;

    // Clear if it's 0, 0.0, 0.00, etc.
    if (
      currentValue === '0' ||
      currentValue === '0.0' ||
      currentValue === '0.00' ||
      parseFloat(currentValue) === 0
    ) {
      input.value = '';
    }
  }

  /**
   * Handle table quantity blur - format to 2 decimals
   * Returns the formatted numeric value
   */
  onTableQtyBlur(event: any): number {
    const input = event.target as HTMLInputElement;
    let val = input.value.trim();

    // If empty or just 0, set to 0.00
    if (!val || val === '' || val === '0') {
      input.value = '0.00';
      return 0;
    } else {
      // Format to 2 decimals
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        input.value = num.toFixed(2);
        return parseFloat(num.toFixed(2));
      } else {
        input.value = '0.00';
        return 0;
      }
    }
  }

  // ==================== TEXTAREA UTILITIES ====================

  /**
   * Auto-expand textarea with max height limit
   */
  autoExpandTextarea(event: any, maxHeight: number = 100): void {
    const textarea = event.target;
    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, maxHeight);
    textarea.style.height = newHeight + 'px';

    if (textarea.scrollHeight > maxHeight) {
      textarea.style.overflowY = 'scroll';
    } else {
      textarea.style.overflowY = 'auto';
    }
  }

  // ==================== SCROLL UTILITIES ====================

  /**
   * Scroll to top of page
   */
  scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * Scroll to table element
   */
  scrollToTable(selector: string = 'table'): void {
    if (typeof window !== 'undefined') {
      const tableElement = document.querySelector(selector);
      if (tableElement) {
        tableElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  // ==================== VALIDATION ERROR MANAGEMENT ====================

  /**
   * Get validation error message for a form field
   */
  getValidationErrorMessage(
    form: FormGroup,
    fieldName: string,
    customMessages?: { [key: string]: string }
  ): string {
    const control = form.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      // Return custom message if provided, otherwise default
      if (customMessages && customMessages[fieldName]) {
        return customMessages[fieldName];
      }
      return 'Required';
    }

    // Handle other validation types
    if (control.errors['min']) {
      return `Minimum value is ${control.errors['min'].min}`;
    }

    if (control.errors['max']) {
      return `Maximum value is ${control.errors['max'].max}`;
    }

    if (control.errors['email']) {
      return 'Invalid email format';
    }

    return 'Invalid value';
  }

  /**
   * Show field validation errors with auto-hide
   */
  showFieldValidationErrors(
    form: FormGroup,
    fieldValidationErrors: { [key: string]: boolean },
    validationErrors: { [key: string]: string },
    getErrorMessageFn: (fieldName: string) => string,
    autoHideDuration: number = 5000
  ): {
    fieldValidationErrors: { [key: string]: boolean };
    validationErrors: { [key: string]: string };
    clearTimeoutId: any;
  } {
    const controls = form.controls;
    const errors: { [key: string]: boolean } = {};
    const messages: { [key: string]: string } = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        errors[key] = true;
        messages[key] = getErrorMessageFn(key);
        hasErrors = true;
      }
    });

    const clearTimeoutId = hasErrors
      ? setTimeout(() => {
          Object.keys(errors).forEach((key) => {
            delete fieldValidationErrors[key];
            delete validationErrors[key];
          });
        }, autoHideDuration)
      : null;

    return {
      fieldValidationErrors: errors,
      validationErrors: messages,
      clearTimeoutId,
    };
  }

  /**
   * Clear validation error for specific field
   */
  clearFieldError(
    fieldName: string,
    fieldValidationErrors: { [key: string]: boolean },
    validationErrors: { [key: string]: string }
  ): void {
    if (fieldValidationErrors[fieldName]) {
      fieldValidationErrors[fieldName] = false;
    }
    if (validationErrors[fieldName]) {
      delete validationErrors[fieldName];
    }
  }

  // ==================== MATERIAL LIST UTILITIES ====================

  /**
   * Reindex materials array with sequential sno
   */
  reindexMaterials<T extends { sno: number }>(materials: T[]): void {
    materials.forEach((m, idx) => (m.sno = idx + 1));
  }

  /**
   * Check if material already exists in list (case-insensitive)
   */
  isMaterialDuplicate<T extends { materialName: string }>(
    materialName: string,
    materials: T[]
  ): boolean {
    const normalized = (materialName || '').trim().toLowerCase();
    return materials.some((m) => (m.materialName || '').trim().toLowerCase() === normalized);
  }

  /**
   * Calculate display serial number for paginated table
   */
  getDisplaySerialNumber(index: number, currentPage: number, entriesPerPage: number): number {
    return (currentPage - 1) * entriesPerPage + index + 1;
  }

  // ==================== DECIMAL FORMATTING ====================

  /**
   * Format number to fixed decimal places
   */
  formatToDecimal(value: number | string | undefined | null, decimals: number = 2): string {
    if (value === undefined || value === null || value === '') {
      return (0).toFixed(decimals);
    }
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return isNaN(num) ? (0).toFixed(decimals) : num.toFixed(decimals);
  }

  /**
   * Parse decimal string to number
   */
  parseDecimal(value: string | undefined | null): number {
    if (!value || value.trim() === '') return 0;
    const num = parseFloat(value.replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  // ==================== QUANTITY VALIDATION ====================

  /**
   * Validate quantity against balance/stock
   * Returns validation result with error message
   */
  validateQuantity(
    enteredQty: number,
    availableQty: number,
    materialName: string,
    qtyType: 'balance' | 'stock' = 'balance'
  ): { isValid: boolean; errorMessage?: string } {
    if (enteredQty <= 0) {
      return {
        isValid: false,
        errorMessage: `Quantity must be greater than 0`,
      };
    }

    if (enteredQty > availableQty) {
      const qtyLabel = qtyType === 'balance' ? 'balance quantity' : 'stock quantity';
      return {
        isValid: false,
        errorMessage: `Quantity for ${materialName} (${enteredQty.toFixed(
          2
        )}) cannot exceed ${qtyLabel} (${availableQty.toFixed(2)})`,
      };
    }

    return { isValid: true };
  }

  // ==================== APPROVAL TYPE NORMALIZATION ====================

  /**
   * Normalize approval type to valid values
   */
  normalizeApprovalType(type: string | undefined): string {
    if (!type) return 'C';
    const normalized = type.trim().toUpperCase();
    const allowedTypes = ['C', 'W', 'T', 'I', 'O', 'H', 'P'];
    return allowedTypes.includes(normalized) ? normalized : 'C';
  }

  // ==================== FORM PAYLOAD HELPERS ====================

  /**
   * Get current ISO timestamp
   */
  getCurrentISOTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * Clean and trim string value
   */
  cleanString(value: string | undefined | null): string {
    return (value || '').trim();
  }

  /**
   * Generate request/approval number with timestamp
   */
  generateRequestNumber(prefix: string): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const timestamp = now.getTime().toString().slice(-6);
    return `${prefix}-${year}${month}${day}-${timestamp}`;
  }

  // ==================== PROJECT/SITE MATCHING ====================

  /**
   * Find project by name with fallback strategies
   */
  findProjectByName<T extends { id: number; projectName: string }>(
    projectName: string,
    projects: T[],
    projectId?: number
  ): T | undefined {
    // Exact match
    let match = projects.find((p) => {
      const a = (p.projectName || '').trim().toLowerCase();
      const b = (projectName || '').trim().toLowerCase();
      return a === b;
    });

    // Fallback: Try by ID
    if (!match && projectId) {
      match = projects.find((p) => p.id === projectId);
    }

    // Final fallback: Try contains match
    if (!match) {
      const searchName = (projectName || '').trim().toLowerCase();
      match = projects.find((p) =>
        (p.projectName || '').trim().toLowerCase().includes(searchName)
      );
    }

    return match;
  }

  /**
   * Find site by name
   */
  findSiteByName<T extends { id: number; siteName: string }>(
    siteName: string,
    sites: T[],
    siteId?: number
  ): T | undefined {
    // Exact match
    let match = sites.find((s) => {
      const a = (s.siteName || '').trim().toLowerCase();
      const b = (siteName || '').trim().toLowerCase();
      return a === b;
    });

    // Fallback: Try by ID
    if (!match && siteId) {
      match = sites.find((s) => s.id === siteId);
    }

    return match;
  }
}
