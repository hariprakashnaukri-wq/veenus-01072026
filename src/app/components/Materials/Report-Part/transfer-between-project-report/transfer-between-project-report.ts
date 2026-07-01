import { ChangeDetectorRef, Component, NgZone } from '@angular/core';
import { TransferBetweenProjectReportservice } from './transfer-between-project-reportservice';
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
import { generateTransferBetweenProjectPDF } from './transfer-between-project-pdf.service';
import { generateTransferBetweenProjectExcel } from './transfer-between-project-excel.service';
import { report } from 'process';

@Component({
  selector: 'app-transfer-between-project-report',
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './transfer-between-project-report.html',
})
export class TransferBetweenProjectReport {
  // Form
  transferBetweenProjectReportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};

  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;

  alertModalMessage: string = '';

  // Dropdown Data
  projectsLoading: boolean = false;

  originalProjects: any[] = [];

  projectOptions: any[] = [];
  // All projects
  toProjectOptions: any[] = [];

  fromProjectSelected = false;

  sitesLoading: boolean = false;

  originalSites: any = [];

  siteOptions: any[] = [];

  materialHeadsLoading: boolean = false;

  originalMaterialHeads: any = [];

  materialHeadOptions: any[] = [];

  subHeadsLoading: boolean = false;

  originalSubHeads: any = [];

  subHeadOptions: any[] = [];

  materialsLoading: boolean = false;

  materialOptions: any[] = [];

  originalMaterials: any[] = [];

  approvalTypeOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'P' },
    { value: 'E', label: 'E' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Transfer between Projects Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  pdfData: any;

  excelData: any;

  constructor(
    private fb: FormBuilder,
    private TransferBetweenProjectReportservice: TransferBetweenProjectReportservice,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchFromProjects();
    this.fetchMaterialHeads();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
 
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.transferBetweenProjectReportForm = this.fb.group({
      FromProject: [null, Validators.required],
      ToProject: [null],
      siteId: [null],
      MaterialId: [null],
      FromDate: [firstDayOfMonth, Validators.required],
      ToDate: [today, Validators.required],
      MatHeadId: [null],
      MatSubId: [null],
      ReportType: ['P', Validators.required],
      exportFormat: ['pdf', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
      pdfFontSize: [10],
    });
    // Subscribe to value changes

    // From Project
    this.transferBetweenProjectReportForm
      .get('FromProject')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((fromProjectId: number) => {
        this.clearFieldError('FromProject');
        this.onFromProjectChange(fromProjectId);
      });

    // To Project
    this.transferBetweenProjectReportForm
      .get('ToProject')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((val) => console.log('ToProject value changed:', val));

    // Site
    this.transferBetweenProjectReportForm
      .get('siteId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((val) => {
        console.log('Site changed to:', val); // Debug here
        this.clearFieldError('siteId');
      });

    // Dates
    this.transferBetweenProjectReportForm
      .get('FromDate')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('FromDate'));

    this.transferBetweenProjectReportForm
      .get('ToDate')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ToDate'));

    // Material Head
    this.transferBetweenProjectReportForm
      .get('MatHeadId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((headId: string) => {
        this.clearFieldError('MatHeadId');
        const numericHeadId = Number(headId);
        if (!isNaN(numericHeadId)) {
          this.onMaterialHeadChange(numericHeadId);
        }
      });

    // Material SubHead
    this.transferBetweenProjectReportForm
      .get('MatSubId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((subId: number) => {
        this.clearFieldError('MatSubId');
        this.onMatSubIdChange(subId);
      });

    // Material
    this.transferBetweenProjectReportForm
      .get('MaterialId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('MaterialId'));

    // Report Type
    this.transferBetweenProjectReportForm
      .get('ReportType')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
  }
  // Called when component initializes to load all projects
  fetchFromProjects() {

    this.projectsLoading = true;

    this.TransferBetweenProjectReportservice.getProjectsBasedOnUserAllocation()

      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];

          this.projectOptions = this.originalProjects.map((p: any) => ({
            value: p.id,
            label: p.projectName?.trim() || '',
          }));

        },

        error: (err) => {
          console.error('Error fetching From Projects:', err);
        },

        complete: () => {
          this.projectsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  // When From Project changes
  onFromProjectChange(fromProjectId: number) {
    this.fromProjectSelected = !!fromProjectId;
    // Reset dependent fields
    this.transferBetweenProjectReportForm.patchValue(
      { ToProject: null, siteId: null },
      { emitEvent: false },
    );

    this.toProjectOptions = [];
    this.siteOptions = [];

    if (!fromProjectId) return;

    this.TransferBetweenProjectReportservice.getToProDiff(fromProjectId).subscribe({
      next: (res: any) => {
        this.toProjectOptions =
          res?.result?.map((p: any) => ({ value: p.id, label: p.projectName.trim() })) || [];

        console.log('toProjectOptions:', this.toProjectOptions);

        this.cdr.detectChanges();
      },
      error: (err) => console.error(err),
    });

    this.fetchSites(fromProjectId);
  }

  fetchSites(fromProjectId: number) {
    this.sitesLoading = true;
    this.TransferBetweenProjectReportservice.getSitesByProject(fromProjectId).subscribe({
      next: (res: any) => {
        if (res.success && res.result) {
          this.originalSites = res.result;
          console.log(this.originalSites);

          this.siteOptions = res.result.map((s: any) => ({
            value: s.id,
            label: s.siteName?.trim() || 'Unknown Site',
          }));
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching sites:', err),
      complete: () => (this.sitesLoading = false),
    });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.TransferBetweenProjectReportservice.getMaterialHeadName().subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalMaterialHeads = response.result;
          this.materialHeadOptions = response.result.map((head: any) => ({
            value: head.id, // number
            label: head.materialHeadName.trim(),
          }));
        }
      },
      error: (error) => console.error('Error fetching material heads:', error),
      complete: () => {
        this.materialHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeads(): void {
    this.subHeadsLoading = true;
    this.TransferBetweenProjectReportservice.getMaterialSubHeads().subscribe({
      next: (response) => {
        if (response.success) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((sub: any) => ({
            value: sub.id, // number
            label: sub.materialSubName.trim(),
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching subheads:', error);
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSubHeadsByHead(headId: number): void {
    this.subHeadsLoading = true;
    this.TransferBetweenProjectReportservice.getMaterialSubHeadName(headId).subscribe({
      next: (response) => {
        if (response?.success && response.result) {
          this.originalSubHeads = response.result;
          this.subHeadOptions = response.result.map((subHead: any) => ({
            value: subHead.id, // numeric id ✅
            label: subHead.materialSubName.trim(),
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching filtered subheads:', error);
      },
      complete: () => {
        this.subHeadsLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onMaterialHeadChange(headId: number): void {
    this.transferBetweenProjectReportForm.patchValue(
      { MatSubId: null, MaterialId: null },
      { emitEvent: false },
    );
    this.subHeadOptions = [];
    this.materialOptions = [];

    if (!headId) return;

    this.fetchSubHeadsByHead(headId);
  }

  onMatSubIdChange(subId: number): void {
    this.transferBetweenProjectReportForm.patchValue({ MaterialId: null }, { emitEvent: false });
    this.materialOptions = [];

    if (!subId) return;

    this.fetchMaterialsBySubHead(subId);
  }

  fetchMaterialsBySubHead(subId: number): void {
    this.materialsLoading = true;
    this.TransferBetweenProjectReportservice.getMaterialsBySubHead(subId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterials = res?.result ?? [];
          this.materialOptions = this.originalMaterials.map((m: any) => ({
            value: m.id,
            label: m.materialName?.trim() || '',
          }));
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
    const control = this.transferBetweenProjectReportForm.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return 'Required';
    }

    return '';
  }

  async onGenerateReport(): Promise<void> {

    this.transferBetweenProjectReportForm.markAllAsTouched();

    const formValue = this.transferBetweenProjectReportForm.getRawValue();

    if (new Date(formValue.fromDate) > new Date(formValue.toDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    const payload = {
      FromProject: formValue.FromProject || undefined,
      ToProject: formValue.ToProject || undefined,
      siteId: formValue.siteId || undefined,
      MaterialId: formValue.MaterialId || undefined,
      FromDate: formValue.FromDate || undefined,
      ToDate: formValue.ToDate || undefined,
      MatHeadId: formValue.MatHeadId || undefined,
      MatSubId: formValue.MatSubId || undefined,
      ReportType: 'P', // always use grouped response for both PDF and Excel
    };


    this.isGenerating = true;

    // Call the service
    this.TransferBetweenProjectReportservice.gettransferBwReport(
      payload.FromProject,
      payload.ToProject,
      payload.siteId,
      payload.MaterialId,
      payload.FromDate,
      payload.ToDate,
      payload.MatHeadId,
      payload.MatSubId,
      payload.ReportType,
    ).subscribe({
      next: async (reportData) => {

        this.isGenerating = false;

        if (!reportData?.success || !Array.isArray(reportData.result) || reportData.result.length === 0) {
          this.showAlert(reportData?.result || 'No data found for the selected criteria.');
          return;
        }

        if (formValue.exportFormat === 'pdf') {

          this.pdfData = reportData.result;

          const fromProjectLabel = this.originalProjects.find((p: any) => p.id === formValue.FromProject)?.projectName || '';
          const toProjectLabel = this.toProjectOptions.find((p: any) => p.value === formValue.ToProject)?.label || '';
          const siteLabel = this.siteOptions.find((s: any) => s.value === formValue.siteId)?.label || '';
          const materialHeadLabel = this.materialHeadOptions.find((h: any) => h.value === formValue.MatHeadId)?.label || '';
          const materialSubLabel = this.subHeadOptions.find((s: any) => s.value === formValue.MatSubId)?.label || '';
          const materialLabel = this.originalMaterials.find((m: any) => m.id === formValue.MaterialId)?.materialName || '';

          const filters = {
            fromDate: payload.FromDate,
            toDate: payload.ToDate,
            fromProject: fromProjectLabel,
            toProject: toProjectLabel,
            siteName: siteLabel,
            materialHeadName: materialHeadLabel,
            materialSubHead: materialSubLabel,
            materialName: materialLabel,
          };

          try {

            await generateTransferBetweenProjectPDF(
              this.pdfData,
              filters,
              {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: formValue.pdfFontSize || 16,
              }
            );

          } finally {

            this.isGenerating = false;
            this.cdr.detectChanges();

          }

        } else {

          this.excelData = reportData.result;

          const fromProjectLabel = this.originalProjects.find((p: any) => p.id === formValue.FromProject)?.projectName || 'All';
          const toProjectLabel = this.toProjectOptions.find((p: any) => p.value === formValue.ToProject)?.label || 'All';
          const siteLabel = this.siteOptions.find((s: any) => s.value === formValue.siteId)?.label || 'All';
          const materialHeadLabel = this.materialHeadOptions.find((h: any) => h.value === formValue.MatHeadId)?.label || 'All';
          const materialSubLabel = this.subHeadOptions.find((s: any) => s.value === formValue.MatSubId)?.label || 'All';
          const materialLabel = this.originalMaterials.find((m: any) => m.id === formValue.MaterialId)?.materialName || 'All';

          const excelFilters = {
            fromDate: payload.FromDate,
            toDate: payload.ToDate,
            fromProject: fromProjectLabel,
            toProject: toProjectLabel,
            siteName: siteLabel,
            materialHeadName: materialHeadLabel,
            materialSubHead: materialSubLabel,
            materialName: materialLabel,
          };

          try {

            await generateTransferBetweenProjectExcel(
              this.excelData,
              excelFilters,
            );

          } finally {

            this.isGenerating = false;
            this.cdr.detectChanges();

          }

        }

        console.log('Report Data:', reportData);
      },
      error: (error) => {
        console.log(error);
        this.isGenerating = false;
        console.error('Error fetching report:', error);
        this.showAlert('Failed to generate report. Please try again.');
      },
    });

  }

  onClear(): void {

    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.transferBetweenProjectReportForm.reset({
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      exportFormat: 'pdf',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
      pdfFontSize: 10,
      FromProject: null,
      ToProject: null,
      siteId: null,
      MaterialId: null,
      MatHeadId: null,
      MatSubId: null,

    });

    // Reset dependent dropdowns
    this.siteOptions = [];
    this.subHeadOptions = [];
    this.materialOptions = [];

    // Clear validation UI
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    this.scrollToTop();

  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private showFieldValidationErrors(): void {
    const controls = this.transferBetweenProjectReportForm.controls;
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

  getCurrentDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal = true;
      this.cdr.detectChanges();

      // Force detection after a small delay to ensure rendering
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
    });
  }
  // Update hideAlert method:
  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
