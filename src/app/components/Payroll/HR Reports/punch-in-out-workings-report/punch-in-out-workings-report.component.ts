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
import { PunchInOutWorkingsReportService } from './punch-in-out-workings-report.service';
import { generatePunchInOutWorkingsPDF } from './punch-in-out-workings-report-pdf.service';
import { generatePunchInOutWorkingsExcel } from './punch-in-out-workings-report-excel.service';

@Component({
  selector: 'app-punch-in-out-workings-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './punch-in-out-workings-report.component.html',
})
export class PunchInOutWorkingsReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal = false;
  alertModalMessage = '';

  companiesLoading = false;
  employeesLoading = false;
  isGenerating = false;

  originalCompanies: any[] = [];
  companyOptions: any[] = [];

  originalEmployees: any[] = [];
  employeeOptions: any[] = [];

  reportTypeOptions = [
    { value: 'D', label: 'Date Wise' },
    { value: 'E', label: 'Employee Wise' },
  ];

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Payroll',
    breadcrumbSuffix: 'Punch In Out Workings Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: PunchInOutWorkingsReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchCompanies();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      CompanyId: [null, Validators.required],
      EmployeeId: [null],
      ReportType: ['D', Validators.required],
      FromDate: [firstDayOfMonth, Validators.required],
      ToDate: [today, Validators.required],
      ExportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm
      .get('CompanyId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((companyId) => {
        this.clearFieldError('CompanyId');
        this.onCompanyChange(companyId);
      });

    ['EmployeeId', 'ReportType', 'FromDate', 'ToDate', 'ExportType'].forEach((field) => {
      this.reportForm
        .get(field)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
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

  onCompanyChange(companyId: number): void {
    this.reportForm.patchValue({ EmployeeId: null }, { emitEvent: false });
    this.employeeOptions = [];
    this.originalEmployees = [];

    if (!companyId) return;

    this.employeesLoading = true;
    this.reportService
      .getEmployeesByCompany(companyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalEmployees = res?.result ?? [];
          this.employeeOptions = this.originalEmployees.map((e: any) => ({
            value: e.id,
            label: (e.employeeName || '').trim(),
          }));
        },
        error: (err) => console.error('Error fetching employees:', err),
        complete: () => {
          this.employeesLoading = false;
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
    if (this.isGenerating) return;
    this.reportForm.markAllAsTouched();

    if (this.reportForm.invalid) {
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.reportForm.getRawValue();

    if (
      formValue.FromDate &&
      formValue.ToDate &&
      new Date(formValue.FromDate) > new Date(formValue.ToDate)
    ) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService
      .getReport(
        formValue.CompanyId,
        formValue.EmployeeId || null,
        formValue.FromDate,
        formValue.ToDate,
        formValue.ReportType,
      )
      .pipe(take(1), takeUntil(this.destroy$))
      .subscribe({
        next: async (res: any) => {
          this.isGenerating = false;
          
          if (!res?.success || !res?.result || typeof res.result === 'string' || res.result.length === 0) {
            this.showAlert(
              typeof res?.result === 'string' ? res.result : 'No data found for the selected filters',
            );
            return;
          }

          const companyLabel =
            this.originalCompanies.find((c) => c.id === formValue.CompanyId)?.companyName?.trim() || 'All';
          const employeeLabel =
            this.originalEmployees.find((e) => e.id === formValue.EmployeeId)?.employeeName?.trim() || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            companyName: companyLabel,
            employeeName: employeeLabel,
            reportType: formValue.ReportType,
          };

          if (formValue.ExportType === 'P') {
            try {
              await generatePunchInOutWorkingsPDF(res.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: 9,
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
              await generatePunchInOutWorkingsExcel(res.result, filters);
            } catch (error) {
              console.error('Error generating Excel:', error);
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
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
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.reset({
      CompanyId: null,
      EmployeeId: null,
      ReportType: 'D',
      FromDate: firstDayOfMonth,
      ToDate: today,
      ExportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.employeeOptions = [];
    this.originalEmployees = [];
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
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];
      if (control.invalid && control.touched) {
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
