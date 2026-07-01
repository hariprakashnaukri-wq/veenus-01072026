import { Component, OnInit, ViewChild, ChangeDetectorRef, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BankCreationService } from './bank-creation.service';
import { Company, BankApiResponse, bank } from './bank-creation.interfaces';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { BankFormValidation } from '../../../../services/validation/mainMenu/Masters/BankCreation';
import { CommonValidators } from '../../../../services/validation/common-validators';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-bank-creation',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    FormInputComponent,
    SmartContainerComponent,
    ImageModalComponent,
    ClearConfirmModalComponent,
    AlertModalComponent
  ],
  templateUrl: './bank-creation.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class BankCreation implements OnInit {
  @ViewChild(SmartContainerComponent) smartContainer!: SmartContainerComponent;
  bankForm!: FormGroup;
  companies: Company[] = [];
  banks: bank[] = [];
  companyOptions: SelectOption[] = [];
  bankOptions: SelectOption[] = [];
  accountTypeOptions: SelectOption[] = [
    { value: 'CA', label: 'Current Account' },
    { value: 'LA', label: 'Loan Account' },
    { value: 'SA', label: 'Savings Account' },
  ];

  isEditMode: boolean = false;
  updateId: number | null = null;

  // Passbook Image Properties
  hasUploadedPassbook: boolean = false;
  passbookImageUrl: string = '';
  passbookImageName: string = '';
  passbookImageSize: number = 0;
  passbookImageFile: File | null = null;
  showPassbookViewer: boolean = false;

  // Alert Modal Properties
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Display property for Opening Balance (site creation pattern)
  displayOpBalance: string = '0.00';

  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Bank Creation',
    redirectURL: '/bank-creation-list',
    rightButtonText: 'List',
    listRoute: '/bank-creation-list',
    successTitle: 'Bank Created Successfully!',
    successMessage: 'Your bank has been saved and is now active.',
    updateSuccessTitle: 'Bank Updated Successfully!',
    updateSuccessMessage: 'Your changes have been saved.',
  };

  // Validation config reference
  validationConfig = BankFormValidation.config;

  constructor(
    private fb: FormBuilder,
    private bankService: BankCreationService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private successModalService: SuccessModalService
  ) { }

  ngOnInit() {
    this.initializeForm();
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode && id) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        this.loadCompaniesAndBank(Number(id));
      } else {
        this.fetchCompanies();
        this.fetchBanks();
      }
    });
    setTimeout(() => this.setupRealTimeValidation(), 100);
  }

  initializeForm(): void {
    this.bankForm = this.fb.group({
      companyID: [null, Validators.required],
      bankID: [null, Validators.required],
      bankPrefix: ['', Validators.required],
      date: [this.getCurrentDate(), Validators.required],
      accountName: [
        '',
        [
          Validators.required,
        ],
      ],
      accountNo: ['', [Validators.required, BankFormValidation.accountNumberValidator()]],
      branchName: ['', [Validators.required]],
      branchAddress: ['', Validators.required],
      ifscCode: ['', [Validators.required]],
      opBalance: [0.0, [Validators.required, Validators.min(0)]],
      opBalType: ['C'],
      accountType: ['CA', Validators.required],
      active: [true],
    });
  }

  private setupRealTimeValidation(): void {
    if (!this.smartContainer) {
      return;
    }

    // IFSC Code real-time validation and uppercase transformation
    this.bankForm.get('ifscCode')?.valueChanges.subscribe((value) => {
      if (value && String(value).trim() !== '') {
        const control = this.bankForm.get('ifscCode');

        // Convert to uppercase
        const upperValue = String(value).toUpperCase();
        if (value !== upperValue) {
          control?.setValue(upperValue, { emitEvent: false });
        }
        control?.markAsTouched();
        const strippedLength = String(value).replace(/-/g, '').length;
        if (strippedLength > 0 && strippedLength < 11) {
          // Still typing real characters — hide error
          delete this.smartContainer.validationErrors['ifscCode'];
          delete this.smartContainer.fieldValidationErrors['ifscCode'];
        } else {
          // strippedLength === 0 (only hyphens) OR >= 11 (complete attempt)
          if (control?.invalid) {
            this.smartContainer.validationErrors['ifscCode'] = 'Enter valid IFSC';
            this.smartContainer.fieldValidationErrors['ifscCode'] = true;
          } else {
            delete this.smartContainer.validationErrors['ifscCode'];
            delete this.smartContainer.fieldValidationErrors['ifscCode'];
          }
        }
        this.cdr.detectChanges();
      }
    });

    // Account Number real-time validation
    // this.bankForm.get('accountNo')?.valueChanges.subscribe((value) => {
    //   if (value && String(value).trim() !== '') {
    //     const control = this.bankForm.get('accountNo');
    //     control?.markAsTouched();

    //     if (control?.invalid) {
    //       this.smartContainer.validationErrors['accountNo'] = '5 to 18 digits';
    //       this.smartContainer.fieldValidationErrors['accountNo'] = true;
    //     } else {
    //       delete this.smartContainer.validationErrors['accountNo'];
    //       delete this.smartContainer.fieldValidationErrors['accountNo'];
    //     }
    //     this.cdr.detectChanges();
    //   }
    // });

    // Account Name real-time validation
    this.bankForm.get('accountName')?.valueChanges.subscribe((value) => {
      if (value && String(value).trim() !== '') {
        const control = this.bankForm.get('accountName');
        control?.markAsTouched();

        if (control?.invalid) {

          this.smartContainer.fieldValidationErrors['accountName'] = true;
        } else {
          delete this.smartContainer.validationErrors['accountName'];
          delete this.smartContainer.fieldValidationErrors['accountName'];
        }
        this.cdr.detectChanges();
      }
    });

    // Branch Name real-time validation
    this.bankForm.get('branchName')?.valueChanges.subscribe((value) => {
      if (value && String(value).trim() !== '') {
        const control = this.bankForm.get('branchName');
        control?.markAsTouched();

        if (control?.invalid) {
          this.smartContainer.validationErrors['branchName'] =
            'Must be valid (letters & numbers only)';
          this.smartContainer.fieldValidationErrors['branchName'] = true;
        } else {
          delete this.smartContainer.validationErrors['branchName'];
          delete this.smartContainer.fieldValidationErrors['branchName'];
        }
        this.cdr.detectChanges();
      }
    });
  }

  fetchCompanies() {
    this.bankService.getCompanies().subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.companies = response.result;
          this.companyOptions = this.companies.map((company) => ({
            value: company.id,
            label: company.companyName.trim(),
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        if (this.smartContainer) {
          this.smartContainer.showError('Error loading companies');
        }
      },
    });
  }

  fetchBanks() {
    this.bankService.getbank().subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.banks = response.result;
          this.bankOptions = this.banks.map((bank) => ({
            value: bank.id,
            label: bank.bankName.trim(),
          }));
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        if (this.smartContainer) {
          this.smartContainer.showError('Error loading banks');
        }
      },
    });
  }

  private loadCompaniesAndBank(bankId: number): void {
    this.bankService.getCompanies().subscribe({
      next: (response) => {
        if (response?.success && Array.isArray(response.result)) {
          this.companies = response.result;
          this.companyOptions = this.companies.map((company) => ({
            value: company.id,
            label: company.companyName.trim(),
          }));
          this.fetchBanks();
          this.cdr.detectChanges();
          this.fetchBankById(bankId);
        }
      },
      error: (err: any) => {
        if (this.smartContainer) {
          this.smartContainer.showError('Error loading companies');
        }
      },
    });
  }

  fetchBankById(id: number): void {
    this.bankService.getBankById(id).subscribe({
      next: (response: BankApiResponse) => {
        if (response.success && response.result) {
          const item = response.result;
          this.updateId = item.id;

          const balanceType = item.balanceType?.toLowerCase() === 'y' ? 'D' : 'C';

          // Add inactive company if needed
          const companyExists = this.companyOptions.find(
            (option) => option.value === item.companyID
          );
          if (!companyExists && item.companyName) {
            this.companyOptions = [
              ...this.companyOptions,
              { value: item.companyID, label: item.companyName.trim() },
            ];
          }

          this.bankForm.patchValue({
            companyID: item.companyID,
            bankID: item.bankID || null,
            bankPrefix: (item.bankPrefix || '').trim(),
            bankName: (item.bankName || '').trim(),
            date: item.bankDate.split('T')[0],
            accountName: (item.accountHolderName || '').trim(),
            accountNo: (item.accountNo || '').trim(),
            branchName: (item.branchName || '').trim(),
            branchAddress: (item.brAddress || '').trim(),
            ifscCode: (item.ifsccode || '').trim(),
            opBalance: item.opBalance || 0,
            opBalType: balanceType,
            accountType: item.accountType || 'CA',
            active: item.active === 'Y',
          });

          // Set display property for Opening Balance
          const opBalance = item.opBalance || 0;
          this.displayOpBalance = opBalance.toFixed(2);

          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        if (this.smartContainer) {
          this.smartContainer.showError('Failed to load bank data. Please try again.');
        }
      },
    });
  }

  onSave(formValue: any) {
    const selectedCompany = this.companies.find((c) => c.id === formValue.companyID);
    const selectedBank = this.banks.find((b) => b.id === formValue.bankID);

    // Parse opening balance from display value if needed
    const opBalance = parseFloat(
      String(formValue.opBalance ?? this.displayOpBalance ?? '0').replace(/,/g, '')
    ) || 0;

    const payload = {
      id: this.isEditMode && this.updateId ? this.updateId : 0,
      companyID: formValue.companyID || 0,
      companyName: selectedCompany?.companyName?.trim() || '',
      bankID: formValue.bankID || 0,
      bankDate: formValue.date || new Date().toISOString().split('T')[0],
      bankPrefix: formValue.bankPrefix?.trim() || '',
      bankName: selectedBank?.bankName?.trim() || '',
      accountHolderName: formValue.accountName?.trim() || '',
      accountNo: formValue.accountNo?.trim() || '',
      branchName: formValue.branchName?.trim() || '',
      brAddress: formValue.branchAddress?.trim() || '',
      ifsccode: formValue.ifscCode?.trim()?.toUpperCase() || '',
      opBalance: opBalance,
      accountType: formValue.accountType || 'CA',
      balanceType: formValue.opBalType === 'D' ? 'y' : 'C',
      active: formValue.active ? 'Y' : 'N',
      createdBy: 1,
      createdDt: new Date().toISOString(),
      createdName: '',
      attachments: '',
    };

    const apiCall = this.isEditMode
      ? this.bankService.updateBank(payload)
      : this.bankService.createBank(payload);

    apiCall.subscribe({
      next: (response: any) => {
        if (response.success === false) {
          this.showAlert(response?.message || 'An error occurred. Please try again.');
          return;
        }

        const apiMessage = response?.message ||
          (this.isEditMode ? 'Bank Updated Successfully!' : 'Bank Created Successfully!');

        this.successModalService.show({
          title: 'Success!',
          message: apiMessage,
          ctaText: 'Go to List Page',
          autoRedirectUrl: '/bank-creation-list',
          autoHideDuration: 2000,
        });
        if (!this.isEditMode) this.clearForm();
      },
      error: (err: any) => {
        const message =
          err?.error?.message ||
          err?.message ||
          'An error occurred. Please try again.';
        this.showAlert(message);
      },
    });
  }

  onCancel() {
    this.router.navigate(['/bank-creation-list']);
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



  onClear() {
    this.clearForm();
  }

  clearForm() {
    this.bankForm.reset({
      companyID: null,
      bankID: null,
      bankPrefix: '',
      date: this.getCurrentDate(),
      accountName: '',
      accountNo: '',
      branchName: '',
      branchAddress: '',
      ifscCode: '',
      opBalance: 0,
      opBalType: 'C',
      accountType: 'CA',
      active: true,
    });

    // Reset display property for Opening Balance
    this.displayOpBalance = '0.00';

    // Clear passbook image
    this.removePassbookImage();
  }

  toggleActive(): void {
    const current = this.bankForm.get('active')?.value;
    this.bankForm.patchValue({ active: !current });
  }

  getCurrentDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  clearFieldError(fieldName: string): void {
    const control = this.bankForm.get(fieldName);
    if (control && control.valid) {
      if (this.smartContainer.fieldValidationErrors[fieldName]) {
        delete this.smartContainer.fieldValidationErrors[fieldName];
      }
      if (this.smartContainer.validationErrors[fieldName]) {
        delete this.smartContainer.validationErrors[fieldName];
      }
    }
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

  // Passbook Image Handling Methods
  onPassbookImageChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
      if (!allowedTypes.includes(file.type)) {
        if (this.smartContainer) {
          // this.smartContainer.showError('Please upload a valid image file (JPEG, JPG, PNG, WEBP, or AVIF)');
          this.showAlert('Please upload a valid image file (JPEG, JPG, PNG, WEBP, or AVIF)');
        }
        return;
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB in bytes
      if (file.size > maxSize) {
        if (this.smartContainer) {
          // this.smartContainer.showError('File size must be less than 5MB');
          this.showAlert('File size must be less than 5MB');
        }
        return;
      }

      this.passbookImageFile = file;
      this.passbookImageName = file.name;
      this.passbookImageSize = Math.round(file.size / 1024); // Convert to KB

      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.passbookImageUrl = e.target.result;
        this.hasUploadedPassbook = true;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  removePassbookImage(): void {
    this.hasUploadedPassbook = false;
    this.passbookImageUrl = '';
    this.passbookImageName = '';
    this.passbookImageSize = 0;
    this.passbookImageFile = null;

    // Reset file input
    const fileInput = document.getElementById('bankLogoInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  viewPassbook(): void {
    if (this.hasUploadedPassbook && this.passbookImageUrl) {
      this.showPassbookViewer = true;
      this.cdr.detectChanges();
    }
  }

  closePassbookViewer(): void {
    this.showPassbookViewer = false;
  }

  // Opening Balance Focus/Blur/Input methods (Site Creation pattern)
  onOpBalanceFocus() {
    if (this.displayOpBalance === '0.00' || this.displayOpBalance === '0') {
      this.displayOpBalance = '';
    }
  }

  onOpBalanceBlur() {
    let val = this.displayOpBalance.trim();
    if (!val || val === '' || val === '0') {
      this.displayOpBalance = '0.00';
    } else {
      const num = parseFloat(val.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        this.displayOpBalance = num.toFixed(2);
      } else {
        this.displayOpBalance = '0.00';
      }
    }
    // Update form with numeric value, not string
    this.bankForm.patchValue({ opBalance: parseFloat(this.displayOpBalance) });
  }

  onOpBalanceInput(event: any) {
    this.displayOpBalance = event.target.value;
  }
}
