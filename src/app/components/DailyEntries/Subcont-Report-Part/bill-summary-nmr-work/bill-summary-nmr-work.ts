import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SmartContainerConfig, SmartContainerComponent } from '../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { BillSummaryNmrWorkService } from './bill-summary-nmr-work.service';
import { generateNMRBillSummaryWorkPDF } from './bill-summary-nmr-work-pdf.service';

@Component({
  selector: 'app-bill-summary-nmr-work',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './bill-summary-nmr-work.html',
})
export class BillSummaryNmrWorkComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors:      { [key: string]: string }  = {};

  showAlertModal:    boolean = false;
  alertModalMessage: string  = '';

  projectsLoading:      boolean = false;
  subcontractorsLoading: boolean = false;

  originalProjects:      any[] = [];
  projectOptions:        any[] = [];

  originalSubcontractors: any[] = [];
  subcontractorOptions:   any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'Project Wise' },
    { value: 'S', label: 'Subcontractor Wise' },
  ];

  reportOptionOptions = [
    { value: 0, label: 'All' },
    { value: 1, label: 'Only Adv Balance' },
  ];

  exportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'NMR Bill Summary (Work)',
    redirectURL:      '',
    rightButtonText:  '',
    isListScreen:     false,
    hideCTA:          true,
  };

  constructor(
    private fb:            FormBuilder,
    private reportService: BillSummaryNmrWorkService,
    private cdr:           ChangeDetectorRef,
    private ngZone:        NgZone,
    private router:        Router,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchSubcontractors();
  }

  initializeForm(): void {
    this.reportForm = this.fb.group({
      ProjectId:       [null],
      SubContractorId: [null],
      ReportType:      ['P', Validators.required],
      ReportOption:    [0],
      ExportType:      ['P', Validators.required],
      pdfOrientation:  ['landscape'],
      pdfPageSize:     ['a3'],
    });

    ['ProjectId', 'SubContractorId', 'ReportType', 'ReportOption', 'ExportType'].forEach(field => {
      this.reportForm.get(field)?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService.getProjectsBasedOnUserAllocation()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions   = this.originalProjects.map((p: any) => ({
            value: p.id,
            label: p.projectName?.trim() || '',
          }));
        },
        error: err => console.error('Error fetching projects:', err),
        complete: () => { this.projectsLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchSubcontractors(): void {
    this.subcontractorsLoading = true;
    this.reportService.getSubcontractors()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const raw = res?.result ?? res?.response ?? [];
          this.originalSubcontractors = Array.isArray(raw) ? raw : [];
          this.subcontractorOptions   = this.originalSubcontractors.map((s: any) => ({
            value: s.id,
            label: s.subContractorName?.trim() || s.subcontractName?.trim() || s.name?.trim() || '',
          }));
        },
        error: err => console.error('Error fetching subcontractors:', err),
        complete: () => { this.subcontractorsLoading = false; this.cdr.detectChanges(); },
      });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) this.fieldValidationErrors[fieldName] = false;
    if (this.validationErrors[fieldName])      delete this.validationErrors[fieldName];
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

    const fv = this.reportForm.getRawValue();
    this.isGenerating = true;

    this.reportService.getNMRBillSummaryWork(
      fv.ProjectId       ?? 0,
      fv.SubContractorId ?? 0,
      fv.ReportOption    ?? 0,
      fv.ReportType,
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (reportData: any) => {
        this.isGenerating = false;

        if (!reportData?.success || !reportData?.result?.length) {
          this.showAlert(reportData?.message || 'No Records Found');
          return;
        }

        const projectLabel = this.originalProjects.find(p => p.id === fv.ProjectId)
          ?.projectName?.trim() || 'All';
        const subContLabel = this.originalSubcontractors.find(s => s.id === fv.SubContractorId)
          ?.subContractorName?.trim() || 'All';

        const filters = {
          projectName:       projectLabel,
          subContractorName: subContLabel,
          reportType:        fv.ReportType,
          reportOption:      String(fv.ReportOption ?? 0),
        };

        try {
          if (fv.ExportType === 'P') {
            await generateNMRBillSummaryWorkPDF(reportData.result, filters, {
              orientation: fv.pdfOrientation || 'landscape',
              pageSize:    fv.pdfPageSize    || 'a3',
              fontSize:    9,
            });
          } else {
            this.showAlert('Excel export coming soon.');
          }
        } catch (error) {
          console.error('Error generating report:', error);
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
    this.reportForm.reset({
      ProjectId:       null,
      SubContractorId: null,
      ReportType:      'P',
      ReportOption:    0,
      ExportType:      'P',
      pdfOrientation:  'landscape',
      pdfPageSize:     'a3',
    });
    this.fieldValidationErrors = {};
    this.validationErrors      = {};
    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal    = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal    = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  private showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors      = {};
    Object.keys(this.reportForm.controls).forEach(key => {
      const ctrl = this.reportForm.get(key);
      if (ctrl?.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key]      = this.getValidationErrorMessage(key);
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
