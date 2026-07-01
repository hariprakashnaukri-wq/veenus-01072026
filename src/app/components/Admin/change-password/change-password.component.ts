import { Component, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';
import { FormInputComponent } from '../../../shared/form/form-input/form-input';
import { ChangePasswordService, UpdatePasswordRequest, LoggedInUser } from '../change-password/change-password.service';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { getValidationMessage } from '../../../services/validation/common-validators';
import { AlertModalComponent } from '../../../shared/form/modal/alert-modal/alert-modal';
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormInputComponent, SmartContainerComponent, AlertModalComponent, ClearConfirmModalComponent],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Change Password',
    redirectURL: '/admin',
    listRoute: '/admin',
    showRightButton: false,
    skipValidation: true,
    width: 'sm'
  };

  changePasswordForm!: FormGroup;
  isLoading = false;
  private loggedInUserId: number = 0;

  // Alert Modal
  showAlertModal = false;
  alertModalMessage = '';

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  constructor(
    private fb: FormBuilder,
    private changePasswordService: ChangePasswordService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadLoggedInUser();
  }

  private initializeForm(): void {
    this.changePasswordForm = this.fb.group({
      employeeName: [{ value: '', disabled: true }],
      userName: [{ value: '', disabled: true }],
      newPassword: ['', Validators.required],
      confirmPassword: ['', Validators.required]
    }, {
      validators: this.createPasswordMatchValidator()
    });
  }

  private createPasswordValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (!value) {
        return null;
      }

      const validationRules = {
        hasUpperCase: /[A-Z]/.test(value),
        hasLowerCase: /[a-z]/.test(value),
        hasNumeric: /[0-9]/.test(value),
        hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(value),
        hasMinLength: value.length >= 8
      };

      const isValid = Object.values(validationRules).every(rule => rule);

      if (!isValid) {
        return {
          passwordStrength: {
            ...validationRules,
            message: 'Password does not meet requirements'
          }
        };
      }

      return null;
    };
  }

  private createPasswordMatchValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const newPassword = group.get('newPassword')?.value;
      const confirmPassword = group.get('confirmPassword')?.value;

      if (!confirmPassword) {
        return null;
      }

      return newPassword === confirmPassword ? null : { passwordMismatch: true };
    };
  }

  get passwordMismatch(): boolean {
    return this.changePasswordForm.hasError('passwordMismatch') &&
      this.changePasswordForm.get('confirmPassword')?.touched || false;
  }

  private loadLoggedInUser(): void {
    this.changePasswordService.getLoggedInUserDetails().subscribe({
      next: (user: LoggedInUser) => {
        this.loggedInUserId = user.userId;
        this.changePasswordForm.patchValue({
          employeeName: user.employeeName?.trim(),
          userName: user.userName?.trim()
        });
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading logged-in user details:', error);
      }
    });
  }

  changePassword(): void {
    if (this.changePasswordForm.invalid || this.passwordMismatch) {
      this.changePasswordForm.markAllAsTouched();
      this.showFieldValidationErrors();

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    this.isLoading = true;
    const formValue = this.changePasswordForm.getRawValue();

    const request: UpdatePasswordRequest = {
      userId: this.loggedInUserId,
      newPassword: formValue.newPassword,
      confirmPassword: formValue.confirmPassword
    };

    this.changePasswordService.updatePassword(request).subscribe({
      next: (response) => {
        if (response?.success === false) {
          const message = response?.message || response?.result || 'An error occurred while changing password.';
          this.ngZone.run(() => {
            this.isLoading = false;
            this.showAlert(message);
          });
          return;
        }
        this.ngZone.run(() => {
          this.isLoading = false;
          this.successModalService.show({
            title: response?.result || 'Password changed successfully!',
            message: response?.result || 'Password changed successfully!',
            ctaText: 'Continue',
            onCTA: () => { this.clearForm(); },
            autoHideDuration: 2000,
          });
          this.clearForm();
        });
      },
      error: (error) => {
        const message = error?.error?.message || error?.error?.result || error?.message || 'Failed to change password. Please try again.';
        this.isLoading = false;
        this.showAlert(message);
      }
    });
  }

  clearForm(): void {
    const employeeName = this.changePasswordForm.get('employeeName')?.value;
    const userName = this.changePasswordForm.get('userName')?.value;

    this.changePasswordForm.reset({
      employeeName: employeeName,
      userName: userName,
      newPassword: '',       // ✅ cleared
      confirmPassword: ''    // ✅ cleared
    });

    // ✅ Reset touched/dirty state so validation errors disappear
    this.changePasswordForm.get('newPassword')?.markAsUntouched();
    this.changePasswordForm.get('confirmPassword')?.markAsUntouched();

    this.isLoading = false;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.cdr.detectChanges();
  }
  getValidationErrorMessage(fieldName: string): string {
    const control = this.changePasswordForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    // Check for form-level password mismatch error
    if (fieldName === 'confirmPassword' && this.changePasswordForm.errors?.['passwordMismatch']) {
      return 'Passwords do not match';
    }

    return getValidationMessage(fieldName, control.errors);
  }

  private showFieldValidationErrors(): void {
    const controls = this.changePasswordForm.controls;

    // Reset all error flags and messages
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });

    // Check for form-level password mismatch
    if (this.changePasswordForm.errors?.['passwordMismatch']) {
      this.fieldValidationErrors['confirmPassword'] = true;
      this.validationErrors['confirmPassword'] = 'Passwords do not match';
    }

    // Don't auto-clear - let user input clear them
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
  }

  showClearConfirm: boolean = false;

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.clearForm();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
  }
  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges();
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  passwordsMatch(): boolean {
    const password = this.changePasswordForm.get('newPassword')?.value;
    const confirmPassword = this.changePasswordForm.get('confirmPassword')?.value;
    return password === confirmPassword && password !== '' && confirmPassword !== '';
  }
}
