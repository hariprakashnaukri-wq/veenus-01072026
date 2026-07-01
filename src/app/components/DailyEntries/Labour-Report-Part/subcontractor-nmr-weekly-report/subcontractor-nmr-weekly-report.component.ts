import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { SubcontractorNmrWeeklyReportService } from './subcontractor-nmr-weekly-report.service';
import { generateSubContWeeklyPDF } from './subcontractor-nmr-weekly-report-pdf.service';
import { generateSubContWeeklyExcel } from './subcontractor-nmr-weekly-report-excel.service';

@Component({
  selector: 'app-subcontractor-nmr-weekly-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-nmr-weekly-report.component.html',
})

export class SubcontractorNmrWeeklyReportComponent implements OnInit, OnDestroy {
  // Form
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // Add this property with the other flags
  isGenerating: boolean = false;
  isMobileSession: boolean = false;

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



  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Daily Entries',
    breadcrumbSuffix: 'Subcontractor NMR Weekly Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SubcontractorNmrWeeklyReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
  ) { }

  ngOnInit(): void {
    this.initializeForm();

    const qp = this.route.snapshot.queryParamMap;

    const isMobile = !!qp.get('access_token');
this.isMobileSession = isMobile;

    if (isMobile) {
      const today = this.getCurrentDate();
      const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString().split('T')[0];

      const fromDate = qp.get('fromDate') ?? firstDayOfMonth;
      const toDate = qp.get('toDate') ?? today;
      const projectId = qp.get('projectId') ? Number(qp.get('projectId')) : null;
      const siteId = qp.get('siteId') ? Number(qp.get('siteId')) : null;
      const labourId = qp.get('labourId') ? Number(qp.get('labourId')) : null;
      const workType = qp.get('workType') ?? 'N';
      const reportType = qp.get('reportType') ?? 'P';

      this.reportForm.patchValue({ FromDate: fromDate, ToDate: toDate, ProjectId: projectId, SiteId: siteId, LabourId: labourId, WorkType: workType, ReportType: reportType });

      Promise.all([
        this.fetchProjectsAsync(),
        this.fetchSubcontractorsAsync(),
        projectId ? this.fetchSitesAsync(projectId) : Promise.resolve(),
      ]).then(() => this.onGenerateReport());

    } else {
      this.fetchProjects();
      this.fetchSubcontractors();
    }
  }

  private fetchProjectsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.reportService.getProjectsBasedOnUserAllocation()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res: any) => {
            this.originalProjects = res?.result ?? [];
            this.projectOptions = this.originalProjects.map((p: any) => ({
              value: p.id,
              label: p.projectName?.trim() || '',
            }));
            resolve();
          },
          error: () => resolve(),
        });
    });
  }

  private fetchSitesAsync(projectId: number): Promise<void> {
    return new Promise(resolve => {
      this.reportService.getSitesByProject(projectId)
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
            resolve();
          },
          error: () => resolve(),
        });
    });
  }

  private fetchSubcontractorsAsync(): Promise<void> {
    return new Promise(resolve => {
      this.reportService.getSubcontractors()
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
            resolve();
          },
          error: () => resolve(),
        });
    });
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
      WorkType: ['N'],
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
    console.log('[SubContWeekly] onGenerateReport() called');
    console.log('[SubContWeekly] Form value:', this.reportForm.getRawValue());
    console.log('[SubContWeekly] Form valid:', this.reportForm.valid);

    this.reportForm.markAllAsTouched();

    if (this.reportForm.invalid) {
      console.warn('[SubContWeekly] Form is INVALID. Errors:',
        Object.entries(this.reportForm.controls)
          .filter(([, ctrl]) => ctrl.invalid)
          .map(([key, ctrl]) => ({ field: key, errors: ctrl.errors }))
      );
      this.showFieldValidationErrors();
      this.scrollToTop();
      return;
    }

    const formValue = this.reportForm.getRawValue();
    console.log('[SubContWeekly] Form passed validation. Raw value:', formValue);

    if (
      formValue.FromDate &&
      formValue.ToDate &&
      new Date(formValue.FromDate) > new Date(formValue.ToDate)
    ) {
      console.warn('[SubContWeekly] Date validation failed — FromDate > ToDate:',
        formValue.FromDate, '>', formValue.ToDate);
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    console.log('[SubContWeekly] Calling API with params:', {
      FromDate: formValue.FromDate,
      ToDate: formValue.ToDate,
      ProjectId: formValue.ProjectId,
      SiteId: formValue.SiteId,
      LabourId: formValue.LabourId,
      WorkType: formValue.WorkType,
    });

    const preOpenedWin = formValue.ReportType === 'P' ? window.open('', '_blank') : null;

    this.isGenerating = true;

    this.reportService
      .getSubContWeeklyReport(
        formValue.FromDate || '',
        formValue.ToDate || '',
        formValue.ProjectId || undefined,
        formValue.SiteId || undefined,
        formValue.LabourId || undefined,
        formValue.WorkType || undefined,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          console.log('[SubContWeekly] API response received:', reportData);
          console.log('[SubContWeekly] success flag:', reportData?.success);
          console.log('[SubContWeekly] result type:', typeof reportData?.result);
          console.log('[SubContWeekly] result value:', reportData?.result);
          console.log('[SubContWeekly] grandWagesAmt:', reportData?.grandWagesAmt);
          console.log('[SubContWeekly] grandOtHours:', reportData?.grandOtHours);
          console.log('[SubContWeekly] grandTotalOTAmt:', reportData?.grandTotalOTAmt);
          console.log('[SubContWeekly] grandTotalAmt:', reportData?.grandTotalAmt);

          this.isGenerating = false;

          // --- Guard checks ---
          const noSuccess = !reportData?.success;
          const noResult = !reportData?.result;
          const emptyArray = Array.isArray(reportData.result) && reportData.result.length === 0;
          const stringResult = typeof reportData.result === 'string' && reportData.result.trim() !== '';

          console.log('[SubContWeekly] Guard checks:', { noSuccess, noResult, emptyArray, stringResult });

          if (noSuccess || noResult || emptyArray || stringResult) {
            console.warn('[SubContWeekly] No usable data — showing alert. Reason:',
              { noSuccess, noResult, emptyArray, stringResult });
            preOpenedWin?.close();
            this.showAlert(reportData?.result || 'No data found for the selected filters');
            return;
          }

          // --- Label resolution ---
          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.SiteId)?.siteName?.trim() || 'All';
          const labourLabel =
            this.originalSubcontractors.find((s) => s.id === formValue.LabourId)?.subcontractName?.trim() || 'All';
          const workTypeLabel =
            this.workTypeOptions.find((w) => w.value === formValue.WorkType)?.label || 'All';

          console.log('[SubContWeekly] Resolved labels:', { projectLabel, siteLabel, labourLabel, workTypeLabel });

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            projectName: projectLabel,
            siteName: siteLabel,
            labourName: labourLabel,
            workType: workTypeLabel,
          };

          const grandTotals = {
            grandWagesAmt: Number(reportData.grandWagesAmt) || 0,
            grandOtHours: Number(reportData.grandOtHours) || 0,
            grandTotalOTAmt: Number(reportData.grandTotalOTAmt) || 0,
            grandTotalAmt: Number(reportData.grandTotalAmt) || 0,
          };

          console.log('[SubContWeekly] filters:', filters);
          console.log('[SubContWeekly] grandTotals:', grandTotals);
          console.log('[SubContWeekly] ReportType:', formValue.ReportType);
          console.log('[SubContWeekly] PDF options — orientation:', formValue.pdfOrientation, '| pageSize:', formValue.pdfPageSize);

          if (formValue.ReportType === 'P') {
            console.log('[SubContWeekly] Generating PDF...');
            try {
              await generateSubContWeeklyPDF(reportData.result, filters, grandTotals, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a3',
                fontSize: 8,
              }, preOpenedWin);
              console.log('[SubContWeekly] PDF generated successfully ✅');
            } catch (error) {
              console.error('[SubContWeekly] PDF generation failed ❌', error);
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            console.log('[SubContWeekly] Generating Excel...');
            try {
              await generateSubContWeeklyExcel(reportData.result, filters, grandTotals);
              console.log('[SubContWeekly] Excel generated successfully ✅');
            } catch (error) {
              console.error('[SubContWeekly] Excel generation failed ❌', error);
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          }
        },
        error: (error) => {
          console.error('[SubContWeekly] API call failed ❌', error);
          console.error('[SubContWeekly] Error status:', error?.status);
          console.error('[SubContWeekly] Error message:', error?.message);
          console.error('[SubContWeekly] Error body:', error?.error);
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
      WorkType: 'N',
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
