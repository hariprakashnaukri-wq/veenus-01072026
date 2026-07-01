// src/app/components/Accounts/Voucher/staff-requisition-report/staff-requisition-report.component.ts
import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { StaffRequisitionReportService } from './staff-requisition-report.service';
import { generateStaffRequisitionPDF } from './staff-requisition-report-pdf.service';
import { generateStaffRequisitionExcel } from './staff-requisition-report-excel.service';

@Component({
  selector: 'app-staff-requisition-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './staff-requisition-report.html',
})
export class StaffRequisitionReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  staffLoading: boolean = false;

  originalStaff: any[] = [];
  staffOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  requisitionTypeOptions = [
    { value: 'L', label: 'Leave' },
    { value: 'P', label: 'Permission' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Staff Requisition Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: StaffRequisitionReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchStaff();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      StaffId: [null],
      RequisitionType: ['L', Validators.required],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    Object.keys(this.reportForm.controls).forEach(key => {
      this.reportForm.get(key)?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(key));
    });
  }

  fetchStaff(): void {
    this.staffLoading = true;
    this.reportService.getStaffList()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalStaff = res?.result ?? [];
          this.staffOptions = this.originalStaff.map((s: any) => ({
            value: s.id,
            label: s.staffName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching staff:', err),
        complete: () => { this.staffLoading = false; this.cdr.detectChanges(); },
      });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) this.fieldValidationErrors[fieldName] = false;
    if (this.validationErrors[fieldName]) delete this.validationErrors[fieldName];
  }

  getValidationErrorMessage(fieldName: string): string {
    const control = this.reportForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';
    if (control.errors['required']) return 'Required';
    return '';
  }

  async onGenerateReport(): Promise<void> {
    this.reportForm.markAllAsTouched();
    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.reportForm.getRawValue();

    if (formValue.FromDate && formValue.ToDate && new Date(formValue.FromDate) > new Date(formValue.ToDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService.getStaffRequisitionReport(
      formValue.StaffId || undefined,
      formValue.RequisitionType,
      formValue.FromDate,
      formValue.ToDate
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (reportData: any) => {
        this.isGenerating = false;

        if (!reportData?.success || !Array.isArray(reportData?.result) || !reportData.result.length) {
          const msg = typeof reportData?.result === 'string' && reportData.result.trim()
            ? reportData.result.trim()
            : 'No data found for the selected filters';
          this.showAlert(msg);
          return;
        }

        const staffLabel = this.originalStaff.find(s => s.id === formValue.StaffId)?.staffName?.trim() || 'All';

        const filters = {
          fromDate: formValue.FromDate,
          toDate: formValue.ToDate,
          staffName: staffLabel,
          requisitionType: formValue.RequisitionType === 'L' ? 'Leave' : 'Permission'
        };

        if (formValue.ReportType === 'P') {
          await generateStaffRequisitionPDF(reportData.result, filters, {
            orientation: formValue.pdfOrientation || 'landscape',
            pageSize: formValue.pdfPageSize || 'a4',
            fontSize: 10,
          }).catch(() => this.showAlert('Error generating PDF'));
        } else {
          await generateStaffRequisitionExcel(reportData.result, filters)
            .catch(() => this.showAlert('Error generating Excel'));
        }
      },
      error: () => {
        this.isGenerating = false;
        this.showAlert('Failed to generate report. Please try again.');
      }
    });
  }

  onClear(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.reset({
      FromDate: firstDayOfMonth,
      ToDate: today,
      StaffId: null,
      RequisitionType: 'L',
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.fieldValidationErrors = {};
    this.validationErrors = {};
    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  private showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    Object.keys(this.reportForm.controls).forEach(key => {
      const ctrl = this.reportForm.get(key);
      if (ctrl?.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}