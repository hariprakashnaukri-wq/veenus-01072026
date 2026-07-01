import { FormGroup, AbstractControl } from '@angular/forms';
import { ChangeDetectorRef } from '@angular/core';

export interface ValidationConfig {
  [fieldName: string]: {
    realTime?: boolean;
    messages: { [errorKey: string]: string };
    blockEntering?: BlockEnteringConfig;
  };
}

export interface BlockEnteringConfig {
  numericOnly?: boolean;
  alphaOnly?: boolean;
  alphaNumeric?: boolean;
  noSpecialChars?: boolean;
  allowSpaces?: boolean;
  customPattern?: string;
  uppercase?: boolean;
  lowercase?: boolean;
  maxLength?: number;
  allowedChars?: string;
  blockedChars?: string;
  exactLength?: number;
}

export class BaseValidationService {
  /**
   * Setup validation for entire form - handles both real-time and submit-time
   */
  static setupValidation(
    form: FormGroup,
    config: ValidationConfig,
    validationErrors: { [key: string]: string },
    fieldValidationErrors: { [key: string]: boolean },
    cdr: ChangeDetectorRef
  ): void {
    Object.keys(config).forEach((fieldName) => {
      const fieldConfig = config[fieldName];
      const control = form.get(fieldName);

      if (!control) {
        console.warn(`Field ${fieldName} not found in form`);
        return;
      }

      if (fieldConfig.blockEntering) {
        this.setupInputBlocking(control, fieldConfig.blockEntering);
      }

      if (fieldConfig.realTime) {
        control.valueChanges.subscribe((value) => {
          delete validationErrors[fieldName];
          delete fieldValidationErrors[fieldName];

          if (value && String(value).trim() !== '') {
            control.markAsTouched();
            if (control.invalid && control.errors) {
              const errorKey = Object.keys(control.errors)[0];
              const message = fieldConfig.messages[errorKey];

              if (message) {
                validationErrors[fieldName] = message;
                fieldValidationErrors[fieldName] = true;
              }
            }
          }

          cdr.detectChanges();
        });
      }
    });
  }

  /**
   * Setup REAL input blocking - prevents invalid characters from being typed
   */
  private static setupInputBlocking(control: AbstractControl, config: BlockEnteringConfig): void {
    let lastValidValue = '';

    control.valueChanges.subscribe((value: any) => {
      if (value === null || value === undefined) {
        lastValidValue = '';
        return;
      }

      let sanitized = String(value);
      let isValid = true;

      // Store original for comparison
      const original = sanitized;

      // 1️⃣ Max length check FIRST (hard stop)
      if (config.maxLength && sanitized.length > config.maxLength) {
        sanitized = sanitized.substring(0, config.maxLength);
        isValid = false;
      }

      // 2️⃣ Character restrictions
      if (config.numericOnly) {
        // Allow only digits and optional decimal point
        sanitized = sanitized.replace(/[^\d.]/g, '');
        if (sanitized !== original) isValid = false;
      } else if (config.alphaOnly) {
        // Allow only letters and spaces (if enabled)
        const pattern = config.allowSpaces !== false ? /[^a-zA-Z\s]/g : /[^a-zA-Z]/g;
        sanitized = sanitized.replace(pattern, '');
        if (sanitized !== original) isValid = false;
      } else if (config.alphaNumeric) {
        // Allow only letters, numbers, and spaces (if enabled)
        const pattern = config.allowSpaces !== false ? /[^a-zA-Z0-9\s]/g : /[^a-zA-Z0-9]/g;
        sanitized = sanitized.replace(pattern, '');
        if (sanitized !== original) isValid = false;
      } else if (config.noSpecialChars) {
        // Block special characters
        const pattern = config.allowSpaces !== false ? /[^a-zA-Z0-9\s]/g : /[^a-zA-Z0-9]/g;
        sanitized = sanitized.replace(pattern, '');
        if (sanitized !== original) isValid = false;
      }

      // 3️⃣ Space handling (if not already handled)
      if (
        config.allowSpaces === false &&
        !config.alphaOnly &&
        !config.alphaNumeric &&
        !config.noSpecialChars
      ) {
        sanitized = sanitized.replace(/\s/g, '');
        if (sanitized !== original) isValid = false;
      }

      // 4️⃣ Custom allowed characters (whitelist)
      if (config.allowedChars) {
        const regex = new RegExp(`[^${this.escapeRegex(config.allowedChars)}]`, 'g');
        sanitized = sanitized.replace(regex, '');
        if (sanitized !== original) isValid = false;
      }

      // 5️⃣ Custom blocked characters (blacklist)
      if (config.blockedChars) {
        const regex = new RegExp(`[${this.escapeRegex(config.blockedChars)}]`, 'g');
        sanitized = sanitized.replace(regex, '');
        if (sanitized !== original) isValid = false;
      }

      // 6️⃣ Custom pattern
      if (config.customPattern) {
        const regex = new RegExp(`[^${this.escapeRegex(config.customPattern)}]`, 'g');
        sanitized = sanitized.replace(regex, '');
        if (sanitized !== original) isValid = false;
      }

      // 7️⃣ Case transformation
      if (config.uppercase) {
        sanitized = sanitized.toUpperCase();
      } else if (config.lowercase) {
        sanitized = sanitized.toLowerCase();
      }

      // 8️⃣ Update control if value changed
      if (sanitized !== original) {
        // Invalid input detected - revert to sanitized value
        control.setValue(sanitized, { emitEvent: false, emitModelToViewChange: true });
        lastValidValue = sanitized;
      } else {
        lastValidValue = sanitized;
      }
    });
  }

  /**
   * Escape special regex characters
   */
  private static escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Validate entire form on submit
   */
  static validateForm(
    form: FormGroup,
    config: ValidationConfig
  ): {
    isValid: boolean;
    errors: { [key: string]: string };
    flags: { [key: string]: boolean };
  } {
    const errors: { [key: string]: string } = {};
    const flags: { [key: string]: boolean } = {};

    Object.keys(config).forEach((fieldName) => {
      const control = form.get(fieldName);
      const fieldConfig = config[fieldName];

      if (control && control.invalid) {
        flags[fieldName] = true;

        if (control.errors) {
          const errorKey = Object.keys(control.errors)[0];
          const message = fieldConfig.messages[errorKey];

          if (message) {
            errors[fieldName] = message;
          }
        }
      }
    });

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      flags,
    };
  }

  /**
   * Clear field error
   */
  static clearFieldError(
    fieldName: string,
    validationErrors: { [key: string]: string },
    fieldValidationErrors: { [key: string]: boolean },
    realTimeFields: string[] = []
  ): void {
    if (realTimeFields.includes(fieldName)) {
      return;
    }

    delete validationErrors[fieldName];
    delete fieldValidationErrors[fieldName];
  }

  /**
   * Auto-clear errors after delay
   */
  static autoClearErrors(
    validationErrors: { [key: string]: string },
    fieldValidationErrors: { [key: string]: boolean },
    delay: number = 5000,
    callback?: () => void
  ): void {
    setTimeout(() => {
      Object.keys(validationErrors).forEach((key) => delete validationErrors[key]);
      Object.keys(fieldValidationErrors).forEach((key) => delete fieldValidationErrors[key]);
      callback?.();
    }, delay);
  }
}
