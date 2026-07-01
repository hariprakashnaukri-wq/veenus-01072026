import {
  OpeningStockMaterial,
  OpeningStock,
} from '../../../components/Materials/Entry-Part/opening-stock/opening-stock.interfaces';
import { ValidationConfig } from './../base-validation.service';
import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

@Injectable({
  providedIn: 'root',
})
export class OpeningStockValidatorService {
  // Validation Configuration
  static config: ValidationConfig = {
    projectId: {
      messages: {
        required: 'Project is required',
      },
    },
    siteId: {
      messages: {
        required: 'Site is required',
      },
    },
    date: {
      messages: {
        required: 'Date is required',
      },
    },
    materialName: {
      messages: {
        required: 'Material Name is required',
      },
    },
    materialStockQty: {
      realTime: true,
      messages: {
        required: 'Stock Quantity is required',
        pattern: 'Only numeric values allowed',
        min: 'Stock Quantity must be greater than 0',
      },
    },
    materialRateQty: {
      realTime: true,
      messages: {
        pattern: 'Only numeric values allowed',
        min: 'Rate must be greater than or equal to 0',
      },
    },
    remarks: {
      messages: {
        maxlength: 'Remarks cannot exceed 200 characters',
      },
    },
  };

  // Form-level validation
  validateForm(openingStock: OpeningStock): {
    isValid: boolean;
    errors: string[];
    invalidMaterialNames?: string[];
  } {
    const errors: string[] = [];
    const invalidMaterialNames: string[] = [];

    // Project validation
    if (!openingStock.projectId || openingStock.projectId === 0) {
      errors.push('Project is required');
    }

    // Site validation
    if (!openingStock.siteId || openingStock.siteId === 0) {
      errors.push('Site is required');
    }

    // Date validation
    if (!openingStock.date || openingStock.date.trim() === '') {
      errors.push('Date is required');
    }

    // Materials validation
    if (!openingStock.materials || openingStock.materials.length === 0) {
      errors.push('At least one material is required');
    } else {
      // Validate each material
      openingStock.materials.forEach((material) => {
        // Stock quantity validation
        if (!material.materialStockQty || material.materialStockQty <= 0) {
          invalidMaterialNames.push(material.materialName);
          if (!errors.includes('Stock Quantity must be greater than 0 for all materials')) {
            errors.push('Stock Quantity must be greater than 0 for all materials');
          }
        }

        // Material name validation
        if (!material.materialName || material.materialName.trim() === '') {
          if (!errors.includes('All materials must have a name')) {
            errors.push('All materials must have a name');
          }
        }
      });
    }

    // Remarks length validation
    if (openingStock.remarks && openingStock.remarks.length > 200) {
      errors.push('Remarks cannot exceed 200 characters');
    }

    return {
      isValid: errors.length === 0,
      errors,
      invalidMaterialNames: invalidMaterialNames.length > 0 ? invalidMaterialNames : undefined,
    };
  }

  // Material-level validation before adding to table
  validateMaterialBeforeAdd(openingStock: OpeningStock): {
    isValid: boolean;
    error?: string;
  } {
    // Material name validation
    if (!openingStock.materialName || openingStock.materialName.trim() === '') {
      return { isValid: false, error: 'Please select a material' };
    }

    // Stock quantity validation
    if (
      !openingStock.materialStockQty ||
      String(openingStock.materialStockQty).trim() === '' ||
      Number(openingStock.materialStockQty) <= 0
    ) {
      return { isValid: false, error: 'Stock Quantity must be greater than 0' };
    }

    // Rate validation (optional but must be valid if provided)
    if (
      openingStock.materialRateQty !== null &&
      openingStock.materialRateQty !== undefined &&
      Number(openingStock.materialRateQty) < 0
    ) {
      return { isValid: false, error: 'Rate cannot be negative' };
    }

    return { isValid: true };
  }

  // Check for duplicate material
  isMaterialDuplicate(materialName: string, materials: OpeningStockMaterial[]): boolean {
    const normalizedName = materialName.trim().toLowerCase();
    return materials.some((m) => m.materialName.trim().toLowerCase() === normalizedName);
  }

  // Numeric input validators
  blockNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = [
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      '.',
    ];

    const isNumeric = /^[0-9]$/.test(event.key);
    const isAllowedKey = allowedKeys.includes(event.key);
    const isCtrlOrCmd = event.ctrlKey || event.metaKey;

    if (!isNumeric && !isAllowedKey && !isCtrlOrCmd) {
      event.preventDefault();
    }
  }

  sanitizeDecimalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove non-numeric characters except decimal point
    value = value.replace(/[^0-9.]/g, '');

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

    // Trigger change detection
    input.dispatchEvent(new Event('input'));
  }

  // Angular Validators
  static stockQuantityValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;

      const value = Number(control.value);
      if (isNaN(value) || value <= 0) {
        return { invalidStockQty: true };
      }

      return null;
    };
  }

  static rateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;

      const value = Number(control.value);
      if (isNaN(value) || value < 0) {
        return { invalidRate: true };
      }

      return null;
    };
  }

  static decimalValidator(maxDecimals: number = 2): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;

      const regex = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
      return regex.test(control.value) ? null : { invalidDecimal: true };
    };
  }

  static remarksMaxLengthValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;

      return control.value.length <= 200 ? null : { maxLengthExceeded: true };
    };
  }
}
