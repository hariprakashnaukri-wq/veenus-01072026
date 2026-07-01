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
import { PendingTransferDetailsReportService } from './pending-transfer-details-report.service';
import { generatePendingTransferPDF } from './pending-transfer-details-report-pdf.service';
import { generatePendingTransferExcel } from './pending-transfer-details-report-excel.service';

@Component({
  selector: 'app-pending-transfer-details-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './pending-transfer-details-report.component.html',
})
export class PendingTransferDetailsReportComponent implements OnInit, OnDestroy {

  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal = false;
  alertModalMessage = '';

  projectsLoading = false;
  sitesLoading    = false;
  materialsLoading= false;
  isGenerating    = false;

  originalProjects: any[] = [];
  projectOptions:   any[] = [];

  originalSites: any[] = [];
  siteOptions:   any[] = [];

  originalMaterials: any[] = [];
  materialOptions:   any[] = [];

  reportTypeOptions = [
    { value: 'P', label: 'PDF'   },
    { value: 'E', label: 'Excel' },
  ];

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Reports',
    breadcrumbSuffix: 'Pending Transfer Details Report',
    redirectURL:    '',
    rightButtonText:'',
    isListScreen:   false,
    hideCTA:        true,
  };

  private destroy$ = new Subject<void>();

  constructor(
    private fb:            FormBuilder,
    private reportService: PendingTransferDetailsReportService,
    private cdr:           ChangeDetectorRef,
    private ngZone:        NgZone,
    private router:        Router,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchMaterials();
  }

  initializeForm(): void {
    const today          = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm = this.fb.group({
      ProjectId:      [null],
      SiteId:         [null],
      MaterialId:     [null],
      FromDate:       [firstDayOfMonth],
      ToDate:         [today],
      ReportType:     ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize:    ['a4'],
    });

    this.reportForm.get('ProjectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('ProjectId');
        this.onProjectChange(projectId);
      });

    ['SiteId', 'MaterialId', 'FromDate', 'ToDate', 'ReportType'].forEach(field => {
      this.reportForm.get(field)?.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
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
            label: (p.projectName || '').trim(),
          }));
        },
        error: () => { this.projectsLoading = false; this.cdr.detectChanges(); },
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
              label: (s.siteName || '').trim(),
            }));
          }
          this.cdr.detectChanges();
        },
        error: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
        complete: () => { this.sitesLoading = false; this.cdr.detectChanges(); },
      });
  }

  fetchMaterials(): void {
    this.materialsLoading = true;
    this.reportService.getMaterials()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          // Handle both wrapped {result:[]} and unwrapped [] responses
          const list = Array.isArray(res) ? res : (res?.result ?? []);
          this.originalMaterials = list;
          this.materialOptions = list.map((m: any) => ({
            value: m.id,
            label: (m.materialName || '').trim(),
          }));
          this.cdr.detectChanges();
        },
        error: () => { this.materialsLoading = false; this.cdr.detectChanges(); },
        complete: () => { this.materialsLoading = false; this.cdr.detectChanges(); },
      });
  }

  clearFieldError(fieldName: string): void {
    this.fieldValidationErrors[fieldName] = false;
    delete this.validationErrors[fieldName];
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

    this.reportService.getPendingTransferReport(
      fv.ProjectId  || undefined,
      fv.SiteId     || undefined,
      fv.MaterialId || undefined,
      fv.FromDate   || undefined,
      fv.ToDate     || undefined,
      'P', // always use grouped response for both PDF and Excel
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: async (res: any) => {
        this.isGenerating = false;

        if (!res?.success || !Array.isArray(res?.result) || res.result.length === 0) {
          this.showAlert(
            typeof res?.result === 'string'
              ? res.result
              : 'No data found for the selected filters',
          );
          return;
        }

        const projectLabel  = this.originalProjects.find(p => p.id === fv.ProjectId)?.projectName?.trim() || 'All';
        const siteLabel     = this.originalSites.find(s => s.id === fv.SiteId)?.siteName?.trim()         || 'All';
        const materialLabel = this.originalMaterials.find(m => m.id === fv.MaterialId)?.materialName?.trim() || 'All';

        const filters = {
          fromDate:     fv.FromDate,
          toDate:       fv.ToDate,
          projectName:  projectLabel,
          siteName:     siteLabel,
          materialName: materialLabel,
        };

        try {
          if (fv.ReportType === 'P') {
            await generatePendingTransferPDF(res.result, filters, {
              orientation: fv.pdfOrientation || 'landscape',
              pageSize:    fv.pdfPageSize    || 'a4',
              fontSize:    10,
            });
          } else {
            await generatePendingTransferExcel(res.result, filters);
          }
        } catch (err) {
          this.showAlert(
            fv.ReportType === 'P'
              ? 'Error generating PDF. Please try again.'
              : 'Error generating Excel. Please try again.',
          );
        } finally {
          this.isGenerating = false;
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.isGenerating = false;
        this.showAlert('Failed to generate report. Please try again.');
      },
    });
  }

  onClear(): void {
    const today          = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm.reset({
      ProjectId:      null,
      SiteId:         null,
      MaterialId:     null,
      FromDate:       firstDayOfMonth,
      ToDate:         today,
      ReportType:     'P',
      pdfOrientation: 'landscape',
      pdfPageSize:    'a4',
    });

    this.siteOptions            = [];
    this.fieldValidationErrors  = {};
    this.validationErrors       = {};
    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal    = true;
      this.cdr.detectChanges();
    });
  }

  hideAlert(): void {
    this.ngZone.run(() => {
      this.showAlertModal    = false;
      this.alertModalMessage = '';
      this.cdr.detectChanges();
    });
  }

  getCurrentDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private showFieldValidationErrors(): void {
    this.fieldValidationErrors = {};
    this.validationErrors      = {};

    Object.entries(this.reportForm.controls).forEach(([key, ctrl]) => {
      if (ctrl.invalid && ctrl.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key]      = ctrl.errors?.['required'] ? 'Required' : '';
      }
    });
    this.cdr.detectChanges();
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
