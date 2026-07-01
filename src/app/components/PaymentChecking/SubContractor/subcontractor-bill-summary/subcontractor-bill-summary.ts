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
import { SupplierBillSummaryReportService } from './subcontractor-bill-summary-report.service';
import { generateSubContractorBillSummaryPDF } from './subcontractor-bill-summary-report-pdf.service';
import { generateSubContractorBillSummaryExcel } from './subcontractor-bill-summary-report-excel.service';

@Component({
  selector: 'app-subcontractor-bill-summary',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-bill-summary.html',
})
export class SubcontractorBillSummary implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ── Loaders ──────────────────────────────────────────────────────────────
  projectsLoading: boolean = false;

  // ── Raw data ─────────────────────────────────────────────────────────────
  originalProjects: any[] = [];
  originalSuppliers: any[] = [];

  // ── Dropdown options ─────────────────────────────────────────────────────
  projectOptions: any[] = [];
  originalSubContractors: any[] = [];
  subContractorOptions: any[] = [];
  subContractorsLoading: boolean = false;

  groupByOptions = [
    { value: 'P', label: 'Project Wise' },
    { value: 'S', label: 'SubContractor Wise' },
    { value: 'B', label: 'Bill Wise' },
  ];

  reportTypeOptions = [
    { value: 1, label: 'All Details' },
    { value: 2, label: 'Only Adv Balance' },
  ];

  isGenerating: boolean = false;

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'SubContractor Bill Summary',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SupplierBillSummaryReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchSubContractors();

    Object.keys(this.reportForm.controls).forEach((key) => {
      this.reportForm
        .get(key)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(key));
    });
  }

  initializeForm(): void {
    this.reportForm = this.fb.group({
      ProjectId: [null],
      SubContractorId: [null],
      ReportType: [1, Validators.required],
      GroupBy: ['P', Validators.required],
      ExportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a3'],  
    });
  }

  // ── Data loaders ──────────────────────────────────────────────────────────

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService
      .getProjects()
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

  // replace fetchSuppliers()
  fetchSubContractors(): void {
    this.subContractorsLoading = true;
    this.reportService
      .getSubContractors()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSubContractors = res?.result ?? [];
          this.subContractorOptions = this.originalSubContractors.map((s: any) => ({
            value: s.id,
            label: (s.subContractorName || '').trim(),
          }));
        },
        error: (err) => {
          console.error('Error fetching subcontractors:', err);
          this.subContractorsLoading = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.subContractorsLoading = false;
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

    this.isGenerating = true;

    // onGenerateReport — service call change
    this.reportService
      .getSubContractorBillSummaryReport(
        formValue.ProjectId || 0,
        formValue.SubContractorId || 0,
        formValue.ReportType,
        formValue.GroupBy,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            this.isGenerating = false;
            this.showAlert('No data found for the selected filters.');
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';
          const subContractorLabel =
            this.originalSubContractors.find((s) => s.id === formValue.SubContractorId)?.subContractorName?.trim() || 'All';
          const groupByLabel =
            this.groupByOptions.find((g) => g.value === formValue.GroupBy)?.label || 'Project Wise';
          const reportTypeLabel =
            this.reportTypeOptions.find((r) => r.value === formValue.ReportType)?.label || 'All Details';

          const filters = {
            projectName: projectLabel,
            subContractorName: subContractorLabel,
            groupByName: groupByLabel,
            reportTypeName: reportTypeLabel,
          };

          try {
            if (formValue.ExportType === 'E') {
              await generateSubContractorBillSummaryExcel(
                reportData.result,
                filters,
                formValue.GroupBy,
                reportData.grandTotal,
              );
            } else {
              await generateSubContractorBillSummaryPDF(
                reportData.result,
                filters,
                formValue.ReportType,
                formValue.GroupBy,
                {
                  orientation: formValue.pdfOrientation || 'landscape',
                  pageSize: formValue.pdfPageSize || 'a3',
                  fontSize: 10,
                },
                reportData.grandTotal,
              );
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
    this.reportForm.reset({
      ProjectId: null,
      SubContractorId: null,
      ReportType: 1,
      GroupBy: 'P',
      ExportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a3',
    });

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

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
