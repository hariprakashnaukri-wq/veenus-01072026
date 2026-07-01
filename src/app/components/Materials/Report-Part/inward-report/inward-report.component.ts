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
import { InwardReportService } from './inward-report.service';
import { generateInwardReportPDF } from './inward-report-pdf.service';
import { generateInwardReportExcel } from './inward-report-excel.service';

@Component({
  selector: 'app-inward-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './inward-report.component.html',
})
export class InwardReportComponent implements OnInit, OnDestroy {
  // Form
  reportForm!: FormGroup;
// Add with other properties
isMobileSession: boolean = false;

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
  suppliersLoading: boolean = false;
  materialHeadsLoading: boolean = false;
  materialSubsLoading: boolean = false;
  materialsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalSites: any[] = [];
  siteOptions: any[] = [];

  originalSuppliers: any[] = [];
  supplierOptions: any[] = [];

  originalMaterialHeads: any[] = [];
  materialHeadOptions: any[] = [];

  originalMaterialSubs: any[] = [];
  materialSubOptions: any[] = [];

  originalMaterials: any[] = [];
  materialOptions: any[] = [];

  isGenerating: boolean = false;

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Inward Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: InwardReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
     private route: ActivatedRoute,
  ) { }

// ngOnInit(): void {
//   this.initializeForm();
//   this.fetchProjects();
//   this.fetchSuppliers();
//   this.fetchMaterialHeads();

//   this.checkAndGenerateFromUrlParams();
// }

ngOnInit(): void {
  this.initializeForm();

  const qp = this.route.snapshot.queryParamMap;
  const isMobile = !!qp.get('access_token');
  this.isMobileSession = isMobile;

  if (isMobile) {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    const fromDate       = qp.get('fromDate')       ?? firstDayOfMonth;
    const toDate         = qp.get('toDate')         ?? today;
    const projectId      = qp.get('projectId')      ? Number(qp.get('projectId'))      : null;
    const siteId         = qp.get('siteId')         ? Number(qp.get('siteId'))         : null;
    const supplierId     = qp.get('supplierId')     ? Number(qp.get('supplierId'))     : null;
    const materialHeadId = qp.get('materialHeadId') ? Number(qp.get('materialHeadId')) : null;
    const materialSubId  = qp.get('materialSubId')  ? Number(qp.get('materialSubId'))  : null;
    const materialId     = qp.get('materialId')     ? Number(qp.get('materialId'))     : null;
    const reportType     = qp.get('reportType')     ?? 'P';

    this.reportForm.patchValue({
      FromDate: fromDate,
      ToDate: toDate,
      ProjectId: projectId || null,
      SiteId: siteId || null,
      SupplierId: supplierId || null,
      MaterialHeadId: materialHeadId || null,
      MaterialSubId: materialSubId || null,
      MaterialId: materialId || null,
      ReportType: reportType,
    });

    Promise.all([
      this.fetchProjectsAsync(),
      this.fetchSuppliersAsync(),
      this.fetchMaterialHeadsAsync(),
      projectId      ? this.fetchSitesAsync(projectId)              : Promise.resolve(),
      materialHeadId ? this.fetchMaterialSubsAsync(materialHeadId)  : Promise.resolve(),
      materialSubId  ? this.fetchMaterialsAsync(materialSubId)      : Promise.resolve(),
    ]).then(() => this.onGenerateReport());

  } else {
    this.fetchProjects();
    this.fetchSuppliers();
    this.fetchMaterialHeads();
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

private fetchSuppliersAsync(): Promise<void> {
  return new Promise(resolve => {
    this.reportService.getAllSuppliers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSuppliers = res?.result ?? [];
          this.supplierOptions = this.originalSuppliers.map((s: any) => ({
            value: s.id,
            label: s.supplierName?.trim() || s.SupplierName?.trim() || '',
          }));
          resolve();
        },
        error: () => resolve(),
      });
  });
}

private fetchMaterialHeadsAsync(): Promise<void> {
  return new Promise(resolve => {
    this.reportService.getMaterialHeadItems()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterialHeads = res?.result ?? [];
          this.materialHeadOptions = this.originalMaterialHeads.map((h: any) => ({
            value: h.id,
            label: h.materialHeadName?.trim() || '',
          }));
          resolve();
        },
        error: () => resolve(),
      });
  });
}

private fetchMaterialSubsAsync(headId: number): Promise<void> {
  return new Promise(resolve => {
    this.reportService.getMaterialSubByHead(headId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterialSubs = res?.result ?? [];
          this.materialSubOptions = this.originalMaterialSubs.map((s: any) => ({
            value: s.id,
            label: s.materialSubName?.trim() || '',
          }));
          resolve();
        },
        error: () => resolve(),
      });
  });
}

private fetchMaterialsAsync(subId: number): Promise<void> {
  return new Promise(resolve => {
    this.reportService.getMaterialSubItemWiseMaterial(subId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterials = res?.result ?? [];
          this.materialOptions = this.originalMaterials.map((m: any) => ({
            value: m.id,
            label: m.materialName?.trim() || '',
          }));
          resolve();
        },
        error: () => resolve(),
      });
  });
}

private checkAndGenerateFromUrlParams(): void {
  this.route.queryParams
    .pipe(takeUntil(this.destroy$))
    .subscribe(params => {
      if (params['fromDate'] || params['toDate']) {
        // Map URL parameters to form values
        const formValues: any = {};

        if (params['projectId']) {
          const projectId = parseInt(params['projectId'], 10);
          formValues.ProjectId = projectId > 0 ? projectId : null;
        }

        if (params['siteId']) {
          const siteId = parseInt(params['siteId'], 10);
          formValues.SiteId = siteId > 0 ? siteId : null;
        }

        if (params['supplierId']) {
          const supplierId = parseInt(params['supplierId'], 10);
          formValues.SupplierId = supplierId > 0 ? supplierId : null;
        }

        if (params['materialId']) {
          const materialId = parseInt(params['materialId'], 10);
          formValues.MaterialId = materialId > 0 ? materialId : null;
        }

        if (params['materialHeadId']) {
          const materialHeadId = parseInt(params['materialHeadId'], 10);
          formValues.MaterialHeadId = materialHeadId > 0 ? materialHeadId : null;
        }

        if (params['materialSubId']) {
          const materialSubId = parseInt(params['materialSubId'], 10);
          formValues.MaterialSubId = materialSubId > 0 ? materialSubId : null;
        }

        if (params['fromDate']) {
          formValues.FromDate = params['fromDate'];
        }

        if (params['toDate']) {
          formValues.ToDate = params['toDate'];
        }

        if (params['reportType']) {
          formValues.ReportType = params['reportType'];
        }

        // Patch the form with URL parameters
        this.reportForm.patchValue(formValues);

        // Wait for all dropdowns to load, then generate report
        setTimeout(() => {
          this.onGenerateReport();
        }, 1000); // Adjust timing as needed for your dropdowns to load
      }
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
      SupplierId: [null],
      MaterialHeadId: [null],
      MaterialSubId: [null],
      MaterialId: [null],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm.get('ProjectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('ProjectId'); this.onProjectChange(v); });

    this.reportForm.get('MaterialHeadId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('MaterialHeadId'); this.onMaterialHeadChange(v); });

    this.reportForm.get('MaterialSubId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('MaterialSubId'); this.onMaterialSubChange(v); });

    ['SiteId', 'SupplierId', 'MaterialId', 'FromDate', 'ToDate', 'ReportType']
      .forEach(f => this.reportForm.get(f)?.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(f)));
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

  onProjectChange(projectId: number): void {
    this.reportForm.patchValue({ SiteId: null }, { emitEvent: false });
    this.siteOptions = [];
    if (!projectId) return;
    this.fetchSites(projectId);
  }

  fetchSites(projectId: number): void {
    this.sitesLoading = true;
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
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching sites:', err),
        complete: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.reportService.getAllSuppliers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSuppliers = res?.result ?? [];
          this.supplierOptions = this.originalSuppliers.map((s: any) => ({
            value: s.id,
            label: s.supplierName?.trim() || s.SupplierName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching suppliers:', err),
        complete: () => { this.suppliersLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.reportService.getMaterialHeadItems()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterialHeads = res?.result ?? [];
          this.materialHeadOptions = this.originalMaterialHeads.map((h: any) => ({
            value: h.id,
            label: h.materialHeadName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching material heads:', err),
        complete: () => { this.materialHeadsLoading = false; this.cdr.detectChanges(); },
      });
  }

  onMaterialHeadChange(headId: number): void {
    this.reportForm.patchValue({ MaterialSubId: null, MaterialId: null }, { emitEvent: false });
    this.materialSubOptions = [];
    this.materialOptions = [];
    if (!headId) return;
    this.fetchMaterialSubs(headId);
  }

  onMaterialSubChange(subId: number): void {
    this.reportForm.patchValue({ MaterialId: null }, { emitEvent: false });
    this.materialOptions = [];
    if (!subId) return;
    this.fetchMaterials(subId);
  }

  fetchMaterialSubs(headId: number): void {
    this.materialSubsLoading = true;
    this.reportService.getMaterialSubByHead(headId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalMaterialSubs = res?.result ?? [];
          this.materialSubOptions = this.originalMaterialSubs.map((s: any) => ({
            value: s.id,
            label: s.materialSubName?.trim() || '',
          }));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching material subs:', err),
        complete: () => { this.materialSubsLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchMaterials(materialSubId: number): void {
    this.materialsLoading = true;
    this.reportService.getMaterialSubItemWiseMaterial(materialSubId)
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

    if (fv.FromDate && fv.ToDate && new Date(fv.FromDate) > new Date(fv.ToDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService
      .getInwardReport(
        fv.ProjectId || undefined,
        fv.SiteId || undefined,
        fv.SupplierId || undefined,
        fv.MaterialId || undefined,
        fv.FromDate || undefined,
        fv.ToDate || undefined,
        fv.MaterialHeadId || undefined,
        fv.MaterialSubId || undefined,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            this.showAlert(reportData?.result || 'No data found for the selected filters');
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === fv.ProjectId)?.projectName?.trim() || 'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === fv.SiteId)?.siteName?.trim() || 'All';
          const supplierLabel =
            this.originalSuppliers.find((s) => s.id === fv.SupplierId)?.supplierName?.trim() ||
            this.originalSuppliers.find((s) => s.id === fv.SupplierId)?.SupplierName?.trim() || 'All';
          const materialHeadLabel =
            this.originalMaterialHeads.find((h) => h.id === fv.MaterialHeadId)?.materialHeadName?.trim() || 'All';
          const materialSubLabel =
            this.originalMaterialSubs.find((s) => s.id === fv.MaterialSubId)?.materialSubName?.trim() || 'All';
          const materialLabel =
            this.originalMaterials.find((m) => m.id === fv.MaterialId)?.materialName?.trim() || 'All';

          const filters = {
            fromDate: fv.FromDate,
            toDate: fv.ToDate,
            projectName: projectLabel,
            siteName: siteLabel,
            supplierName: supplierLabel,
            materialHeadName: materialHeadLabel,
            materialSubName: materialSubLabel,
            materialName: materialLabel,
          };

          if (fv.ReportType === 'P') {
            try {
              await generateInwardReportPDF(reportData.result, filters, reportData.netTotal ?? 0, {
                orientation: fv.pdfOrientation || 'landscape',
                pageSize: fv.pdfPageSize || 'a4',
                fontSize: 10,
              });
            } catch (error) {
              console.error('Error generating PDF:', error);
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateInwardReportExcel(reportData.result, filters);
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
      SiteId: null,
      SupplierId: null,
      MaterialHeadId: null,
      MaterialSubId: null,
      MaterialId: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.siteOptions = [];
    this.materialSubOptions = [];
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
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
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
