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
} from '../../../../../app/wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../../app/shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../../app/shared/form/form-input/form-input';
import { SupplierPaymentOutstandingReportService } from './subcontractor-payment-outstanding-report.service';
import { generateSubContractorConsolidatedPDF } from './subcontractor-payment-outstanding-report-pdf.service';
import { generateSubContractorConsolidatedExcel } from './subcontractor-payment-outstanding-report-excel.service';

@Component({
  selector: 'app-subcontractor-payment-outstanding',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-payment-outstanding.html',
})
export class SubcontractorPaymentOutstanding implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ── Loaders ──────────────────────────────────────────────────────────────
  companiesLoading: boolean = false;
  projectsLoading: boolean = false;
  sitesLoading: boolean = false;

  // ── Raw data ─────────────────────────────────────────────────────────────
  originalCompanies: any[] = [];
  originalProjects: any[] = [];
  originalSites: any[] = [];

  // ── Dropdown options ─────────────────────────────────────────────────────
  companyOptions: any[] = [];
  projectOptions: any[] = [];
  siteOptions: any[] = [];

  isGenerating: boolean = false;

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];
  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Supplier Payment Outstanding Details',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SupplierPaymentOutstandingReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchCompanies();

    this.reportForm.get('CompanyId')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((companyId: any) => {
        this.reportForm.patchValue({ ProjectId: null }, { emitEvent: false });
        this.projectOptions = [];
        this.originalProjects = [];
        if (companyId) this.fetchProjectsByCompany(companyId);
      });

  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const d = new Date();
    const firstDayOfMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

// initializeForm — add ExportType
this.reportForm = this.fb.group({
  CompanyId: [null, Validators.required],
  ProjectId: [null],
  FromDate: [firstDayOfMonth],
  ToDate: [today],
  ExportType: ['P', Validators.required],
  pdfOrientation: ['landscape'],
  pdfPageSize: ['a4'],
});

    Object.keys(this.reportForm.controls).forEach((key) => {
      this.reportForm
        .get(key)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(key));
    });
  }

  // ── Data loaders ──────────────────────────────────────────────────────────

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
        error: (err) => {
          console.error('Error fetching companies:', err);
          this.companiesLoading = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.companiesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchProjectsByCompany(companyId: number): void {
    this.projectsLoading = true;
    this.originalProjects = [];
    this.projectOptions = [];

    this.reportService
      .getProjectsByCompany(companyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions = this.originalProjects.map((p: any) => ({
            value: p.id,
            label: (p.projectName || '').trim(),
          }));
        },
        error: (err) => {
          console.error('Error fetching projects:', err);
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }



  // ── Form helpers ──────────────────────────────────────────────────────────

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

  // ── Generate ──────────────────────────────────────────────────────────────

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

    this.isGenerating = true;

    this.reportService
      .getSubContractorConsolidatedReport(
        formValue.CompanyId || 0,
        formValue.ProjectId || 0,
        formValue.FromDate || undefined,
        formValue.ToDate || undefined,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            this.isGenerating = false;
            this.showAlert('No data found for the selected filters.');
            return;
          }

          const companyLabel =
            this.originalCompanies.find((c) => c.id === formValue.CompanyId)?.companyName?.trim() || 'All';
          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            companyName: companyLabel,
            projectName: projectLabel,
          };

          // onGenerateReport — replace try block
try {
  if (formValue.ExportType === 'E') {
    await generateSubContractorConsolidatedExcel(
      reportData.result,
      reportData.grandTotal,
      filters,
    );
  } else {
    await generateSubContractorConsolidatedPDF(reportData.result, reportData.grandTotal, filters, {
      orientation: formValue.pdfOrientation || 'landscape',
      pageSize: formValue.pdfPageSize || 'a4',
      fontSize: 10,
    });
  }
} catch (error) {
  this.showAlert(`Error generating ${formValue.ExportType === 'E' ? 'Excel' : 'PDF'}. Please try again.`);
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
    const d = new Date();
    const firstDayOfMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

// onClear — add ExportType
this.reportForm.reset({
  CompanyId: null,
  ProjectId: null,
  FromDate: firstDayOfMonth,
  ToDate: today,
  ExportType: 'P',
  pdfOrientation: 'landscape',
  pdfPageSize: 'a4',
});

    this.projectOptions = [];
    this.originalProjects = [];

    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.scrollToTop();
  }

  // ── Alert ─────────────────────────────────────────────────────────────────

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

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}