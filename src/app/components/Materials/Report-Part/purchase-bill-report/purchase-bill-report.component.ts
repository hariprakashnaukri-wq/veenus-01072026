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
import { ClearConfirmModalComponent } from '../../../../shared/form/modal/clear-confirm-modal/clear-confirm-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { PurchaseBillReportService } from './purchase-bill-report.service';
import { generatePurchaseBillPDF } from './purchase-bill-report-pdf.service';
import { generatePurchaseBillExcel } from './purchase-bill-report-excel.service';

@Component({
  selector: 'app-purchase-bill-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    ClearConfirmModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './purchase-bill-report.component.html',
})
export class PurchaseBillReportComponent implements OnInit, OnDestroy {
  // Form
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  // Date constraints
  maxDate: string = this.getCurrentDate();

  // Alert
  showAlertModal: boolean = false;
  alertModalMessage: string = '';
  showClearConfirm: boolean = false;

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

  billTypeOptions = [

    { value: 'G', label: 'Direct Entries' },
    { value: 'P', label: 'Against PO' },
    { value: 'R', label: 'Against CASH PO' },
    { value: 'I', label: 'Against Inward' },
  ];

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Purchase Bill Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: PurchaseBillReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchSuppliers();
    this.fetchMaterialHeads();
    this.fetchSubHeads();
    this.fetchAllMaterials();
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
      BillType: [null],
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

    this.reportForm
      .get('MaterialHeadId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((headId: number) => {
        this.clearFieldError('MaterialHeadId');
        this.onMaterialHeadChange(headId);
      });

    this.reportForm
      .get('MaterialSubId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((subId: number) => {
        this.clearFieldError('MaterialSubId');
        this.onMaterialSubChange(subId);
      });

    ['SiteId', 'SupplierId', 'MaterialId', 'BillType', 'FromDate', 'ToDate', 'ReportType'].forEach(
      (field) => {
        this.reportForm
          .get(field)
          ?.valueChanges.pipe(takeUntil(this.destroy$))
          .subscribe(() => this.clearFieldError(field));
      },
    );

    this.reportForm.get('FromDate')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((fromDate: string) => {
        const toDate = this.reportForm.get('ToDate')?.value;
        if (fromDate && toDate && toDate < fromDate) {
          this.reportForm.patchValue({ ToDate: fromDate }, { emitEvent: false });
        }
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

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.reportService
      .getAllSuppliers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSuppliers = res?.response ?? res?.result ?? [];
          this.supplierOptions = this.originalSuppliers.map((s: any) => ({
            value: s.id,
            label: s.supplierName?.trim() || s.SupplierName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching suppliers:', err),
        complete: () => {
          this.suppliersLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchMaterialHeads(): void {
    this.materialHeadsLoading = true;
    this.reportService
      .getMaterialHeadItems()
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
        complete: () => {
          this.materialHeadsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onMaterialHeadChange(headId: number): void {
    this.reportForm.patchValue({ MaterialSubId: null, MaterialId: null }, { emitEvent: false });
    this.materialSubOptions = [];
    this.materialOptions = [];

    if (!headId) {
      this.fetchSubHeads();
      this.fetchAllMaterials();
      return;
    }
    this.fetchMaterialSubs(headId);
    this.fetchAllMaterials();
  }

  fetchSubHeads(): void {
    this.materialSubsLoading = true;
    this.reportService.getAllMaterialSubHeads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const data = Array.isArray(res) ? res : res?.result ?? [];
          this.originalMaterialSubs = data;
          this.materialSubOptions = data.map((s: any) => ({
            value: s.id,
            label: s.materialSubName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching material subs:', err),
        complete: () => {
          this.materialSubsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchAllMaterials(): void {
    this.materialsLoading = true;
    this.reportService.getAllMaterials()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const data = res?.result ?? [];
          this.originalMaterials = data;
          this.materialOptions = data.map((m: any) => ({
            value: m.id,
            label: m.materialName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching materials:', err),
        complete: () => {
          this.materialsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchMaterialSubs(headId: number): void {
    this.materialSubsLoading = true;
    this.reportService
      .getMaterialSubByHead(headId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const data = Array.isArray(res) ? res : res?.result ?? [];
          this.originalMaterialSubs = data;
          this.materialSubOptions = data.map((s: any) => ({
            value: s.id,
            label: s.materialSubName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching material subs:', err),
        complete: () => {
          this.materialSubsLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onMaterialSubChange(subId: number): void {
    this.reportForm.patchValue({ MaterialId: null }, { emitEvent: false });
    this.materialOptions = [];

    if (!subId) {
      this.fetchAllMaterials();
      return;
    }
    this.fetchMaterials(subId);
  }

  fetchMaterials(subId: number): void {
    this.materialsLoading = true;
    this.reportService
      .getMaterialsBySubItem(subId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const data = res?.result ?? [];
          this.originalMaterials = data;
          this.materialOptions = data.map((m: any) => ({
            value: m.id,
            label: m.materialName?.trim() || '',
          }));
        },
        error: (err) => console.error('Error fetching materials:', err),
        complete: () => {
          this.materialsLoading = false;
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

  const fv = this.reportForm.getRawValue();

  if (
    fv.FromDate &&
    fv.ToDate &&
    new Date(fv.FromDate) > new Date(fv.ToDate)
  ) {
    this.showAlert('From Date cannot be greater than To Date');
    return;
  }

  this.isGenerating = true;

  const apiReportType = 'p'; // always use grouped response for both PDF and Excel

  this.reportService
    .getPoBillReportDetails(
      fv.ProjectId || undefined,
      fv.SiteId || undefined,
      fv.MaterialHeadId || undefined,
      fv.MaterialSubId || undefined,
      fv.MaterialId || undefined,
      fv.BillType || undefined,
      fv.SupplierId || undefined,
      fv.FromDate || undefined,
      fv.ToDate || undefined,
      apiReportType,
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: async (reportData: any) => {
        this.isGenerating = false;

        // ✅ Improved check to show actual backend message
        if (!reportData?.success || 
            !Array.isArray(reportData?.result) || 
            reportData.result.length === 0) {
          
          const backendMsg = typeof reportData?.result === 'string' 
            ? reportData.result 
            : (reportData?.message || 'No Records Found');

          this.showAlert(backendMsg);
          this.cdr.detectChanges();
          return;
        }

        // Success case - proceed with report generation
        const projectLabel =
          this.originalProjects.find((p) => p.id === fv.ProjectId)?.projectName?.trim() || 'All';
        const siteLabel =
          this.originalSites.find((s) => s.id === fv.SiteId)?.siteName?.trim() || 'All';
        const supplierLabel =
          this.originalSuppliers.find((s) => s.id === fv.SupplierId)?.supplierName?.trim() ||
          this.originalSuppliers.find((s) => s.id === fv.SupplierId)?.SupplierName?.trim() ||
          'All';
        const materialHeadLabel =
          this.originalMaterialHeads.find((h) => h.id === fv.MaterialHeadId)?.materialHeadName?.trim() ||
          'All';
        const materialSubLabel =
          this.originalMaterialSubs.find((s) => s.id === fv.MaterialSubId)?.materialSubName?.trim() ||
          'All';
        const materialLabel =
          this.originalMaterials.find((m) => m.id === fv.MaterialId)?.materialName?.trim() || 'All';
        const billTypeLabel =
          this.billTypeOptions.find((b) => b.value === fv.BillType)?.label || 'All';

        const filters = {
          fromDate: fv.FromDate,
          toDate: fv.ToDate,
          projectName: projectLabel,
          siteName: siteLabel,
          supplierName: supplierLabel,
          materialHeadName: materialHeadLabel,
          materialSubName: materialSubLabel,
          materialName: materialLabel,
          billTypeName: billTypeLabel,
        };

        try {
          if (fv.ReportType === 'P') {
            await generatePurchaseBillPDF(reportData.result, filters, {
              orientation: fv.pdfOrientation || 'landscape',
              pageSize: fv.pdfPageSize || 'a4',
              fontSize: 10,
            });
          } else {
            await generatePurchaseBillExcel(reportData.result, filters);
          }
        } catch (error) {
          console.error('Error generating report:', error);
          this.showAlert('Error generating report. Please try again.');
        } finally {
          this.isGenerating = false;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error fetching report:', error);
        this.isGenerating = false;
        this.showAlert(error?.error?.message || 'Failed to generate report. Please try again.');
        this.cdr.detectChanges();
      },
    });
}

  onClearClick(): void {
    this.showClearConfirm = true;
  }

  onClearConfirmed(): void {
    this.showClearConfirm = false;
    this.onClear();
  }

  onClearCancelled(): void {
    this.showClearConfirm = false;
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
      BillType: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.siteOptions = [];
    this.materialSubOptions = [];
    this.materialOptions = [];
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
