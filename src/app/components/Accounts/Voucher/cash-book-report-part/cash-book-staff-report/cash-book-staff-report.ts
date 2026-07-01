// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-staff-report.component.ts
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
} from '../../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../../shared/form/form-input/form-input';
import { CashBookStaffReportService } from './cash-book-staff-report.service';
import { generateCashBookStaffPDF } from './cash-book-staff-report-pdf.service';
import { generateCashBookStaffExcel } from './cash-book-staff-report-excel.service';

@Component({
  selector: 'app-cash-book-staff-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './cash-book-staff-report.html',
})
export class CashBookStaffReportComponent implements OnInit, OnDestroy {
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

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Cash Book Staff Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: CashBookStaffReportService,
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
    const d = new Date();
    const firstDayOfMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

    this.reportForm = this.fb.group({
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      StaffId: [null, Validators.required],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm.get('StaffId')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('StaffId'));

    this.reportForm.get('FromDate')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('FromDate'));

    this.reportForm.get('ToDate')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToDate'));

    this.reportForm.get('ReportType')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
  }

  fetchStaff(): void {
    this.staffLoading = true;
    this.reportService.getStaffList()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const raw = res?.result;
          this.originalStaff = Array.isArray(raw) ? raw : (raw ? [raw] : []);
          this.staffOptions = this.originalStaff.map((s: any) => ({
            value: s.id,
            label: s.staffName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching staff:', err),
        complete: () => {
          this.staffLoading = false;
          this.cdr.detectChanges();
        },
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

  if (formValue.FromDate && formValue.ToDate &&
      new Date(formValue.FromDate) > new Date(formValue.ToDate)) {
    this.showAlert('From Date cannot be greater than To Date');
    return;
  }

  this.isGenerating = true;

  this.reportService.getCashBookStaffReport(
    formValue.StaffId,
    formValue.FromDate,
    formValue.ToDate
  ).pipe(takeUntil(this.destroy$)).subscribe({
    next: async (reportData: any) => {
      this.isGenerating = false;

      if (!reportData?.success || !reportData?.result?.length) {
        this.showAlert(reportData?.message || 'No Records Found');
        return;
      }

      const staffLabel = this.originalStaff.find(s => s.id === formValue.StaffId)?.staffName?.trim() || 'All';

      const filters = {
        fromDate: formValue.FromDate,
        toDate: formValue.ToDate,
        staffName: staffLabel,
      };

      const totals = {
        totalDebit: reportData.totalDebit || 0,
        totalCredit: reportData.totalCredit || 0,
        closingBalance: reportData.closingBalance || 0,
      };

      if (formValue.ReportType === 'P') {
        try {
          await generateCashBookStaffPDF(reportData.result, filters, totals, {
            orientation: formValue.pdfOrientation || 'landscape',
            pageSize: formValue.pdfPageSize || 'a4',
            fontSize: 10,           // ← Fixed
          });
        } catch (error) {
          console.error('Error generating PDF:', error);
          this.showAlert('Error generating PDF. Please try again.');
        } finally {
          this.isGenerating = false;
          this.cdr.detectChanges();
        }
      } else {
        try {
          await generateCashBookStaffExcel(reportData.result, filters, totals);
        } catch (error) {
          console.error('Error generating Excel:', error);
          this.showAlert('Error generating Excel. Please try again.');
        } finally {
          this.isGenerating = false;
          this.cdr.detectChanges();
        }
      }
    },
    error: (error) => {
      console.error('Error fetching report:', error);
      this.isGenerating = false;
      this.showAlert('Failed to generate report. Please try again.');
    },
  });
}

  onClear(): void {
    const today = this.getCurrentDate();
    const d2 = new Date();
    const firstDayOfMonth = `${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, '0')}-01`;

    this.reportForm.reset({
      FromDate: firstDayOfMonth,
      ToDate: today,
      StaffId: null,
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
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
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
