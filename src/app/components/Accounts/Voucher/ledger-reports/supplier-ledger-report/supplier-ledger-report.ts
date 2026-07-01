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
} from '../../../../../wrappers/container/container';
import { Subject, takeUntil } from 'rxjs';
import { AlertModalComponent } from '../../../../../shared/form/modal/alert-modal/alert-modal';
import { CommonModule } from '@angular/common';
import { FormInputComponent } from '../../../../../shared/form/form-input/form-input';
import { SupplierLedgerReportService } from './supplier-ledger-report.service';
import { generateSupplierLedgerPDF } from './supplier-ledger-report-pdf.service';
import { generateSupplierLedgerExcel } from './supplier-ledger-report-excel.service';

@Component({
  selector: 'app-supplier-ledger-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './supplier-ledger-report.html',
})
export class SupplierLedgerReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  // ── Loaders ──────────────────────────────────────────────────────────────
  typeDataLoading: boolean = false;   // projects or companies
  sitesLoading: boolean = false;
  suppliersLoading: boolean = false;

  // ── Raw data ─────────────────────────────────────────────────────────────
  originalTypeData: any[] = [];       // projects or companies depending on Type
  originalSites: any[] = [];
  originalSuppliers: any[] = [];

  // ── Dropdown options ─────────────────────────────────────────────────────
  typeDataOptions: any[] = [];        // label/value list for project or company
  siteOptions: any[] = [];
  supplierOptions: any[] = [];

  isGenerating: boolean = false;

  typeOptions = [
    { value: 'P', label: 'Project' },
    { value: 'C', label: 'Company' },
  ];

  filterTypeOptions = [
    { value: 1, label: 'With Opening Balance' },
    { value: 2, label: 'Without Opening Balance' },
  ];

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Supplier Ledger Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SupplierLedgerReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchSuppliers();

    // Load projects by default (Type defaults to 'P')
    this.loadTypeData('P');

    // React to Type changes
    this.reportForm.get('Type')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((type: string) => {
        // Reset dependent fields
        this.reportForm.patchValue({ TypeDataId: null, SiteId: null }, { emitEvent: false });
        this.typeDataOptions = [];
        this.siteOptions = [];
        this.originalSites = [];
        this.loadTypeData(type);
      });

    // React to project selection → load sites (only when Type = 'P')
    this.reportForm.get('TypeDataId')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((id: any) => {
        this.siteOptions = [];
        this.originalSites = [];
        this.reportForm.patchValue({ SiteId: null }, { emitEvent: false });

        if (this.reportForm.get('Type')?.value === 'P' && id) {
          this.fetchSitesByProject(id);
        }
      });
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const d = new Date();
    const firstDayOfMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

    this.reportForm = this.fb.group({
      Type: ['P', Validators.required],
      TypeDataId: [null],              // holds projectId or companyId
      FilterTypeId: [null],
      SiteId: [null],
      SupplierId: [null, Validators.required],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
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

  loadTypeData(type: string): void {
    this.typeDataLoading = true;
    this.originalTypeData = [];
    this.typeDataOptions = [];

    const call$ =
      type === 'C'
        ? this.reportService.getCompanies()
        : this.reportService.getProjects();

    call$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalTypeData = res?.result ?? [];

        if (type === 'C') {
          this.typeDataOptions = this.originalTypeData.map((c: any) => ({
            value: c.id,
            label: (c.companyName || '').trim(),
          }));
        } else {
          this.typeDataOptions = this.originalTypeData.map((p: any) => ({
            value: p.id,
            label: (p.projectName || '').trim(),
          }));
        }
      },
      error: (err) => {
        console.error('Error fetching type data:', err);
        this.typeDataLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.typeDataLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  fetchSitesByProject(projectId: number): void {
    this.sitesLoading = true;
    this.reportService
      .getSitesByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSites = res?.result ?? [];
          this.siteOptions = this.originalSites.map((s: any) => ({
            value: s.id,
            label: (s.siteName || '').trim(),
          }));
        },
        error: (err) => {
          console.error('Error fetching sites:', err);
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  fetchSuppliers(): void {
    this.suppliersLoading = true;
    this.reportService
      .getSuppliers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSuppliers = res?.result ?? [];
          this.supplierOptions = this.originalSuppliers.map((s: any) => ({
            value: s.id,
            label: (s.supplierName || '').trim(),
          }));
        },
        error: (err) => {
          console.error('Error fetching suppliers:', err);
          this.suppliersLoading = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.suppliersLoading = false;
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

    // this.reportService
    //   .getSupplierLedgerReport(
    //     formValue.Type,
    //     formValue.FilterTypeId || 0,
    //     formValue.SiteId || 0,
    //     formValue.SupplierId || 0,
    //     formValue.FromDate || undefined,
    //     formValue.ToDate || undefined,
    //   )
this.reportService.getSupplierLedgerReport(
  formValue.Type,
  formValue.TypeDataId || 0,
  formValue.Type === 'C' ? 0 : (formValue.SiteId || 0),
  formValue.SupplierId || 0,
  formValue.FromDate || undefined,
  formValue.ToDate || undefined,
)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (!reportData?.success || !Array.isArray(reportData?.result) || reportData.result.length === 0) {
            this.showAlert('No data found for the selected filters.');
            return;
          }

          const rows = reportData.result;
          const totals = {
            totalDebit: reportData.totalDebit || 0,
            totalCredit: reportData.totalCredit || 0,
            closingBalance: reportData.closingBalance || 0,
          };

          // Resolve display labels for filters header in PDF/Excel
          const filterTypeLabel =
            this.filterTypeOptions.find((f) => f.value === formValue.FilterTypeId)?.label || 'All';

          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.SiteId)?.siteName?.trim() || 'All';

          const supplierLabel =
            this.originalSuppliers.find((s) => s.id === formValue.SupplierId)?.supplierName?.trim() || 'All';

          // Resolve project/company label
          const isCompany = formValue.Type === 'C';
          const typeDataLabel = isCompany
            ? this.originalTypeData.find((c) => c.id === formValue.TypeDataId)?.companyName?.trim() || 'All'
            : this.originalTypeData.find((p) => p.id === formValue.TypeDataId)?.projectName?.trim() || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            type: formValue.Type,
            typeDataName: typeDataLabel,
            filterTypeName: filterTypeLabel,
            siteName: siteLabel,
            supplierName: supplierLabel,
          };

          if (formValue.ReportType === 'P') {
            try {
              await generateSupplierLedgerPDF(rows, filters, totals, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
                fontSize: 10,
              });
            } catch (error) {
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateSupplierLedgerExcel(rows, filters, totals);
            } catch (error) {
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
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

    this.reportForm.reset({
      Type: 'P',
      TypeDataId: null,
      FilterTypeId: null,
      SiteId: null,
      SupplierId: null,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.siteOptions = [];
    this.originalSites = [];
    this.fieldValidationErrors = {};
    this.validationErrors = {};

    // Reload projects (default type)
    this.loadTypeData('P');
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