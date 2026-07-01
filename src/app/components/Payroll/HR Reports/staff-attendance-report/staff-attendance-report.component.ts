import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { Subject, take, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { StaffAttendanceReportService } from './staff-attendance-report.service';
import { generateStaffAttendancePDF, generateStaffAttendanceInOutPDF } from './staff-attendance-report-pdf.service';
import { generateStaffAttendanceExcel } from './staff-attendance-report-excel.service';
import { AppConfigService } from '../../../../app-config.service';

@Component({
  selector: 'app-staff-attendance-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './staff-attendance-report.component.html',
})

export class StaffAttendanceReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal = false;
  alertModalMessage = '';

  companiesLoading = false;
  isGenerating = false;

  originalCompanies: any[] = [];
  companyOptions: any[] = [];

  private destroy$ = new Subject<void>();

  typeOptions = [
    { value: 'A', label: 'Attendance Report' },
    // { value: 'I', label: 'In & Out Report' },
  ];

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Payroll',
    breadcrumbSuffix: 'Staff Attendance Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: StaffAttendanceReportService,
    private appConfig: AppConfigService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchCompanies();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      CompanyId: [null],
      FromDate: [firstOfMonth, Validators.required],
      ToDate: [today, Validators.required],
      Type: ['A', Validators.required],
      ExportType: ['P', Validators.required],
    });

    ['CompanyId', 'FromDate', 'ToDate', 'Type', 'ExportType'].forEach((f) => {
      this.reportForm
        .get(f)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(f));
    });
  }

  fetchCompanies(): void {
    this.companiesLoading = true;
    this.reportService
      .getCompanies()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalCompanies = res?.result ?? [];
          this.companyOptions = this.originalCompanies.map((c: any) => ({
            value: c.id,
            label: (c.companyName || '').trim(),
          }));
        },
        error: (err) => console.error('Error fetching companies:', err),
        complete: () => {
          this.companiesLoading = false;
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
    if (!control?.errors || !control.touched) return '';
    return control.errors['required'] ? 'Required' : '';
  }

  async onGenerateReport(): Promise<void> {
    if (this.isGenerating) return;
    this.reportForm.markAllAsTouched();
    
    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const v = this.reportForm.getRawValue();

    if (v.FromDate && v.ToDate && new Date(v.FromDate) > new Date(v.ToDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;
    const clientType = this.appConfig.clientType;

    this.reportService
      .getReport(v.CompanyId, v.FromDate, v.ToDate, v.Type, clientType)
      .pipe(take(1), takeUntil(this.destroy$))
      .subscribe({
        next: async (res: any) => {
          this.isGenerating = false;

          if (!res?.success || !res?.result || res.result.length === 0) {
            this.showAlert(
              typeof res?.result === 'string' ? res.result : 'No data found for the selected filters',
            );
            return;
          }

          const companyLabel =
            this.originalCompanies.find((c) => c.id === v.CompanyId)?.companyName?.trim() || '';

          const filters = {
            fromDate: v.FromDate,
            toDate: v.ToDate,
            companyName: companyLabel,
            type: v.Type as 'A' | 'I',
            clientType,
          };

          try {
            if (v.ExportType === 'P') {
              if (v.Type === 'I') {
                await generateStaffAttendanceInOutPDF(res.result, filters);
              } else {
                await generateStaffAttendancePDF(res.result, filters);
              }
            } else {
              await generateStaffAttendanceExcel(res.result, filters);
            }
          } catch (err) {
            this.showAlert('Error generating report. Please try again.');
          } finally {
            this.isGenerating = false;
            this.cdr.detectChanges();
          }
        },
        error: () => {
          this.isGenerating = false;
          this.showAlert('Failed to generate report. Please try again.');
        },
      });
  }

  onClear(): void {
    const today = this.getCurrentDate();
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.reset({
      CompanyId: null,
      FromDate: firstOfMonth,
      ToDate: today,
      Type: 'A',
      ExportType: 'P',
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
      setTimeout(() => this.cdr.detectChanges(), 0);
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
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};
    Object.keys(controls).forEach((key) => {
      const c = controls[key];
      if (c.invalid && c.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key] = this.getValidationErrorMessage(key);
      }
    });
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
