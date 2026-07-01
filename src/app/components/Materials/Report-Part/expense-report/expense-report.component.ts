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
import { FormInputComponent, SelectOption } from '../../../../shared/form/form-input/form-input';
import { ExpenseReportService } from './expense-report.service';
import { generateExpenseReportPDF } from './expense-report-pdf.service';
import { generateExpenseReportExcel } from './expense-report-excel.service';

@Component({
  selector: 'app-expense-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './expense-report.component.html',
})
export class ExpenseReportComponent implements OnInit, OnDestroy {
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
  subContractorsLoading: boolean = false;
  materialHeadsLoading: boolean = false;
  materialSubsLoading: boolean = false;
  materialsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalSites: any[] = [];
  siteOptions: any[] = [];

  originalSubContractors: any[] = [];
  subContractorOptions: any[] = [];

  originalMaterialHeads: any[] = [];
  materialHeadOptions: any[] = [];

  originalMaterialSubs: any[] = [];
  materialSubOptions: any[] = [];

  originalMaterials: any[] = [];
  materialOptions: any[] = [];

  isGenerating: boolean = false;

  usageTypeOptions: SelectOption[] = [
    { value: 'EXP', label: 'Usage' },
    { value: 'NOU', label: 'No-Usage' },
    { value: 'REP', label: 'Sale' },
    { value: 'SCR', label: 'Scrap' },
    { value: 'WAS', label: 'Theft' },
  ];

  reportTypeOptions: SelectOption[] = [
    { value: 'P', label: 'PDF' },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Expense Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: ExpenseReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchMaterialHeads();
  }

  initializeForm(): void {
    const today = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0];

    this.reportForm = this.fb.group({
      ProjectId: [null],
      SiteId: [null],
      SubContractorId: [null],
      UsageType: [null],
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

    ['SiteId', 'SubContractorId', 'UsageType', 'MaterialId', 'FromDate', 'ToDate', 'ReportType']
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
    this.reportForm.patchValue(
      { SiteId: null, SubContractorId: null },
      { emitEvent: false },
    );
    this.siteOptions = [];
    this.subContractorOptions = [];

    if (!projectId) return;

    this.fetchSites(projectId);
    this.fetchSubContractors(projectId);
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

  fetchSubContractors(projectId: number): void {
    this.subContractorsLoading = true;
    this.reportService.getSubContractorByProject(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalSubContractors = res?.result ?? [];
          this.subContractorOptions = this.originalSubContractors.map((s: any) => ({
            value: s.id,
            label: s.subContractorName?.trim() || s.subcontractorName?.trim() || '',
          }));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching subcontractors:', err),
        complete: () => { this.subContractorsLoading = false; this.cdr.detectChanges(); },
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
    this.reportForm.patchValue(
      { MaterialSubId: null, MaterialId: null },
      { emitEvent: false },
    );
    this.materialSubOptions = [];
    this.materialOptions = [];

    if (!headId) return;
    this.fetchMaterialSubs(headId);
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

  onMaterialSubChange(subId: number): void {
    this.reportForm.patchValue({ MaterialId: null }, { emitEvent: false });
    this.materialOptions = [];

    if (!subId) return;
    this.fetchMaterials(subId);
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
      .getExpenseReport(
        fv.ProjectId || undefined,
        fv.SiteId || undefined,
        fv.MaterialId || undefined,
        fv.FromDate || undefined,
        fv.ToDate || undefined,
        fv.MaterialHeadId || undefined,
        fv.MaterialSubId || undefined,
        fv.UsageType || undefined,
        fv.SubContractorId || undefined,
        'P', // always use grouped response for both PDF and Excel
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
          const subLabel =
            this.originalSubContractors.find((s) => s.id === fv.SubContractorId)
              ?.subContractorName?.trim() ||
            this.originalSubContractors.find((s) => s.id === fv.SubContractorId)
              ?.subcontractorName?.trim() || 'All';
          const usageLabel =
            this.usageTypeOptions.find((o) => o.value === fv.UsageType)?.label || 'All';
          const headLabel =
            this.originalMaterialHeads.find((h) => h.id === fv.MaterialHeadId)?.materialHeadName?.trim() || 'All';
          const subMaterialLabel =
            this.originalMaterialSubs.find((s) => s.id === fv.MaterialSubId)?.materialSubName?.trim() || 'All';
          const materialLabel =
            this.originalMaterials.find((m) => m.id === fv.MaterialId)?.materialName?.trim() || 'All';

          const filters = {
            fromDate: fv.FromDate,
            toDate: fv.ToDate,
            projectName: projectLabel,
            siteName: siteLabel,
            subContractorName: subLabel,
            usageType: usageLabel,
            materialHeadName: headLabel,
            materialSubName: subMaterialLabel,
            materialName: materialLabel,
          };

          if (fv.ReportType === 'P') {
            try {
              await generateExpenseReportPDF(reportData.result, filters, {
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
              await generateExpenseReportExcel(reportData.result, filters);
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
      SubContractorId: null,
      UsageType: null,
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
    this.subContractorOptions = [];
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
