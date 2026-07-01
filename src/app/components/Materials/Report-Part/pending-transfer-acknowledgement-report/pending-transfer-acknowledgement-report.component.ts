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
import { PendingTransferAcknowledgementReportService } from './pending-transfer-acknowledgement-report.service';
import { generatePendingTransferAckPDF } from './pending-transfer-acknowledgement-report-pdf.service';
import { generatePendingTransferAckExcel } from './pending-transfer-acknowledgement-report-excel.service';

@Component({
  selector: 'app-pending-transfer-acknowledgement-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './pending-transfer-acknowledgement-report.component.html',
})
export class PendingTransferAcknowledgementReportComponent implements OnInit, OnDestroy {

  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal = false;
  alertModalMessage = '';

  fromProjectsLoading = false;
  toProjectsLoading   = false;
  sitesLoading        = false;
  materialsLoading    = false;
  isGenerating        = false;

  originalFromProjects: any[] = [];
  fromProjectOptions:   any[] = [];

  originalToProjects: any[] = [];
  toProjectOptions:   any[] = [];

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
    breadcrumbSuffix: 'Pending Transfer Acknowledgement Report',
    redirectURL:    '',
    rightButtonText:'',
    isListScreen:   false,
    hideCTA:        true,
  };

  private destroy$ = new Subject<void>();

  constructor(
    private fb:            FormBuilder,
    private reportService: PendingTransferAcknowledgementReportService,
    private cdr:           ChangeDetectorRef,
    private ngZone:        NgZone,
    private router:        Router,
  ) {}

  ngOnInit(): void { 

    this.initializeForm();
    this.fetchFromProjects();
    this.fetchMaterials();
  }

  initializeForm(): void {
    const today           = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm = this.fb.group({
      FromProjectId:  [null],
      ToProjectId:    [null],
      SiteId:         [null],
      MaterialId:     [null],
      FromDate:       [firstDayOfMonth],
      ToDate:         [today],
      ReportType:     ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize:    ['a4'],
    });

    this.reportForm.get('FromProjectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('FromProjectId');
        this.onFromProjectChange(projectId);
      });

    ['ToProjectId', 'SiteId', 'MaterialId', 'FromDate', 'ToDate', 'ReportType'].forEach(field => {
      this.reportForm.get(field)?.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
  }

  fetchFromProjects(): void {
    this.fromProjectsLoading = true;
    this.reportService.getProjectsBasedOnUserAllocation()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalFromProjects = res?.result ?? [];
          this.fromProjectOptions = this.originalFromProjects.map((p: any) => ({
            value: p.id,
            label: (p.projectName || '').trim(),
          }));
        },
        error: () => { this.fromProjectsLoading = false; this.cdr.detectChanges(); },
        complete: () => { this.fromProjectsLoading = false; this.cdr.detectChanges(); },
      });
  }

  onFromProjectChange(projectId: number): void {
    this.reportForm.patchValue({ ToProjectId: null, SiteId: null }, { emitEvent: false });
    this.toProjectOptions = [];
    this.siteOptions      = [];

    if (!projectId) return;

    this.fetchToProjects(projectId);
    this.fetchSites(projectId);
  }

  fetchToProjects(projectId: number): void {
    this.toProjectsLoading = true;
    this.reportService.getToProjects(projectId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const list = res?.result ?? [];
          this.originalToProjects = list;
          this.toProjectOptions = list.map((p: any) => ({
            value: p.id,
            label: (p.projectName || '').trim(),
          }));
          this.cdr.detectChanges();
        },
        error: () => { this.toProjectsLoading = false; this.cdr.detectChanges(); },
        complete: () => { this.toProjectsLoading = false; this.cdr.detectChanges(); },
      });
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

    this.reportService.getPendingTransferAckReport(
      fv.FromProjectId  || undefined,
      fv.ToProjectId    || undefined,
      fv.SiteId         || undefined,
      fv.MaterialId     || undefined,
      fv.FromDate       || undefined,
      fv.ToDate         || undefined,
      'P',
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

        const fromProjectLabel = this.originalFromProjects.find(p => p.id === fv.FromProjectId)?.projectName?.trim() || 'All';
        const toProjectLabel   = this.originalToProjects.find(p => p.id === fv.ToProjectId)?.projectName?.trim()     || 'All';
        const siteLabel        = this.originalSites.find(s => s.id === fv.SiteId)?.siteName?.trim()                   || 'All';
        const materialLabel    = this.originalMaterials.find(m => m.id === fv.MaterialId)?.materialName?.trim()       || 'All';

        const filters = {
          fromDate:        fv.FromDate,
          toDate:          fv.ToDate,
          fromProjectName: fromProjectLabel,
          toProjectName:   toProjectLabel,
          siteName:        siteLabel,
          materialName:    materialLabel,
        };

        try {
          if (fv.ReportType === 'P') {
            await generatePendingTransferAckPDF(res.result, filters, {
              orientation: fv.pdfOrientation || 'landscape',
              pageSize:    fv.pdfPageSize    || 'a4',
              fontSize:    10,
            });
          } else {
            await generatePendingTransferAckExcel(res.result, filters);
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
    const today           = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm.reset({
      FromProjectId:  null,
      ToProjectId:    null,
      SiteId:         null,
      MaterialId:     null,
      FromDate:       firstDayOfMonth,
      ToDate:         today,
      ReportType:     'P',
      pdfOrientation: 'landscape',
      pdfPageSize:    'a4',
    });

    this.toProjectOptions       = [];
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
