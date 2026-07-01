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
import { WeeklyPaymentAllReportService } from './weekly-payment-all-report.service';
import { generateWeeklyPaymentAllReportPDF } from './weekly-payment-all-report-pdf.service';
import { generateWeeklyPaymentAllReportExcel } from './weekly-payment-all-report-excel.service';

@Component({
  selector: 'app-weekly-payment-all-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './weekly-payment-all-report.component.html',
})
export class WeeklyPaymentAllReportComponent implements OnInit, OnDestroy {
  // Form
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Loading flags
  projectsLoading: boolean = false;
  subcontractorsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalSubcontractors: any[] = [];
  subcontractorOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 1, label: 'Top Sheet' },
    { value: 4, label: 'Consolidated' },
    { value: 7, label: 'Tally Format' },
    { value: 2, label: 'Project cum Contractor' },
    { value: 3, label: 'Specific Project' },
    { value: 5, label: 'Specific Contractor' },
    { value: 6, label: 'Consolidated New' },
  ];

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Weekly Payment All Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: WeeklyPaymentAllReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchSubcontractors();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      ProjectId: [null],
      SubcontractId: [null],
      ReportType: [1, Validators.required],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ExportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm.get('ProjectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ProjectId'));

    this.reportForm.get('SubcontractId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('SubcontractId'));

    this.reportForm.get('ReportType')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));

    this.reportForm.get('FromDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('FromDate'));

    this.reportForm.get('ToDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToDate'));

    this.reportForm.get('ExportType')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ExportType'));
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService
      .getProjectsBasedOnUserAllocation()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions = this.originalProjects.map((p: any) => ({
            value: p.id,
            label: p.projectName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching projects:', err),
        complete: () => {
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchSubcontractors(): void {
    this.subcontractorsLoading = true;
    this.reportService
      .getSubcontractors()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSubcontractors = res?.result ?? [];
          this.subcontractorOptions = this.originalSubcontractors.map((s: any) => ({
            value: s.id,
            label: s.subcontractName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching subcontractors:', err),
        complete: () => {
          this.subcontractorsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) {
      this.fieldValidationErrors[fieldName] = false;
    }
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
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

    if (
      formValue.FromDate &&
      formValue.ToDate &&
      new Date(formValue.FromDate) > new Date(formValue.ToDate)
    ) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    const preOpenedWin = formValue.ExportType === 'P' ? window.open('', '_blank') : null;

    this.isGenerating = true;

    this.reportService
      .getWeeklyPaymentAllReport(
        formValue.FromDate || undefined,
        formValue.ToDate || undefined,
        formValue.ProjectId || 0,
        formValue.SubcontractId || undefined,
        formValue.ReportType || undefined,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            preOpenedWin?.close();
            this.showAlert(
              typeof reportData?.result === 'string'
                ? reportData.result
                : 'No data found for the selected filters',
            );
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';
          const subcontractorLabel =
            this.originalSubcontractors.find((s) => s.id === formValue.SubcontractId)?.subcontractName?.trim() || 'All';
          const reportTypeLabel =
            this.reportTypeOptions.find((r) => r.value === formValue.ReportType)?.label || '-';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            projectName: projectLabel,
            subcontractorName: subcontractorLabel,
            reportTypeName: reportTypeLabel,
          };

          const reportType: number = Number(formValue.ReportType);
          const netTotal = reportData.netTotal;

          if (formValue.ExportType === 'P') {
            try {
              await generateWeeklyPaymentAllReportPDF(
                reportData.result,
                filters,
                reportType,
                netTotal,
                {
                  orientation: formValue.pdfOrientation || 'landscape',
                  pageSize: formValue.pdfPageSize || 'a4',
                  fontSize: 10,
                },
                preOpenedWin,
              );
            } catch (error) {
              console.error('Error generating PDF:', error);
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateWeeklyPaymentAllReportExcel(
                reportData.result,
                filters,
                reportType,
                netTotal,
              );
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
          preOpenedWin?.close();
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
      ProjectId: null,
      SubcontractId: null,
      ReportType: 1,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ExportType: 'P',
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
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
