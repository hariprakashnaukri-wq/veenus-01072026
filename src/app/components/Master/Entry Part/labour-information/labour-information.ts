import {
  Component,
  OnInit,
  ChangeDetectorRef,
  NgZone,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { SmartContainerComponent, SmartContainerConfig } from '../../../../wrappers/container/container';
import { SuccessModalService } from '../../../../shared/form/modal/success-modal/SucessModalService';
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { LabourInformationService } from './labour-information.service';
import { getValidationMessage } from '../../../../services/validation/common-validators';

@Component({
  selector: 'app-labour-information',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    FormInputComponent,
    SmartContainerComponent,
    ClearConfirmModalComponent,
    AlertModalComponent,
  ],
  templateUrl: './labour-information.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LabourInformation implements OnInit {
  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters',
    breadcrumbSuffix: 'Labour Information',
    redirectURL: '/labour-information-list',
    listRoute: '/labour-information-list',
    rightButtonText: 'List',
    skipValidation: true,
  };

  labourForm!: FormGroup;

  subContractorOptions: SelectOption[] = [];
  labourCategoryOptions: SelectOption[] = [];
  cityOptions: SelectOption[] = [];

  genderOptions: SelectOption[] = [
    { value: 'M', label: 'Male' },
    { value: 'F', label: 'Female' },
  ];
  maritalStatusOptions: SelectOption[] = [
    { value: 'M', label: 'Married' },
    { value: 'U', label: 'Unmarried' },
  ];
  statusOptions: SelectOption[] = [
    { value: 'W', label: 'Working' },
    { value: 'N', label: 'Not Working' },
  ];
  balanceTypeOptions: SelectOption[] = [
    { value: 'C', label: 'CREDIT' },
    { value: 'D', label: 'DEBIT' },
  ];

  isEditMode = false;
  updateId: number | null = null;
  detailRowId = 0;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  showAlertModal = false;
  alertModalMessage = '';
  showClearConfirm = false;

  constructor(
    private fb: FormBuilder,
    private service: LabourInformationService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private successModalService: SuccessModalService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdowns();

    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      this.isEditMode = !!id;
      if (this.isEditMode && id) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.fetchLabourById(Number(id));
      } else {
        this.fetchAutoNo();
      }
    });
  }

  initializeForm(): void {
    this.labourForm = this.fb.group({
      labourNo: [{ value: '', disabled: true }],
      labourName: ['', Validators.required],
      subContractorId: [null, Validators.required],
      fatherName: ['', Validators.required],
      age: [0, Validators.required],
      labourDate: [this.getCurrentDate(), Validators.required],
      categoryId: [null, Validators.required],
      wages: [0, Validators.required],
      gender: ['M', Validators.required],
      maritalStatus: ['M', Validators.required],
      labourStatus: ['W', Validators.required],
      communicationAddress: ['', Validators.required],
      permanentAddress: ['', Validators.required],
      cityId: [null, Validators.required],
      openingBalance: [0, Validators.required],
      balanceType: ['C', Validators.required],
      contactNo: ['', Validators.required],
      aadharNo: ['', Validators.required],
      uanNo: ['', Validators.required],
      bloodGroup: ['', Validators.required],
      medicalHistory: ['', Validators.required],
      remarks: ['', Validators.required],
    });
  }

  loadDropdowns(): void {
    this.service.getSubContractors().subscribe({
      next: (res: any) => {
        const list = res?.result || [];
        this.subContractorOptions = list.map((s: any) => ({
          value: s.id,
          label: s.subContractorName,
        }));
      },
      error: () => {},
    });

    this.service.getLabourCategories().subscribe({
      next: (res: any) => {
        const list = res?.result || [];
        this.labourCategoryOptions = list.map((c: any) => ({
          value: c.id,
          label: c.labourCategoryName,
        }));
      },
      error: () => {},
    });

    this.service.getCities().subscribe({
      next: (res: any) => {
        const list = res?.result || [];
        this.cityOptions = list.map((c: any) => ({
          value: c.id,
          label: c.cityName,
        }));
      },
      error: () => {},
    });
  }

  fetchAutoNo(): void {
    this.service.getAutoNo().subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.labourForm.patchValue({ labourNo: res.entryAutoNo });
          this.cdr.detectChanges();
        }
      },
      error: () => {},
    });
  }

  fetchLabourById(id: number): void {
    this.service.getLabourById(id).subscribe({
      next: (response: any) => {
        const item = response?.result || response;
        if (!item) return;

        this.ngZone.run(() => {
          this.updateId = item.id;

          const det = item.labourNMRInfoDetS?.[0];
          this.detailRowId = det?.id || 0;

          this.labourForm.patchValue({
            labourNo: item.labourNo || '',
            labourName: (item.labourName || '').trim(),
            subContractorId: item.subContractorId || null,
            fatherName: (item.fatherName || '').trim(),
            age: item.age || 0,
            labourDate: item.labourDate
              ? item.labourDate.split('T')[0]
              : this.getCurrentDate(),
            categoryId: det?.categoryId || null,
            wages: Number(det?.wages) || 0,
            gender: item.gender || 'M',
            maritalStatus: item.maritalStatus || 'M',
            labourStatus: item.labourStatus || 'W',
            communicationAddress: (item.communicationAddress || '').trim(),
            permanentAddress: (item.permanentAddress || '').trim(),
            cityId: item.cityId || null,
            openingBalance: item.openingBalance || 0,
            balanceType: item.balanceType || 'C',
            contactNo: (item.contactNo || '').trim(),
            aadharNo: this.formatAadhaarDisplay(item.aadharNo || ''),
            uanNo: (item.uanNo || '').trim(),
            bloodGroup: (item.bloodGroup || '').trim(),
            medicalHistory: (item.medicalHistory || '').trim(),
            remarks: (item.remarks || '').trim(),
          });

          this.cdr.detectChanges();
        });
      },
      error: () => {},
    });
  }

  onSave(): void {
    if (this.labourForm.invalid) {
      this.labourForm.markAllAsTouched();
      this.showFieldValidationErrors();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const raw = this.labourForm.getRawValue();
    const payload: any = {
      id: this.isEditMode && this.updateId ? this.updateId : 0,
      labourNo: raw.labourNo,
      labourName: (raw.labourName || '').trim(),
      labourDate: raw.labourDate,
      gender: raw.gender,
      subCategoryId: raw.categoryId || 0,
      companyId: 0,
      projectId: 0,
      cityId: raw.cityId || 0,
      permanentAddress: (raw.permanentAddress || '').trim() || '-',
      communicationAddress: (raw.communicationAddress || '').trim() || '-',
      openingBalance: Number(raw.openingBalance) || 0,
      balanceType: raw.balanceType || 'C',
      contactNo: (raw.contactNo || '').trim() || '-',
      labourStatus: raw.labourStatus,
      labourType: 'NMR',
      payStatus: '-',
      uanNo: (raw.uanNo || '').trim() || '-',
      bloodGroup: (raw.bloodGroup || '').trim() || '-',
      medicalHistory: (raw.medicalHistory || '').trim() || '-',
      fatherName: (raw.fatherName || '').trim() || '-',
      age: Number(raw.age) || 0,
      subContractorId: raw.subContractorId || 0,
      maritalStatus: raw.maritalStatus,
      aadharNo: (raw.aadharNo || '-').replace(/\s/g, '') || '-',
      remarks: (raw.remarks || '').trim() || '-',
      imagePath: '-',
      createdBy: 1,
      createdDt: new Date().toISOString(),
      labourNMRInfoDetS: [
        {
          id: this.detailRowId,
          labourNMRInfoMasId:
            this.isEditMode && this.updateId ? this.updateId : 0,
          categoryId: raw.categoryId || 0,
          wages: Number(raw.wages) || 0,
          categoryName: '',
        },
      ],
    };

    this.service.saveLabour(payload).subscribe({
      next: (response: any) => {
        if (response?.success === false) {
          const message =
            response?.message || 'An error occurred. Please try again.';
          this.ngZone.run(() => {
            this.alertModalMessage = message;
            this.showAlertModal = true;
            this.cdr.detectChanges();
          });
          return;
        }

        const apiMessage =
          response?.message ||
          (this.isEditMode
            ? 'Labour Information Updated Successfully!'
            : 'Labour Information Saved Successfully!');

        this.ngZone.run(() => {
          this.successModalService.show({
            title: apiMessage,
            message: apiMessage,
            ctaText: 'Go to Labour List',
            onCTA: () => this.router.navigate(['/labour-information-list']),
            autoHideDuration: 2000,
            autoRedirectUrl: '/labour-information-list',
          });
          if (!this.isEditMode) this.clearForm();
        });
      },
      error: (err: any) => {
        const message =
          err?.error?.message ||
          err?.message ||
          'An error occurred. Please try again.';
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

  onCancel(): void {
    this.router.navigate(['/labour-information-list']);
  }

  onClearClick(): void {
    if (this.isEditMode) {
      this.router.navigate(['/labour-information-list']);
      return;
    }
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
    this.labourForm.reset({
      labourNo: '',
      labourName: '',
      subContractorId: null,
      fatherName: '',
      age: 0,
      labourDate: this.getCurrentDate(),
      categoryId: null,
      wages: 0,
      gender: 'M',
      maritalStatus: 'M',
      labourStatus: 'W',
      communicationAddress: '',
      permanentAddress: '',
      cityId: null,
      openingBalance: 0,
      balanceType: 'C',
      contactNo: '',
      aadharNo: '',
      uanNo: '',
      bloodGroup: '',
      medicalHistory: '',
      remarks: '',
    });

    this.detailRowId = 0;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.fetchAutoNo();
    this.cdr.detectChanges();
  }

  showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(this.labourForm.controls).forEach((key) => {
      const control = this.labourForm.get(key);
      if (control?.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });

    this.cdr.detectChanges();
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.labourForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';
    return getValidationMessage(fieldName, control.errors);
  }

  clearFieldError(fieldName: string): void {
    const control = this.labourForm.get(fieldName);
    if (control && control.valid) {
      this.fieldValidationErrors[fieldName] = false;
      delete this.validationErrors[fieldName];
    }
  }

  hideAlert(): void {
    this.showAlertModal = false;
    this.alertModalMessage = '';
    this.cdr.detectChanges();
  }

  onAgeFocus(): void {
    const val = this.labourForm.get('age')?.value;
    if (val === 0 || val === '0') {
      this.labourForm.get('age')?.setValue('', { emitEvent: false });
    }
  }

  onAgeBlur(): void {
    const val = this.labourForm.get('age')?.value;
    if (val === '' || val === null || val === undefined) {
      this.labourForm.get('age')?.setValue(0, { emitEvent: false });
    }
  }

  // Aadhaar — mirrors subcontractor-creation onAadhaarChange
  onAadhaarChange(value: string): void {
    let cleaned = (value || '').replace(/[^\d\s-]/g, '');

    const firstHyphen = cleaned.indexOf('-');
    if (firstHyphen !== -1) {
      cleaned = cleaned.substring(0, firstHyphen + 1) +
                cleaned.substring(firstHyphen + 1).replace(/-/g, '');
    }

    const digits = cleaned.replace(/\D/g, '').substring(0, 12);

    if (digits.length === 0) {
      const current = this.labourForm.get('aadharNo')?.value;
      if (cleaned !== current) {
        this.labourForm.get('aadharNo')?.setValue(cleaned, { emitEvent: false });
      }
      this.clearFieldError('aadharNo');
      return;
    }

    let formatted = '';
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += ' ';
      formatted += digits[i];
    }

    const current = this.labourForm.get('aadharNo')?.value;
    if (formatted !== current) {
      this.labourForm.get('aadharNo')?.setValue(formatted, { emitEvent: false });
    }

    this.clearFieldError('aadharNo');
  }

  private formatAadhaarDisplay(value: string): string {
    const trimmed = (value || '').trim();
    const digits = trimmed.replace(/\D/g, '').substring(0, 12);
    if (digits.length === 0) return trimmed;
    let formatted = '';
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += ' ';
      formatted += digits[i];
    }
    return formatted;
  }

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
