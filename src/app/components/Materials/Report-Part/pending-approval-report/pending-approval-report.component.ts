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
import { PendingApprovalReportService } from './pending-approval-report.service';
import { generatePendingApprovalPDF } from './pending-approval-report-pdf.service';
import { generatePendingApprovalExcel } from './pending-approval-report-excel.service';

@Component({
  selector: 'app-pending-approval-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './pending-approval-report.component.html',
})
export class PendingApprovalReportComponent implements OnInit, OnDestroy {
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
  materialHeadsLoading: boolean = false;
  materialSubsLoading: boolean = false;
  materialsLoading: boolean = false;

  // Dropdown data
  originalProjects: any[] = [];
  projectOptions: any[] = [];

  originalSites: any[] = [];
  siteOptions: any[] = [];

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
    breadcrumbSuffix: 'Pending Approval Report',
    redirectURL: '',
    rightButtonText: '',
    isListScreen: false,
    hideCTA: true,
  };

  constructor(
    private fb: FormBuilder,
    private reportService: PendingApprovalReportService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private router: Router,
  ) {}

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
      MaterialHeadId: [null],
      MaterialSubId: [null],
      MaterialId: [null],
      FromDate: [firstDayOfMonth],
      ToDate: [today],
      ReportType: ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize: ['a4'],
    });

    this.reportForm
      .get('ProjectId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('ProjectId'); this.onProjectChange(v); });

    this.reportForm
      .get('MaterialHeadId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('MaterialHeadId'); this.onMaterialHeadChange(v); });

    this.reportForm
      .get('MaterialSubId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((v) => { this.clearFieldError('MaterialSubId'); this.onMaterialSubChange(v); });

    this.reportForm
      .get('SiteId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('SiteId'));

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

    this.reportForm
      .get('ReportType')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.clearFieldError('ReportType'));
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
        complete: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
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

  fetchMaterialSubs(headId: number): void {
    this.materialSubsLoading = true;
    this.reportService
      .getMaterialSubByHead(headId)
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
    this.reportService
      .getMaterialSubItemWiseMaterial(materialSubId)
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

    this.reportService
      .getPendingApprovalReport(
        formValue.ProjectId || undefined,
        formValue.SiteId || undefined,
        formValue.MaterialHeadId || undefined,
        formValue.MaterialSubId || undefined,
        formValue.MaterialId || undefined,
        formValue.FromDate || undefined,
        formValue.ToDate || undefined,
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
            this.originalProjects.find((p) => p.id === formValue.ProjectId)?.projectName?.trim() || 'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.SiteId)?.siteName?.trim() || 'All';
          const materialHeadLabel =
            this.originalMaterialHeads.find((h) => h.id === formValue.MaterialHeadId)?.materialHeadName?.trim() || 'All';
          const materialSubLabel =
            this.originalMaterialSubs.find((s) => s.id === formValue.MaterialSubId)?.materialSubName?.trim() || 'All';
          const materialLabel =
            this.originalMaterials.find((m) => m.id === formValue.MaterialId)?.materialName?.trim() || 'All';

          const filters = {
            fromDate: formValue.FromDate,
            toDate: formValue.ToDate,
            projectName: projectLabel,
            siteName: siteLabel,
            materialHeadName: materialHeadLabel,
            materialSubName: materialSubLabel,
            materialName: materialLabel,
          };

          if (formValue.ReportType === 'P') {
            try {
              await generatePendingApprovalPDF(reportData.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize: formValue.pdfPageSize || 'a4',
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
              await generatePendingApprovalExcel(reportData.result, filters);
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
      setTimeout(() => { this.cdr.detectChanges(); }, 0);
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
