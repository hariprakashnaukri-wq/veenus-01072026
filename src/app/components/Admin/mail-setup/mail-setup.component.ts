import { Component, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormInputComponent, SelectOption } from '../../../shared/form/form-input/form-input';
import { Router, ActivatedRoute } from '@angular/router';
import { MailSetupService, MailSetupPayload } from './mail-setup-service';
import { SuccessModalService } from '../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../wrappers/container/container';
import { CommonValidators, getValidationMessage } from '../../../services/validation/common-validators';
import { AlertModalComponent } from '../../../shared/form/modal/alert-modal/alert-modal';
import { ClearConfirmModalComponent } from '../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';

@Component({
  selector: 'app-mail-setup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormInputComponent, SmartContainerComponent, AlertModalComponent, ClearConfirmModalComponent],
  templateUrl: './mail-setup.component.html',
  styleUrl: './mail-setup.component.css'
})
export class MailSetupComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Admin',
    breadcrumbSuffix: 'Mail Setup',
    rightButtonText: 'List',
    redirectURL: '/mail-setup-list',
    listRoute: '/mail-setup-list',
    skipValidation: true,
    width: 'sm'
  };

  mailSetupForm!: FormGroup;
  departmentOptions: SelectOption[] = [];
  isLoading = false;
  isSaving = false;
  isEditMode = false;
  mailSetupId: number | null = null;

  // Alert modal
  showAlertModal = false;
  alertMessage = '';

  // Validation
  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private mailSetupService: MailSetupService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit(): void {
    this.initializeForm();

    // Check if we're in edit mode
    this.route.queryParams.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.isEditMode = true;
        this.mailSetupId = parseInt(id);
      }
    });

    // Load departments first, then load mail setup data if in edit mode
    this.loadDepartments();
  }

  initializeForm(): void {
    this.mailSetupForm = this.fb.group({
      mailId: ['', [Validators.required, CommonValidators.email()]],
      password: ['', [Validators.required]],
      smtpServer: ['', Validators.required],
      smtpPort: ['0'],
      department: [null, Validators.required],
      ccMail: [''],
      enableSSL: [true],
      active: [true]
    });
  }

  loadDepartments(): void {
    this.isLoading = true;
    this.mailSetupService.getDepartments().subscribe({
      next: (response) => {
        if (response.success && response.result) {
          this.departmentOptions = response.result.map(dept => ({
            value: dept.id.toString(),
            label: dept.departmentName
          }));
          console.log('Departments loaded:', this.departmentOptions);
        }
        this.isLoading = false;

        if (this.isEditMode && this.mailSetupId) {
          this.loadMailSetupData(this.mailSetupId);
        }
      },
      error: (error) => {
        console.error('Error loading departments:', error);
        this.isLoading = false;
      }
    });
  }

  onSmtpPortChange(value: any): void {
    if (!value) return;
    // const cleanedValue = value.toString().replace(/[^0-9]/g, '');
    const cleanedValue = value.toString().replace(/[^0-9-]/g, '');
    this.mailSetupForm.get('smtpPort')?.setValue(cleanedValue, {
      emitEvent: false
    });
  }

  loadMailSetupData(id: number): void {
    this.isLoading = true;
    this.mailSetupService.getMailSetupById(id).subscribe({
      next: (response) => {
        console.log('Mail setup by ID response:', response);

        // Check if result exists
        if (response.result) {
          const data = response.result;
          console.log('Populating form with data:', data);

          this.mailSetupForm.patchValue({
            mailId: data.emailAddress,
            password: data.emailPassword,
            smtpServer: data.smtpServer,
            smtpPort: data.smtpPort,
            department: data.departmentID.toString(),
            ccMail: data.ccMail || '',
            enableSSL: data.enableSSL,
            active: data.active // Now boolean
          });

          console.log('Form values after patch:', this.mailSetupForm.value);
        } else {
          console.error('No result data in response');
          this.router.navigate(['/mail-setup-list']);
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading mail setup:', error);
        this.router.navigate(['/mail-setup-list']);
        this.isLoading = false;
      }
    });
  }


  handleRedirect(): void {
    console.log('Redirect clicked');
    this.router.navigate(['/mail-setup-list']);
  }


  saveMailSetup(): void {
    if (this.mailSetupForm.invalid) {
      this.mailSetupForm.markAllAsTouched();
      this.showFieldValidationErrors();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (this.isSaving) return;

    const formValue = this.mailSetupForm.value;

    const payload: MailSetupPayload = {
      id: this.isEditMode && this.mailSetupId ? this.mailSetupId : 0,
      emailAddress: formValue.mailId,
      emailPassword: formValue.password,
      smtpServer: formValue.smtpServer,
      smtpPort: (parseInt(formValue.smtpPort) || 0).toString(),
      ccMail: formValue.ccMail || '',
      departmentID: parseInt(formValue.department),
      enableSSL: formValue.enableSSL,
      active: formValue.active,
      createdBy: 1,
      createdDt: new Date().toISOString()
    };

    this.isSaving = true;
    this.cdr.detectChanges(); // ← Force button to show disabled immediately

    this.mailSetupService.addMailSetup(payload).subscribe({
      next: (response) => {
        this.ngZone.run(() => {           // ← All state inside ngZone.run()
          this.isSaving = false;
          console.log('Save response:', response);

          if (response.success) {
            const apiMessage = response?.result || 'Mail setup saved successfully!';
            this.successModalService.show({
              title: apiMessage,
              message: apiMessage,
              ctaText: 'Go to Mail Setup List',
              onCTA: () => this.router.navigate(['/mail-setup-list']),
              autoHideDuration: 2000,
              autoRedirectUrl: '/mail-setup-list',
            });
          } else {
            this.alertMessage = response.result || 'Failed to save mail setup.';
            this.showAlertModal = true;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        this.ngZone.run(() => {           // ← Same here
          this.isSaving = false;
          const serverMessage = error?.error?.result;
          this.alertMessage = serverMessage || 'An error occurred while saving. Please try again.';
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
      }
    });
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
  clearForm(): void {
    this.mailSetupForm.reset({
      mailId: '',
      password: '',
      smtpServer: '',
      smtpPort: '',
      department: null,
      ccMail: '',
      enableSSL: true,
      active: true
    });
    this.fieldValidationErrors = {};
    this.validationErrors = {};
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.mailSetupForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    return getValidationMessage(fieldName, control.errors);
  }

  private showFieldValidationErrors(): void {
    const controls = this.mailSetupForm.controls;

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

  // Password Strength Indicator methods
  // getPasswordStrength(): number {
  //   const password = this.mailSetupForm.get('password')?.value || '';
  //   if (!password) return 0;

  //   let strength = 0;

  //   // Check each requirement
  //   if (password.length >= 8) strength++;
  //   if (/[A-Z]/.test(password)) strength++;
  //   if (/[a-z]/.test(password)) strength++;
  //   if (/\d/.test(password)) strength++;
  //   if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) strength++;

  //   // Return strength level (1=weak, 2=medium, 3=strong)
  //   if (strength <= 2) return 1; // Weak
  //   if (strength <= 4) return 2; // Medium
  //   return 3; // Strong
  // }

  // getPasswordStrengthText(): string {
  //   const strength = this.getPasswordStrength();
  //   if (strength === 1) return 'Weak Password';
  //   if (strength === 2) return 'Medium Password';
  //   return 'Strong Password';
  // }

  onNumericFieldFocus(fieldName: string): void {
    const control = this.mailSetupForm.get(fieldName);
    if (control) {
      const value = control.value;
      if (value === '0' || value === '0.0' || value === '0.00' || value === 0) {
        control.setValue('', { emitEvent: false });
      }
    }
  }

  onNumericFieldBlur(fieldName: string): void {
    const control = this.mailSetupForm.get(fieldName);
    if (control) {
      const value = control.value;
      if (!value || (typeof value === 'string' && value.trim() === '')) {
        control.setValue(0, { emitEvent: false });
      }
    }
  }

  toggleSSL(): void {
    const currentValue = this.mailSetupForm.get('enableSSL')?.value;
    this.mailSetupForm.patchValue({ enableSSL: !currentValue });
  }

  toggleActive(): void {
    const currentValue = this.mailSetupForm.get('active')?.value;
    this.mailSetupForm.patchValue({ active: !currentValue });
  }
}
