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
import { SubcontractorNmrAttendanceReportService } from './subcontractor-nmr-attendance-report.service';
import { generateSubContAttPDF } from './subcontractor-nmr-attendance-report-pdf.service';
import { generateSubContAttExcel } from './subcontractor-nmr-attendance-report-excel.service';

@Component({
  selector: 'app-subcontractor-nmr-attendance-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-nmr-attendance-report.component.html',
})

export class SubcontractorNmrAttendanceReportComponent implements OnInit, OnDestroy {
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
  sitesLoading: boolean = false;
  subcontractorsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalSites: any[] = [];
  siteOptions: any[] = [];

  originalSubcontractors: any[] = [];
  subcontractorOptions: any[] = [];

  workTypeOptions = [
    { value: 'N', label: 'NMR' },
    { value: 'R', label: 'RATE' },
  ];

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  isGenerating: boolean = false;

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Subcontractor NMR Attendance Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SubcontractorNmrAttendanceReportService,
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
      SiteId: [null],
      LabourId: [null],
      WorkType: [null],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm
      .get('ProjectId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('ProjectId');
        this.onProjectChange(projectId);
      });

    ['SiteId', 'LabourId', 'WorkType', 'FromDate', 'ToDate', 'ReportType'].forEach((field) => {
      this.reportForm
        .get(field)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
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

  onProjectChange(projectId: number): void {
    this.reportForm.patchValue({ SiteId: null }, { emitEvent: false });
    this.siteOptions = [];

    if (!projectId) return;
    this.fetchSites(projectId);
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
    this.reportService
      .getSitesByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalSites = res.result;
            this.siteOptions = res.result.map((s: any) => ({
              value: s.id,
              label: s.siteName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching sites:', err),
        complete: () => {
          this.sitesLoading = false;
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
          if (res?.result) {
            this.originalSubcontractors = res.result;
            this.subcontractorOptions = res.result.map((s: any) => ({
              value: s.id,
              label: s.subcontractName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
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

    const preOpenedWin = formValue.ReportType === 'P' ? window.open('', '_blank') : null;

    this.isGenerating = true;

    this.reportService
      .getSubContAttReport(
        formValue.FromDate || '',
        formValue.ToDate || '',
        formValue.ProjectId || undefined,
        formValue.SiteId || undefined,
        formValue.LabourId || undefined,
        formValue.WorkType || undefined,
        formValue.ReportType || 'P',
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (
            !reportData?.success || !reportData?.result || (Array.isArray(reportData.result) && reportData.result.length === 0) || (typeof reportData.result === 'string' && reportData.result.trim() !== '')
          ) {
            preOpenedWin?.close();
            this.showAlert(reportData?.result || 'No data found for the selected filters');
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() ||
            'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.SiteId)?.siteName?.trim() || 'All';
          const labourLabel =
            this.originalSubcontractors.find((s) => s.id === formValue.LabourId)?.subcontractName?.trim() ||
            'All';
          const workTypeLabel =
            this.workTypeOptions.find((w) => w.value === formValue.WorkType)?.label || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            projectName: projectLabel,
            siteName: siteLabel,
            labourName: labourLabel,
            workType: workTypeLabel,
          };

          if (formValue.ReportType === 'P') {
            try {
              await generateSubContAttPDF(reportData.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: 9,
              }, preOpenedWin);
            } catch (error) {
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateSubContAttExcel(reportData.result, filters);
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
      SiteId: null,
      LabourId: null,
      WorkType: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.siteOptions = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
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
