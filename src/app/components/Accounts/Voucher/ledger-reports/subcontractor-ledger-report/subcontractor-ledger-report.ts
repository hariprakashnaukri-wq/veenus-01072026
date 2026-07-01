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
import { SubContractorLedgerReportService } from './subcontractor-ledger-report.service';
import { generateSubContractorLedgerPDF } from './subcontractor-ledger-report-pdf.service';
import { generateSubContractorLedgerExcel } from './subcontractor-ledger-report-excel.service';



@Component({
  selector: 'app-subcontractor-ledger-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './subcontractor-ledger-report.html',
})
export class SubContractorLedgerReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};
  typeDataLoading: boolean = false;
  originalTypeData: any[] = [];
  typeDataOptions: any[] = [];

  maxDate: string = this.getCurrentDate();

  showAlertModal: boolean = false;
  alertModalMessage: string = '';

  sitesLoading: boolean = false;
  subContractorsLoading: boolean = false;

  originalSites: any[] = [];
  siteOptions: any[] = [];

  originalSubContractors: any[] = [];
  subContractorOptions: any[] = [];

  isGenerating: boolean = false;

  typeOptions = [
    { value: 'P', label: 'Project' },
    { value: 'C', label: 'Company' },
  ];

  filterTypeOptions = [
    { value: 1, label: 'With Opening Balance' },
    { value: 2, label: 'Without Opening Balance' },
  ];

  typeOfWorkOptions = [
    { value: 1, label: 'NMR work' },
    { value: 2, label: 'RATE work' },
  ];

  reportTypeOptions = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'SubContractor Ledger Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: SubContractorLedgerReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchSubContractors();
    this.loadTypeData('P');

    this.reportForm.get('Type')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((type: string) => {
        this.reportForm.patchValue({ TypeDataId: null, SiteId: null }, { emitEvent: false });
        this.typeDataOptions = [];
        this.siteOptions = [];
        this.originalSites = [];
        this.loadTypeData(type);
      });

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
      FilterTypeId: [null],
      SiteId: [null],
      SubContractorId: [null, Validators.required],
      TypeOfWrk: [1],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
      TypeDataId: [null],

    });

    Object.keys(this.reportForm.controls).forEach((key) => {
      this.reportForm
        .get(key)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(key));
    });
  }

  loadTypeData(type: string): void {
    this.typeDataLoading = true;
    this.originalTypeData = [];
    this.typeDataOptions = [];

    const call$ = type === 'C'
      ? this.reportService.getCompanies()
      : this.reportService.getProjects();

    call$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.originalTypeData = res?.result ?? [];
        this.typeDataOptions = this.originalTypeData.map((item: any) => ({
          value: item.id,
          label: (type === 'C' ? item.companyName : item.projectName || '').trim(),
        }));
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
    this.reportService.getSitesByProject(projectId)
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

  fetchSites(): void {
    this.sitesLoading = true;
    this.reportService
      .getSites()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSites = res?.result ?? [];
          this.siteOptions = this.originalSites.map((s: any) => ({
            value: s.id,
            label: (s.siteName || '').trim(),
          }));
        },
        error: (err) => console.error('Error fetching sites:', err),
        complete: () => {
          this.sitesLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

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
            label: (s.subcontractName || '').trim(),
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

    if (formValue.FromDate && formValue.ToDate && new Date(formValue.FromDate) > new Date(formValue.ToDate)) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService
      .getSubContractorLedgerReport(
        formValue.Type,
        formValue.TypeOfWrk || 1,
        formValue.FilterTypeId || 0,
        formValue.SiteId || 0,
        formValue.SubContractorId || 0,
        formValue.FromDate || undefined,
        formValue.ToDate || undefined,
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          // ── Use API data if available, otherwise fall back to dummy data ──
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

          const filterTypeLabel =
            this.filterTypeOptions.find((f) => f.value === formValue.FilterTypeId)?.label || 'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.SiteId)?.siteName?.trim() || 'All';
          const subContractorLabel =
            this.subContractorOptions.find((s) => s.value === formValue.SubContractorId)?.label || 'All';
          const typeOfWorkLabel =
            this.typeOfWorkOptions.find((t) => t.value === formValue.TypeOfWrk)?.label || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            type: formValue.Type,
            filterTypeName: filterTypeLabel,
            siteName: siteLabel,
            subContractorName: subContractorLabel,
            typeOfWorkName: typeOfWorkLabel,
          };

          if (formValue.ReportType === 'P') {
            try {
              await generateSubContractorLedgerPDF(rows, filters, totals, {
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
              await generateSubContractorLedgerExcel(rows, filters, totals);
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
      SubContractorId: null,
      TypeOfWrk: 1,
      FromDate: firstDayOfMonth,
      ToDate: today,
      ReportType: 'P',
      pdfOrientation: 'landscape',
      pdfPageSize: 'a4',
    });

    this.siteOptions = [];        // ADD
    this.originalSites = [];      // ADD
    this.loadTypeData('P');       // ADD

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
