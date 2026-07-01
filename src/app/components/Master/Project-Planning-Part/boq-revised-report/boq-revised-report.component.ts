import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import {
  SmartContainerConfig,
  SmartContainerComponent,
} from '../../../../wrappers/container/container';
import { AlertModalComponent } from '../../../../shared/form/modal/alert-modal/alert-modal';
import { FormInputComponent } from '../../../../shared/form/form-input/form-input';
import { BoqRevisedReportService } from './boq-revised-report.service';
import { generateBoqRevisedPDF } from './boq-revised-report-pdf.service';
import { generateBoqRevisedExcel } from './boq-revised-report-excel.service';

@Component({
  selector: 'app-boq-revised-report',
  standalone: true,
  imports: [
    AlertModalComponent,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FormInputComponent,
    SmartContainerComponent,
  ],
  templateUrl: './boq-revised-report.component.html',
})
export class BoqRevisedReportComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;

  fieldValidationErrors: { [key: string]: boolean } = {};
  validationErrors: { [key: string]: string } = {};

  maxDate: string = this.getCurrentDate();

  showAlertModal    = false;
  alertModalMessage = '';

  projectsLoading      = false;
  sitesLoading         = false;
  materialHeadsLoading = false;
  isGenerating         = false;

  originalProjects: any[] = [];
  projectOptions:   any[] = [];

  originalSites: any[] = [];
  siteOptions:   any[] = [];

  originalMaterialHeads: any[] = [];
  materialHeadOptions:   any[] = [];

  reportTypeOptions = [
    { value: 'P', label: 'PDF'   },
    { value: 'E', label: 'Excel' },
  ];

  private destroy$ = new Subject<void>();

  containerConfig: SmartContainerConfig = {
    breadcrumbPrefix: 'Masters / Project Planning',
    breadcrumbSuffix: 'BOQ Revised Report',
    redirectURL:      '',
    rightButtonText:  '',
    isListScreen:     false,
    hideCTA:          true,
  };

  constructor(
    private fb:            FormBuilder,
    private reportService: BoqRevisedReportService,
    private cdr:           ChangeDetectorRef,
    private ngZone:        NgZone,
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.fetchProjects();
    this.fetchMaterialHeads();
  }

  initializeForm(): void {
    const today          = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm = this.fb.group({
      projectId:      [null],
      siteId:         [null],
      headId:         [null],
      fromDate:       [firstDayOfMonth],
      toDate:         [today],
      reportType:     ['P', Validators.required],
      pdfOrientation: ['landscape'],
      pdfPageSize:    ['a4'],
    });

    this.reportForm.get('projectId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((projectId: number) => {
        this.clearFieldError('projectId');
        this.onProjectChange(projectId);
      });

    ['siteId', 'headId', 'fromDate', 'toDate', 'reportType'].forEach((field) => {
      this.reportForm.get(field)?.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => this.clearFieldError(field));
    });
  }

  fetchProjects(): void {
    this.projectsLoading = true;
    this.reportService.getProjects()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.originalProjects = res?.result ?? [];
          this.projectOptions   = this.originalProjects.map((p: any) => ({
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
    this.reportForm.patchValue({ siteId: null }, { emitEvent: false });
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
            this.siteOptions   = res.result.map((s: any) => ({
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
    this.reportService.getMaterialHeads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const items = Array.isArray(res) ? res : (res?.result ?? []);
          this.originalMaterialHeads = items;
          this.materialHeadOptions   = items.map((m: any) => ({
            value: m.id,
            label: m.materialHeadName?.trim() || '',
          }));
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching material heads:', err),
        complete: () => { this.materialHeadsLoading = false; this.cdr.detectChanges(); },
      });
  }

  clearFieldError(fieldName: string): void {
    if (this.fieldValidationErrors[fieldName]) delete this.fieldValidationErrors[fieldName];
    if (this.validationErrors[fieldName])      delete this.validationErrors[fieldName];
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
      formValue.fromDate && formValue.toDate &&
      new Date(formValue.fromDate) > new Date(formValue.toDate)
    ) {
      this.showAlert('From Date cannot be greater than To Date');
      return;
    }

    this.isGenerating = true;

    this.reportService
      .getBoqRevisedReport(
        formValue.fromDate   || undefined,
        formValue.toDate     || undefined,
        formValue.projectId  || undefined,
        formValue.siteId     || undefined,
        formValue.headId     || undefined,
        formValue.reportType || 'P',
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (reportData: any) => {
          this.isGenerating = false;

          if (
            !reportData?.success ||
            !reportData?.result ||
            (Array.isArray(reportData.result) && reportData.result.length === 0)
          ) {
            this.showAlert(
              typeof reportData?.result === 'string'
                ? reportData.result
                : 'No data found for the selected filters',
            );
            return;
          }

          const projectLabel =
            this.originalProjects.find((p) => p.id === formValue.projectId)?.projectName?.trim() || 'All';
          const siteLabel =
            this.originalSites.find((s) => s.id === formValue.siteId)?.siteName?.trim() || 'All';
          const headLabel =
            this.originalMaterialHeads.find((m) => m.id === formValue.headId)?.materialHeadName?.trim() || 'All';

          const filters = {
            fromDate:         formValue.fromDate,
            toDate:           formValue.toDate,
            projectName:      projectLabel,
            siteName:         siteLabel,
            materialHeadName: headLabel,
          };

          if (formValue.reportType === 'P') {
            try {
              await generateBoqRevisedPDF(reportData.result, filters, {
                orientation: formValue.pdfOrientation || 'landscape',
                pageSize:    formValue.pdfPageSize    || 'a4',
                fontSize:    9,
              });
            } catch (error) {
              console.error('PDF generation error:', error);
              this.showAlert('Error generating PDF. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          } else {
            try {
              await generateBoqRevisedExcel(reportData.result, filters);
            } catch (error) {
              console.error('Excel generation error:', error);
              this.showAlert('Error generating Excel. Please try again.');
            } finally {
              this.isGenerating = false;
              this.cdr.detectChanges();
            }
          }
        },
        error: (error) => {
          console.error('Error fetching report data:', error);
          this.isGenerating = false;
          this.showAlert('Failed to generate report. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  onClear(): void {
    const today           = this.getCurrentDate();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split('T')[0];

    this.reportForm.reset({
      projectId:      null,
      siteId:         null,
      headId:         null,
      fromDate:       firstDayOfMonth,
      toDate:         today,
      reportType:     'P',
      pdfOrientation: 'landscape',
      pdfPageSize:    'a4',
    });

    this.siteOptions           = [];
    this.fieldValidationErrors = {};
    this.validationErrors      = {};
    this.scrollToTop();
  }

  showAlert(message: string): void {
    this.ngZone.run(() => {
      this.alertModalMessage = message;
      this.showAlertModal    = true;
      this.cdr.detectChanges();
      setTimeout(() => this.cdr.detectChanges(), 0);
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
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  private showFieldValidationErrors(): void {
    const controls = this.reportForm.controls;
    this.fieldValidationErrors = {};
    this.validationErrors      = {};

    Object.keys(controls).forEach((key) => {
      const control = controls[key];
      if (control.invalid && control.touched) {
        this.fieldValidationErrors[key] = true;
        this.validationErrors[key]      = this.getValidationErrorMessage(key);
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
