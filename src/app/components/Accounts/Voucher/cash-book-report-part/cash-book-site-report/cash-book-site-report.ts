// src/app/components/Accounts/Voucher/cash-book-reports/cash-book-site-report.component.ts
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
import { CashBookSiteReportService } from './cash-book-site-report.service';
import { generateCashBookSitePDF } from './cash-book-site-report-pdf.service';
import { generateCashBookSiteExcel } from './cash-book-site-report-excel.service';

@Component({
  selector: 'app-cash-book-site-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './cash-book-site-report.html',
})
export class CashBookSiteReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  projectsLoading: boolean = false;

  originalProjects: any[] = [];
  projectOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  paidFromOptions = [
    { value: 1, label: 'Petty Cash' },
    { value: 2, label: 'Prepaid Card' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Cash Book Site Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: CashBookSiteReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const d = new Date();
    const firstDayOfMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

    this.reportForm = this.fb.group({
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ProjectId: [null,Validators.required],
      PaidFrom: [2, Validators.required],   // Default to Petty Cash
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    // Clear errors on change
    Object.keys(this.reportForm.controls).forEach(key => {
      this.reportForm.get(key)?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(key));
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService.getProjectsBasedOnUserAllocation()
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
        complete: () => { this.projectsLoading = false; this.cdr.detectChanges(); },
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

    this.reportService.getCashBookSiteReport(
      formValue.ProjectId || undefined,
      formValue.PaidFrom,
      formValue.FromDate || undefined,
      formValue.ToDate || undefined
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (reportData: any) => {
        this.isGenerating = false;

        if (!reportData?.success || !reportData?.result?.length) {
          this.showAlert(reportData?.message || 'No Records Found');
          return;
        }

        const projectLabel = this.originalProjects.find(p => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';

        const filters = {
          fromDate: formValue.FromDate,
          toDate: formValue.ToDate,
          projectName: projectLabel,
          paidFrom: formValue.PaidFrom === 2 ? 'Petty Cash' : 'Prepaid Card'
        };

        const totals = {
          totalDebit: reportData.totalDebit || 0,
          totalCredit: reportData.totalCredit || 0,
          closingBalance: reportData.closingBalance || 0,
        };

        if (formValue.ReportType === 'P') {
          await generateCashBookSitePDF(reportData.result, filters, totals, {
            orientation: formValue.pdfOrientation || 'landscape',
            pageSize: formValue.pdfPageSize || 'a4',
            fontSize: 10,
          }).catch(() => this.showAlert('Error generating PDF'));
        } else {
          await generateCashBookSiteExcel(reportData.result, filters, totals)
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
    const d2 = new Date();
    const firstDayOfMonth = `${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, '0')}-01`;

    this.reportForm.reset({
      FromDate: firstDayOfMonth,
      ToDate: today,
      ProjectId: null,
      PaidFrom: 2,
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

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
