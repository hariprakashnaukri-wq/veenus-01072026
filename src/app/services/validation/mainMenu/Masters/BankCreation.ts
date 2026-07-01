import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ValidationConfig } from '../../base-validation.service';

export class BankFormValidation {
  static config: ValidationConfig = {
    companyID: {
      messages: {
        required: 'Required',
      },
    },
    ifscCode: {
      realTime: true,
      blockEntering: {
        allowedChars: 'A-Z0-9',
        uppercase: true,
        maxLength: 11,
      },
      messages: {
        required: 'Required',
        invalidIFSC: 'Enter valid IFSC',
      },
    },
    branchName: {
      realTime: true,
      blockEntering: {
        alphaNumeric: true,
        allowSpaces: true,
        maxLength: 50,
      },
      messages: {
        required: 'Required',
        invalidBranchName: 'Must be valid (letters & numbers only)',
      },
    },
    bankPrefix: {
      blockEntering: {
        alphaNumeric: true,
        uppercase: true,
        maxLength: 3,
      },
      messages: {
        required: 'Required',
        maxlength: 'Max 3 characters',
      },
    },
    bankID: {
      messages: {
        required: 'Required',
      },
    },
    date: {
      messages: {
        required: 'Required',
      },
    },
    accountName: {
      realTime: true,
      blockEntering: {
        alphaOnly: true,
        allowSpaces: true,
        maxLength: 50,
      },
      messages: {
        required: 'Required',
        minlength: 'Must be at least 3 characters',
        invalidAccountHolderName: 'Alphabets only',
      },
    },
    accountNo: {
      realTime: true,
      blockEntering: {
         allowedChars: '0-9-',
        maxLength: 18,
      },
      messages: {
        required: 'Required',
        invalidAccountNumber: 'Must be 5 to 18 digits',
      },
    },
    branchAddress: {
      messages: {
        required: 'Required',
      },
    },
    opBalance: {
      messages: {
        required: 'Required',
      },
    },
    accountType: {
      messages: {
        required: 'Required',
      },
    },
  };

  static ifscValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const value = String(control.value).toUpperCase().trim();
      const regex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      return regex.test(value) ? null : { invalidIFSC: true };
    };
  }

static accountNumberValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const regex = /^[0-9\-]{5,18}$/;
      return regex.test(control.value) ? null : { invalidAccountNumber: true };
    };
}

  static accountHolderNameValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const regex = /^[A-Za-z ]{3,50}$/;
      return regex.test(control.value) ? null : { invalidAccountHolderName: true };
    };
  }

  static branchNameValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const regex = /^[A-Za-z0-9 ]{2,50}$/;
      return regex.test(control.value) ? null : { invalidBranchName: true };
    };
  }
   static bankPrefixValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      // Allows uppercase/lowercase letters, numbers, and hyphens, 1-3 characters long
      const regex = /^[A-Z0-9-]{1,3}$/i; // 'i' flag makes it case-insensitive
      return regex.test(control.value) ? null : { invalidBankPrefix: true };
    };
  }
}
