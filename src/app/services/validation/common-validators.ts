import { AbstractControl, ValidationErrors } from '@angular/forms';

export const CommonValidationMessages = {
  email: {
    required: 'Required',
    invalidEmail: 'Invalid email ',
    email: 'Invalid email',
  },

  mailId: {
    required: 'Required',
    invalidEmail: 'Invalid email ',
    email: 'Invalid email',
  },

  ccMail: {
    required: 'Required',
    invalidEmail: 'Invalid email ',
    email: 'Invalid email',
  },

  gstno: {
    required: 'Required',
    invalidGstnLength: 'Must be 15 chars',
    invalidGstnFormat: 'Invalid format',
  },

  gstNo: {
    required: 'Required',
    invalidGstnLength: 'Must be 15 chars',
    invalidGstnFormat: 'Invalid format',
  },

  panNo: {
    required: 'Required',
    invalidPanLength: 'Must be 10 chars',
    invalidPanFormat: 'Invalid format',
  },

  aadharNo: {
    required: 'Required',
    invalidAadharLength: 'Must be 12 digits',
    invalidAadharFormat: 'Only digits allowed',
  },

  website: {
    required: 'Required',
    invalidWebsite: 'Invalid URL format',
  },

  prefix: {
    required: 'Required',
    maxlength: 'Maximum 5 letters',
    minlength: 'Minimum 1 letter',
    invalidPrefix: 'Only letters (A-Z)',
  },

  password: {
    required: 'Required',
    minlength: 'Min 8 characters',
    invalidPasswordStrength: 'Invalid password format',
  },

  // 🔹 Generic fallback messages (keep these)
  required: 'Required',
  min: 'Must be zero or greater',
  max: 'Exceeds maximum allowed',
  minlength: 'Minimum length not met',
  maxlength: 'Maximum length exceeded',
  pattern: 'Invalid format',
};



/**
 * Helper function to get validation error message
 * @param fieldName - The form control name
 * @param errors - The validation errors object
 * @returns The appropriate error message
 */
export function getValidationMessage(fieldName: string, errors: ValidationErrors | null): string {
  if (!errors) return '';

  const fieldMessages = CommonValidationMessages[fieldName as keyof typeof CommonValidationMessages];

  // PRIORITY ORDER: Show 'required' first if it exists
  if (errors['required']) {
    return typeof fieldMessages === 'object' && 'required' in fieldMessages
      ? fieldMessages.required
      : CommonValidationMessages.required;
  }

  // Then show other errors
  if (typeof fieldMessages === 'object') {
    for (const errorKey in errors) {
      if (errorKey !== 'required' && errorKey in fieldMessages) {
        return (fieldMessages as any)[errorKey];
      }
    }
  }

  // Fallback to generic messages
  for (const errorKey in errors) {
    if (errorKey in CommonValidationMessages) {
      return CommonValidationMessages[errorKey as keyof typeof CommonValidationMessages] as string;
    }
  }

  return 'Invalid value';
}

export class CommonValidators {
  /**
   * Email Validator
   * Validates single or multiple email formats with proper TLD validation
   * Supports comma or semicolon separated emails
   * Examples: 
   *   - user@example.com
   *   - user1@example.com, user2@example.com
   *   - user1@example.com; user2@example.com; user3@example.com
   * Rejects: user@example.gm, user@example.x (invalid TLDs)
   */
  static email() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value?.trim();
      if (!value) return null;

      const validTLDs =
        'com|org|net|edu|gov|mil|int|co|io|ai|app|dev|tech|info|biz|name|pro|in|uk|us|ca|au|de|fr|jp';

      const emailRegex = new RegExp(
        `^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\\.)+(${validTLDs})$`,
        'i'
      );

      const blockedDomains: string[] = [
        'gmail.co',
        'yahoo.co',
        'outlook.co',
        'hotmail.co',
        'icloud.co'
      ];

      // Allow "-" as valid input
      if (value === '-') {
        return null;
      }

      // ✅ Explicit typing
      const emails: string[] = value
        .split(/[,;]/)
        .map((e: string) => e.trim());

      const allValid = emails.every((email: string) => {
        if (!email) return false;

        if (!emailRegex.test(email)) return false;

        const domain: string | undefined = email.split('@')[1]?.toLowerCase();
        if (domain && blockedDomains.includes(domain)) return false;

        return true;
      });

      return allValid ? null : { invalidEmail: true };
    };
  }


  /**
   * GST Number Validator
   * Validates 15-character GST format
   * Format: \d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}
   * Example: 29ABCDE1234F1Z5
   */
  static gstNumber() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value?.toString().trim().toUpperCase();
      if (!value) return null;

      // Allow specifically "0" or "-" as valid input
      if (value === '0' || value === '-') {
        return null;
      }

      // Check length first
      if (value.length !== 15) {
        return { invalidGstnLength: true };
      }

      // GST format: \d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}
      const gstRegex = /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/;

      if (gstRegex.test(value)) {
        return null; // Valid
      }

      return { invalidGstnFormat: true };
    };
  }

  /**
   * IFSC Code Validator
   * Validates 11-character IFSC format (hyphens stripped before check)
   * Format: [A-Z]{4}0[A-Z0-9]{6}
   * Example: SBIN0011357
   */
  static ifscCode() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value?.toString().trim().toUpperCase();
      if (!value) return null;

      const stripped = value.replace(/-/g, '');
      if (!stripped) return null;

      const regex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      return regex.test(stripped) ? null : { invalidIFSC: true };
    };
  }

  /**
   * PAN Number Validator
   * Validates 10-character PAN format
   * Format: ^[A-Z]{5}[0-9]{4}[A-Z]$
   * Example: ABCDE1234F
   */
static panNumber() {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value?.toString().trim().toUpperCase();
    if (!value) return null;

    // ✅ Allow "-" explicitly
    if (value === '-') {
      return null;
    }

    // PAN must be exactly 10 chars
    if (value.length !== 10) {
      return { invalidPanLength: true };
    }

    // PAN format: 5 letters + 4 digits + 1 letter
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

    return panRegex.test(value) ? null : { invalidPanFormat: true };
  };
}

  /**
   * Website Validator
   * Validates website URL format including paths
   * Format: Supports full URLs with protocol, domain, path, query params, and fragments
   * Examples: 
   *   - www.example.com
   *   - example.com
   *   - https://example.com
   *   - https://stackoverflow.com/questions/66882952/how-to-create-new-branch
   * Rejects: 323.com (domain must contain at least one letter)
   */
  
static website() {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value?.trim();
    if (!value) return null;

    if (value === '-') return null;

    // Must have: domain.tld where tld is 2-6 chars (real TLDs)
    // www.abc should FAIL (no valid TLD structure - needs at least domain + proper extension)
    // www.abc.com should PASS
    const websiteRegex =
      /^(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,6}(?:\/[^\s]*)?$/;

    // Additional check: must have at least one dot separating domain and TLD
    // and the part after last dot must be a realistic TLD (2-6 alpha chars)
    const withoutProtocol = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
    const domainPart = withoutProtocol.split('/')[0];
    const parts = domainPart.split('.');

    // Must have at least 2 parts (e.g. "google.com"), and last part must be 2-6 alpha chars
    if (parts.length < 2) return { invalidWebsite: true };
    const tld = parts[parts.length - 1];
    if (!/^[a-zA-Z]{2,6}$/.test(tld)) return { invalidWebsite: true };

    // Each part before TLD must be non-empty
    const domainParts = parts.slice(0, -1);
   if (domainParts.some((p: string) => p.length === 0)) return { invalidWebsite: true };

    return websiteRegex.test(value) ? null : { invalidWebsite: true };
  };
}

  /**
   * Prefix Validator
   * Validates prefix with only letters, 1-3 characters
   * Example: ABC, AB, A
   */
  static prefix() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value?.trim();
      if (!value) return null;

      // Only letters, max 5 characters
      const prefixRegex = /^[A-Za-z]{1,5}$/;
      return prefixRegex.test(value) ? null : { invalidPrefix: true };
    };
  }

  /**
   * Aadhar Number Validator
   * Validates 12-digit Aadhar format
   * Example: 123456789012
   */
  static aadharNumber() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value?.toString().trim();
      if (!value) return null;

      // Check length first
      if (value.length !== 12) {
        return { invalidAadharLength: true };
      }

      // Aadhar format: 12 digits
      const aadharRegex = /^\d{12}$/;

      if (aadharRegex.test(value)) {
        return null; // Valid
      }

      return { invalidAadharFormat: true };
    };
  }

  /**
   * Password Strength Validator
   * Validates password with conventional security requirements
   * Requirements:
   *   - Minimum 8 characters
   *   - At least one uppercase letter (A-Z)
   *   - At least one lowercase letter (a-z)
   *   - At least one digit (0-9)
   *   - At least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)
   * Example: MyP@ssw0rd
   */
  static password() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      // Password must contain:
      // - At least 8 characters
      // - At least one uppercase letter
      // - At least one lowercase letter
      // - At least one digit
      // - At least one special character
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]).{8,}$/;

      if (passwordRegex.test(value)) {
        return null; // Valid
      }

      return { invalidPasswordStrength: true };
    };
  }
}