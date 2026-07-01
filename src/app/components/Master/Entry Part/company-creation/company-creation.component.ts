import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
  NgZone,
} from '@angular/core';
import { HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CompanyCreationService } from './company-creation.service';
import { City } from './company.interfaces';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { CommonValidators, getValidationMessage } from '../../../../services/validation/common-validators';
import { ImageModalComponent } from '../../../../shared/form/modal/image-modal/image-modal';
import { StatusToggleComponent } from "../../../../shared/form/status-toggle/status-toggle";
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';

@Component({
  selector: 'app-company-creation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, FormInputComponent, SmartContainerComponent, ImageModalComponent, StatusToggleComponent, ClearConfirmModalComponent, AlertModalComponent],
  templateUrl: './company-creation.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CompanyCreationComponent implements OnInit {
  // Container configuration
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Company Creation',
    redirectURL: '/company-creation-list',
    listRoute: '/company-creation-list',
    rightButtonText: 'List',
    skipValidation: true
  };

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  fieldValidationErrors: { [key: string]: boolean } = {};
  companyForm!: FormGroup;
  cities: City[] = [];
  // Formatted options for dropdowns
  cityOptions: SelectOption[] = [];
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  // Image upload properties
  uploadedFileName: string = '';
  uploadedFileSize: number = 0;
  uploadedImageFile: File | null = null;
  imagePreviewUrl: string = '';
  hasExistingLogo: boolean = false;  // Track if company already has a logo
  imageChanged: boolean = false;     // Track if user changed the image
  existingLogoBase64: string = '';   // Store original base64 for re-sending

  showSuccessNotification: boolean = false;
  successNotificationTitle: string = '';
  successNotificationMessage: string = '';

  isEditMode: boolean = false;
  updateId: number | null = null;
  showCompanyNameError: boolean = false;
  validationErrors: { [key: string]: string } = {};

  showImageModal: boolean = false;
  selectedImageUrl: string = '';
  selectedImageCompanyName: string = '';


  // Logo Viewer Properties
  showLogoViewer: boolean = false;
  logoViewerUrl: string = '';

  // 1. Real value stored in form (as string or number)
  displayOpBalance: string = '0.00';

  // 2. Focus → clear 0.00 instantly
  onOpBalanceFocus() {
    if (this.displayOpBalance === '0.00' || this.displayOpBalance === '0') {
      this.displayOpBalance = '';
    }
  }

  // 3. Blur → if empty → show 0.00 + format to 2 decimals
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
    // Update actual form control
    this.companyForm.patchValue({ opBalance: this.displayOpBalance });
  }

  // 4. Live typing
  onOpBalanceInput(event: any) {
    this.displayOpBalance = event.target.value;
  }
  constructor(
    private fb: FormBuilder,
    private companyService: CompanyCreationService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit() {
    this.initializeForm();
    this.fetchCities();

    const opVal = this.companyForm.get('opBalance')?.value;
    this.displayOpBalance = opVal ? parseFloat(opVal).toFixed(2) : '0.00';

    if (this.isEditMode) {
      this.companyForm.get('opBalance')?.valueChanges.subscribe((val) => {
        this.displayOpBalance = val ? parseFloat(val).toFixed(2) : '0.00';
      });
    }

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode && id) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.fetchCompanyById(Number(id));
      }
    });
  }

  initializeForm(): void {
    this.companyForm = this.fb.group({
      companyName: ['', Validators.required],
      prefix: ['', [Validators.required, Validators.maxLength(5), CommonValidators.prefix()]],
      contactPerson: ['', Validators.required],
      cityID: [null, Validators.required],
      gstno: ['', [Validators.required, CommonValidators.gstNumber()]],
      email: ['', [Validators.required, CommonValidators.email()]],
      contactNo: ['', Validators.required],
      companyAddress: ['', Validators.required],
      website: ['', [Validators.required, CommonValidators.website()]],
      startDate: [this.getCurrentDate(), Validators.required],
      opBalance: [0.0, [Validators.required, Validators.min(0)]],
      opBalType: ['C', Validators.required],
      active: [true],
    });

    // Auto-trim prefix + convert to uppercase as user types
    this.companyForm.get('prefix')?.valueChanges.subscribe((value) => {
      if (value && typeof value === 'string') {
        const trimmed = value.trim().toUpperCase();
        if (trimmed !== value) {
          this.companyForm.get('prefix')?.setValue(trimmed, { emitEvent: false });
        }
      }
    });
  }
  // Logo Viewer Methods
  viewLogo(): void {
    if (this.imagePreviewUrl) {
      this.selectedImageUrl = this.imagePreviewUrl;
      this.selectedImageCompanyName = this.companyForm.get('companyName')?.value || 'Company Logo';
      this.showImageModal = true;
      this.cdr.detectChanges();
    }
  }
  closeImageModal(): void {
    this.showImageModal = false;
    this.selectedImageUrl = '';
    this.selectedImageCompanyName = '';
  }


  getValidationErrorMessage(fieldName: string): string {
    const control = this.companyForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';
    return getValidationMessage(fieldName, control.errors);
  }

  fetchCities() {
    this.companyService.getCities().subscribe({
      next: (response) => {
        if (response && response.success && Array.isArray(response.result)) {
          this.cities = response.result;
          this.cityOptions = this.cities.map((city) => ({
            value: city.id,
            label: city.cityName,
          }));
        }
      },
      error: (err: any) => { },
    });
  }

  fetchCompanyById(id: number): void {
    this.companyService.getCompanyById(id).subscribe({
      next: (response: any) => {
        let item: any = null;
        if (response.success && response.result) {
          item = response.result;
        } else if (response.id) {
          item = response;
        }

        if (item) {
          // Wrap everything in ngZone.run() to ensure change detection
          this.ngZone.run(() => {
            this.updateId = item.id;

            // Get the actual opBalance from API
            const apiOpBalance = item.opBalance || 0;

            // Format it properly for display
            this.displayOpBalance = parseFloat(apiOpBalance).toFixed(2);

            this.companyForm.patchValue({
              companyName: (item.companyName || '').trim(),
              prefix: (item.prefix || '').trim(),
              contactPerson: (item.contactPerson || '').trim(),
              contactNo: (item.contactNo || '').trim(),
              email: (item.email || '').trim(),
              companyAddress: (item.companyAddress || '').trim(),
              gstno: (item.gstno || '').trim(),
              cityID: item.cityID,
              startDate: item.startDate ? item.startDate.split('T')[0] : '',
              opBalance: apiOpBalance, // Save real value to form
              opBalType: item.opBalType || 'C',
              website: (item.website || '').trim(),
              active: item.active === 'Y',
            });

            // Rest of your image logic...
            if (item.logoUrl) {
              this.imagePreviewUrl = item.logoUrl;
              this.existingLogoBase64 = item.logoUrl;
              const urlParts = item.logoUrl.split('/');
              this.uploadedFileName = urlParts[urlParts.length - 1] || 'company-logo.jpg';
              this.hasExistingLogo = true;
            } else if (item.logoBase64) {
              this.imagePreviewUrl = item.logoBase64.startsWith('data:')
                ? item.logoBase64
                : `data:image/jpeg;base64,${item.logoBase64}`;
              this.existingLogoBase64 = item.logoBase64; // Store original base64
              this.uploadedFileName = 'company-logo.jpg';
              this.hasExistingLogo = true;
            } else if (item.logo) {
              this.imagePreviewUrl = item.logo.startsWith('data:')
                ? item.logo
                : `data:image/jpeg;base64,${item.logo}`;
              this.existingLogoBase64 = item.logo; // Store original base64
              this.uploadedFileName = 'company-logo.jpg';
              this.hasExistingLogo = true;
            } else if (item.companyLogo) {
              this.imagePreviewUrl = item.companyLogo.startsWith('data:')
                ? item.companyLogo
                : `data:image/jpeg;base64,${item.companyLogo}`;
              this.existingLogoBase64 = item.companyLogo; // Store original base64
              this.uploadedFileName = 'company-logo.jpg';
              this.hasExistingLogo = true;
            }

            this.cdr.detectChanges();
          });
        }
      },
      error: (error: any) => { },
    });
  }

  showAlert(message: string): void {
    this.alertModalMessage = message;
    this.showAlertModal = true;
    this.cdr.detectChanges(); // Trigger change detection immediately
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges(); // Ensure UI updates immediately
  }

  handleRedirect(): void {
    this.router.navigate(['/company-creation-list']);
  }

  onSave(): void {
    this.saveCompany();
  }

  onClear(): void {
    if (this.isEditMode) {
      const target = this.containerConfig?.listRoute || '/company-creation-list';
      this.router.navigate([target]);
      return;
    }

    this.clearForm();
    // Exit edit mode and clear URL params
    this.isEditMode = false;
    this.updateId = null;
    this.router.navigate(['/company-creation']);
  }

  saveCompany() {
    if (this.companyForm.invalid) {
      this.companyForm.markAllAsTouched();
      this.showFieldValidationErrors();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const formValue = this.companyForm.value;
    const selectedCity = this.cities.find((city) => city.id === formValue.cityID);
    const cityName = selectedCity ? selectedCity.cityName : '';

    const formData = new FormData();
    formData.append('id', this.isEditMode && this.updateId ? this.updateId.toString() : '0');
    formData.append('companyName', formValue.companyName.trim().replace(/\s+/g, ' '));
    formData.append('prefix', formValue.prefix.trim());
    formData.append('contactPerson', formValue.contactPerson.trim().replace(/\s+/g, ' '));
    formData.append('contactNo', formValue.contactNo.trim());
    formData.append('email', formValue.email.trim());
    formData.append('companyAddress', formValue.companyAddress.trim());
    formData.append('gstno', formValue.gstno.trim());
    formData.append('cityID', formValue.cityID.toString());
    formData.append('startDate', formValue.startDate);
    formData.append('opBalance', formValue.opBalance.toString());
    formData.append('opBalType', formValue.opBalType);
    formData.append('website', formValue.website.trim() || '');
    formData.append('active', formValue.active ? 'Y' : 'N');
    formData.append('createdBy', '1');
    formData.append('createdDt', new Date().toISOString());
    formData.append('cityName', cityName);
    formData.append('createdName', 'Admin');

    // Handle image upload
    if (this.uploadedImageFile) {
      // User selected a new image - send it (works for both create and update)
      formData.append('logo', this.uploadedImageFile, this.uploadedImageFile.name);
    } else if (this.isEditMode && this.hasExistingLogo && !this.imageChanged && this.existingLogoBase64) {
      // Edit mode: User didn't change the image, send existing logo back
      const existingLogoFile = this.base64ToFile(this.existingLogoBase64, this.uploadedFileName || 'company-logo.jpg');
      formData.append('logo', existingLogoFile, existingLogoFile.name);
    }
    const apiCall = this.isEditMode
      ? this.companyService.updateCompanyWithFormData(formData)
      : this.companyService.createCompanyWithFormData(formData);

    apiCall.subscribe({
      next: (response: any) => {
        // Check if response.success is false
        if (response.success === false) {
          const message = response?.message || response?.error?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }

        // Use backend message directly
        const apiMessage = response?.message || (this.isEditMode
          ? 'Company Updated Successfully!'
          : 'Company Created Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Company List',
            onCTA: () => this.router.navigate(['/company-creation-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/company-creation-list',
          });

          if (!this.isEditMode) this.clearForm();
        });
      },
      error: (err: any) => {
        const message = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        this.ngZone.run(() => {
          this.alertModalMessage = message;
          this.showAlertModal = true;
          this.cdr.detectChanges();
        });
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },
    });
  }

  private showFieldValidationErrors(): void {
    const controls = this.companyForm.controls;

    // Reset all error flags and messages
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    let hasErrors = false;

    Object.keys(controls).forEach((key) => {
      const control = controls[key];

      // Only show errors for invalid AND touched fields
      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
        hasErrors = true;
      }
    });

    // Don't auto-clear - let user input clear them
    this.cdr.detectChanges();
  }



  onSuccessNotificationDismiss(): void {
    this.showSuccessNotification = false;
    this.successNotificationTitle = '';
    this.successNotificationMessage = '';
    this.cdr.detectChanges();
  }

  onSuccessNotificationGoToList(): void {
    this.showSuccessNotification = false;
    this.successNotificationTitle = '';
    this.successNotificationMessage = '';
    this.router.navigate(['/company-creation-list']);
  }

  onCancel(): void {
    this.router.navigate(['/company-creation-list']);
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

  clearForm() {
    this.companyForm.reset({
      companyName: '',
      prefix: '',
      contactPerson: '',
      contactNo: '',
      email: '',
      companyAddress: '',
      gstno: '',
      cityID: null,
      startDate: this.getCurrentDate(),
      opBalance: 0.0,
      opBalType: 'C',
      website: '',
      active: true,
    });
    this.uploadedFileName = '';
    this.uploadedFileSize = 0;
    this.uploadedImageFile = null;
    this.imagePreviewUrl = '';
    this.hasExistingLogo = false;
    this.imageChanged = false;
    this.existingLogoBase64 = '';

    // Clear validation error flags and messages
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.showCompanyNameError = false;

    // Reset the display balance
    this.displayOpBalance = '0.00';
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    if (!file.type.match(/image\/(jpeg|jpg|png|avif|webp)/)) {
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      input.value = '';
      return;
    }

    this.uploadedImageFile = file;
    this.uploadedFileName = file.name;
    this.uploadedFileSize = Math.round(file.size / 1024); // Convert to KB
    this.imageChanged = true; // Mark that user changed the image

    // Show preview - wrapped in ngZone to ensure change detection
    const reader = new FileReader();
    reader.onload = () => {
      this.ngZone.run(() => {
        this.imagePreviewUrl = reader.result as string;
        this.cdr.detectChanges();
      });
    };
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.uploadedFileName = '';
    this.uploadedFileSize = 0;
    this.uploadedImageFile = null;
    this.imagePreviewUrl = '';
    this.imageChanged = true; // Mark that image was removed
    if (this.fileInput && this.fileInput.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
    this.cdr.detectChanges();
  }

  onCompanyNameChange(): void {
    if (this.showCompanyNameError) {
      this.showCompanyNameError = false;
    }
    // Clear the validation error for company name
    if (this.fieldValidationErrors['companyName']) {
      this.fieldValidationErrors['companyName'] = false;
    }
  }

  clearFieldError(fieldName: string): void {
    const control = this.companyForm.get(fieldName);

    // Only clear if the field is valid
    if (control && control.valid) {
      if (this.fieldValidationErrors[fieldName]) {
        this.fieldValidationErrors[fieldName] = false;
      }
      if (this.validationErrors[fieldName]) {
        delete this.validationErrors[fieldName];
      }
    }
  }
  onFieldInput(fieldName: string): void { //new method to handle real-time validation clearing
    const control = this.companyForm.get(fieldName);
    // Clear errors only when field becomes valid
    if (control && control.valid) {
      this.clearFieldError(fieldName);
    }
  }

  toggleActive(): void {
    const current = this.companyForm.get('active')?.value;
    this.companyForm.patchValue({ active: !current });
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Convert base64 string to File object
  base64ToFile(base64String: string, filename: string): File {
    // Remove data URI prefix if present
    const base64Data = base64String.includes('base64,')
      ? base64String.split('base64,')[1]
      : base64String;

    // Convert base64 to binary
    const byteString = atob(base64Data);
    const arrayBuffer = new ArrayBuffer(byteString.length);
    const uint8Array = new Uint8Array(arrayBuffer);

    for (let i = 0; i < byteString.length; i++) {
      uint8Array[i] = byteString.charCodeAt(i);
    }

    // Create blob and file
    const blob = new Blob([uint8Array], { type: 'image/jpeg' });
    return new File([blob], filename, { type: 'image/jpeg' });
  }



  closeLogoViewer(): void {
    this.showLogoViewer = false;
    this.logoViewerUrl = '';
  }

  isLogoImage(): boolean {
    if (!this.logoViewerUrl) return false;
    // Since company logo is always an image (JPG, PNG, etc.)
    return true;
  }

  getSafeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
