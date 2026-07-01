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
import { TransferBetweenSiteReportservice } from './transfer-between-site-reportservice';
import { generateTransferBetweenSitePDF } from './transfer-between-site-pdf.service';
import { generateTransferBetweenSiteExcel } from './transfer-between-site-excel.service';

@Component({
  selector: 'app-transfer-between-site-report',
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './transfer-between-site-report.html',
})
export class TransferBetweenSiteReport implements OnInit, OnDestroy {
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
  fromSitesLoading: boolean = false;
  toSitesLoading: boolean = false;
  materialsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalFromSites: any[] = [];
  fromSiteOptions: any[] = [];

  originalToSites: any[] = [];
  toSiteOptions: any[] = [];

  originalMaterials: any[] = [];
  materialOptions: any[] = [];

  isGenerating: boolean = false;

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Transfer Between Site Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  pdfData: any;
  excelData: any;

  // Track selected IDs for cascading dropdowns
  private selectedProjectId: number | null = null;
  private selectedFromSiteId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private reportService: TransferBetweenSiteReportservice,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) {}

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
      ProjectId: [null],
      FromSiteId: [null],
      ToSiteId: [null],
      MaterialId: [null],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      exportFormat: ['pdf', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
      pdfFontSize: [10],
    });

    this.reportForm
      .get('ProjectId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('ProjectId');
        this.onProjectChange(projectId);
      });

    this.reportForm
      .get('FromSiteId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((fromSiteId: number) => {
        this.clearFieldError('FromSiteId');
        this.onFromSiteChange(fromSiteId);
      });

    this.reportForm
      .get('ToSiteId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToSiteId'));

    this.reportForm
      .get('MaterialId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('MaterialId'));

    this.reportForm
      .get('FromDate')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('FromDate'));

    this.reportForm
      .get('ToDate')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToDate'));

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
    this.selectedProjectId = projectId || null;

    // Reset dependent dropdowns
    this.reportForm.patchValue(
      { FromSiteId: null, ToSiteId: null, MaterialId: null },
      { emitEvent: false },
    );
    this.fromSiteOptions = [];
    this.toSiteOptions = [];
    this.materialOptions = [];
    this.selectedFromSiteId = null;

    if (!projectId) return;

    this.fetchFromSites(projectId);
  }

  fetchFromSites(projectId: number): void {
    this.fromSitesLoading = true;
    this.reportService
      .getFromSitesByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalFromSites = res.result;
            this.fromSiteOptions = res.result.map((s: any) => ({
              value: s.id,
              label: s.siteName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching from sites:', err),
        complete: () => { this.fromSitesLoading = false; this.cdr.detectChanges(); },
      });
  }

  onFromSiteChange(fromSiteId: number): void {
    this.selectedFromSiteId = fromSiteId || null;

    // Reset dependent dropdowns
    this.reportForm.patchValue(
      { ToSiteId: null, MaterialId: null },
      { emitEvent: false },
    );
    this.toSiteOptions = [];
    this.materialOptions = [];

    if (!fromSiteId || !this.selectedProjectId) return;

    this.fetchToSites(this.selectedProjectId, fromSiteId);
    this.fetchMaterials(this.selectedProjectId, fromSiteId);
  }

  fetchToSites(projectId: number, fromSiteId: number): void {
    this.toSitesLoading = true;
    this.reportService
      .getToSitesByFromSite(projectId, fromSiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalToSites = res.result;
            this.toSiteOptions = res.result.map((s: any) => ({
              value: s.id,
              label: s.siteName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching to sites:', err),
        complete: () => { this.toSitesLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchMaterials(projectId: number, siteId: number): void {
    this.materialsLoading = true;
    this.reportService
      .getMaterialsByProjectAndSite(projectId, siteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.success && res.result) {
            this.originalMaterials = res.result;
            this.materialOptions = res.result.map((m: any) => ({
              value: m.id ?? m.materialId,
              label: m.materialName?.trim() || '',
            }));
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching materials:', err),
        complete: () => { this.materialsLoading = false; this.cdr.detectChanges(); },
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
    if (formValue.FromDate && formValue.ToDate && new Date(formValue.FromDate) > new Date(formValue.ToDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService
      .getTransferBetweenSiteReport(
        formValue.ProjectId || undefined,
        formValue.FromSiteId || undefined,
        formValue.ToSiteId || undefined,
        formValue.MaterialId || undefined,
        formValue.FromDate || undefined,
        formValue.ToDate || undefined,
        'P', // always use grouped response for both PDF and Excel
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (!reportData?.success || !Array.isArray(reportData.result) || reportData.result.length === 0) {
            this.showAlert(reportData?.result   || 'No data found for the selected criteria.');
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName || 'All';
          const fromSiteLabel =
            this.originalFromSites.find((s) => s.id === formValue.FromSiteId)?.siteName || 'All';
          const toSiteLabel =
            this.originalToSites.find((s) => s.id === formValue.ToSiteId)?.siteName || 'All';
          const materialLabel =
            this.originalMaterials.find(
              (m) => (m.id ?? m.materialId) === formValue.MaterialId,
            )?.materialName || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            projectName: projectLabel,
            fromSiteName: fromSiteLabel,
            toSiteName: toSiteLabel,
            materialName: materialLabel,
          };

          if (formValue.exportFormat === 'pdf') {
            this.pdfData = reportData.result;

            try {
              await generateTransferBetweenSitePDF(this.pdfData, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: formValue.pdfFontSize || 10,
              });
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            this.excelData = reportData.result;

            try {
              await generateTransferBetweenSiteExcel(this.excelData, filters);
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
      FromSiteId: null,
      ToSiteId: null,
      MaterialId: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
      exportFormat: 'pdf',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
      pdfFontSize: 10,
    });

    this.fromSiteOptions = [];
    this.toSiteOptions = [];
    this.materialOptions = [];
    this.selectedProjectId = null;
    this.selectedFromSiteId = null;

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
