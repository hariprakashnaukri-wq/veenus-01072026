// src/app/components/Accounts/Voucher/inward-list-report/inward-list-report.component.ts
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
import { InwardListReportService } from './inward-list-report.service';
import { generateInwardListPDF } from './inward-list-report-pdf.service';
import { generateInwardListExcel } from './inward-list-report-excel.service';

@Component({
  selector: 'app-inward-list-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './inward-list-report.html',
})
export class InwardListReportComponent implements OnInit, OnDestroy {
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

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Inward List Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: InwardListReportService,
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
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      ProjectID: [null, Validators.required],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm.get('ProjectID')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ProjectID'));

    this.reportForm.get('FromDate')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('FromDate'));

    this.reportForm.get('ToDate')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToDate'));

    this.reportForm.get('ReportType')?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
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
        complete: () => {
          this.projectsLoading = false;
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

  this.reportService.getInwardReportList(
    formValue.ProjectID || undefined,
    formValue.FromDate,
    formValue.ToDate
  ).pipe(takeUntil(this.destroy$)).subscribe({
    next: async (reportData: any) => {
      this.isGenerating = false;

      if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
        // ✅ Show actual backend message
        const backendMessage = reportData?.result?.toString() || 
                              reportData?.message || 
                              'No Records Found';
        
        this.showAlert(backendMessage);
        return;
      }

      const projectLabel = this.originalProjects.find(p => p.id === formValue.ProjectID)?.projectName?.trim() || 'All';

      const filters = {
        projectName: projectLabel,
        fromDate: formValue.FromDate,
        toDate: formValue.ToDate,
      };

      if (formValue.ReportType === 'P') {
        await generateInwardListPDF(reportData.result, filters, {
          orientation: formValue.pdfOrientation || 'landscape',
          pageSize: formValue.pdfPageSize || 'a4',
          fontSize: 10,
        }).catch(() => this.showAlert('Error generating PDF'));
      } else {
        await generateInwardListExcel(reportData.result, filters)
          .catch(() => this.showAlert('Error generating Excel'));
      }
    },
    error: (error) => {
      this.isGenerating = false;
      this.showAlert(error?.error?.message || 'Failed to generate report. Please try again.');
    },
  });
}

  onClear(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm.reset({
      ProjectID: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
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